import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool } from "./db.js";
import { ErroNegocio } from "./erros.js";
import { autenticar, exigirGestor, gerarToken, limitarLogin, registrarFalha } from "./auth.js";
import * as fila from "./servicoFila.js";
import { gerarRelatorio } from "./servicoRelatorios.js";
import { simularDia } from "./simulacao.js";

const r = Router();
const corpo = (req) => req.body ?? {};

// ---------- Saúde (usada pelo frontend/painel para detectar falhas) ----------
r.get("/saude", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false, erro: "Banco de dados indisponível." });
  }
});

// ---------- Autenticação ----------
r.post("/auth/login", limitarLogin, async (req, res) => {
  const { login, senha } = corpo(req);
  if (typeof login !== "string" || typeof senha !== "string") {
    throw new ErroNegocio(400, "Informe login e senha.");
  }
  const [[usuario]] = await pool.query(
    "SELECT id, nome, login, senha_hash, perfil FROM usuarios WHERE login = ? AND ativo = 1",
    [login.trim().toLowerCase()]
  );
  const confere = usuario && (await bcrypt.compare(senha, usuario.senha_hash));
  if (!confere) {
    registrarFalha(req.ip);
    throw new ErroNegocio(401, "Login ou senha inválidos.");
  }
  res.json({
    token: gerarToken(usuario),
    usuario: { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil },
  });
});

// ---------- Totem e painel (públicos: o cliente é anônimo) ----------
r.post("/senhas", async (req, res) => {
  const tipo = String(corpo(req).tipo ?? "").toUpperCase();
  res.status(201).json(await fila.emitirSenha(tipo));
});

r.get("/painel", async (req, res) => {
  res.json(await fila.painel());
});

// ---------- Atendente ----------
r.get("/guiches", autenticar, async (req, res) => {
  const [guiches] = await pool.query("SELECT id, numero FROM guiches WHERE ativo = 1 ORDER BY numero");
  res.json({ guiches });
});

r.get("/atendimento/atual", autenticar, async (req, res) => {
  res.json(await fila.estadoDoGuiche(req.query.guiche));
});

const acoes = {
  chamar: fila.chamarProxima,
  "chamar-novamente": fila.chamarNovamente,
  iniciar: fila.iniciarAtendimento,
  finalizar: fila.finalizarAtendimento,
  "nao-compareceu": fila.registrarNaoComparecimento,
};
for (const [caminho, funcao] of Object.entries(acoes)) {
  r.post(`/atendimento/${caminho}`, autenticar, async (req, res) => {
    const guiche = Number(corpo(req).guiche);
    if (!Number.isInteger(guiche)) throw new ErroNegocio(400, "Informe o número do guichê.");
    res.json(await funcao(req.usuario, guiche));
  });
}

// ---------- Cadastros (gestor) ----------
r.post("/guiches", autenticar, exigirGestor, async (req, res) => {
  const numero = Number(corpo(req).numero);
  if (!Number.isInteger(numero) || numero < 1 || numero > 99) {
    throw new ErroNegocio(400, "O número do guichê deve ser de 1 a 99.");
  }
  await pool.query("INSERT INTO guiches (numero) VALUES (?)", [numero]);
  res.status(201).json({ numero });
});

r.get("/usuarios", autenticar, exigirGestor, async (req, res) => {
  const [usuarios] = await pool.query("SELECT id, nome, login, perfil, ativo FROM usuarios ORDER BY id");
  res.json({ usuarios });
});

// Cria apenas ATENDENTES: o documento prevê um único gestor.
r.post("/usuarios", autenticar, exigirGestor, async (req, res) => {
  const { nome, login, senha } = corpo(req);
  if (typeof nome !== "string" || nome.trim().length < 3) throw new ErroNegocio(400, "Informe o nome (mínimo 3 letras).");
  if (typeof login !== "string" || !/^[a-z0-9._-]{3,30}$/.test(login)) {
    throw new ErroNegocio(400, "Login: 3 a 30 caracteres (letras minúsculas, números, ponto, hífen ou sublinhado).");
  }
  if (typeof senha !== "string" || senha.length < 6) throw new ErroNegocio(400, "A senha deve ter ao menos 6 caracteres.");
  const hash = await bcrypt.hash(senha, 10);
  await pool.query("INSERT INTO usuarios (nome, login, senha_hash, perfil) VALUES (?, ?, ?, 'ATENDENTE')", [nome.trim(), login, hash]);
  res.status(201).json({ login });
});

// ---------- Relatórios (gestor) ----------
r.get("/relatorios", autenticar, exigirGestor, async (req, res) => {
  res.json(await gerarRelatorio(req.query.periodo, req.query.ref));
});

// Proposta de desempenho: simula um dia com as regras do documento.
r.get("/relatorios/simulacao", autenticar, exigirGestor, (req, res) => {
  const guiches = Math.min(Math.max(parseInt(req.query.guiches ?? "3", 10) || 3, 1), 20);
  const chegadas = Math.min(Math.max(Number(req.query.chegadas ?? 0.6) || 0.6, 0.05), 3);
  const semente = parseInt(req.query.semente ?? Date.now(), 10) || 1;
  res.json(simularDia({ guiches, chegadasPorMinuto: chegadas, semente }));
});

export default r;
