// Operações da fila no banco. Cada função de escrita roda em UMA transação.
import { pool, transacao } from "./db.js";
import { ErroNegocio } from "./erros.js";
import { EXPEDIENTE, TIPOS, escolherTipo, formatarNumero } from "./regras.js";

const ignorarExpediente = () => process.env.IGNORAR_EXPEDIENTE === "true";

async function checarExpediente(c) {
  if (ignorarExpediente()) return;
  const [[{ h }]] = await c.query("SELECT HOUR(NOW()) AS h");
  if (h < EXPEDIENTE.inicio || h >= EXPEDIENTE.fim) {
    throw new ErroNegocio(403, `Fora do expediente (${EXPEDIENTE.inicio}h às ${EXPEDIENTE.fim}h).`);
  }
}

async function registrarEstado(c, senhaId, estado) {
  await c.query("UPDATE senhas SET estado = ? WHERE id = ?", [estado, senhaId]);
  await c.query("INSERT INTO historico_estados (senha_id, estado, em) VALUES (?, ?, NOW())", [senhaId, estado]);
}

async function obterGuiche(c, numero) {
  const [[guiche]] = await c.query("SELECT id, numero FROM guiches WHERE numero = ? AND ativo = 1", [Number(numero)]);
  if (!guiche) throw new ErroNegocio(404, "Guichê não encontrado.");
  return guiche;
}

// Senha de hoje que está em andamento no guichê (chamada ou em atendimento).
async function senhaAtiva(c, guicheId, bloquear = false) {
  const [[senha]] = await c.query(
    `SELECT s.id, s.numero, s.tipo, s.estado, a.id AS atendimento_id, a.usuario_id
       FROM atendimentos a JOIN senhas s ON s.id = a.senha_id
      WHERE a.guiche_id = ? AND s.data = CURDATE()
        AND s.estado IN ('CHAMADA','CHAMADA_NOVAMENTE','EM_ATENDIMENTO')
      LIMIT 1 ${bloquear ? "FOR UPDATE" : ""}`,
    [guicheId]
  );
  return senha ?? null;
}

async function garantirControleDoDia(c) {
  await c.query("INSERT IGNORE INTO controle_fila (data) VALUES (CURDATE())");
}

// ---------- Totem ----------
export async function emitirSenha(tipo) {
  if (!TIPOS[tipo]) throw new ErroNegocio(400, "Tipo de senha inválido.");
  return transacao(async (c) => {
    await checarExpediente(c);
    await garantirControleDoDia(c);
    const [[controle]] = await c.query("SELECT * FROM controle_fila WHERE data = CURDATE() FOR UPDATE");
    const coluna = `seq_${tipo.toLowerCase()}`; // tipo já validado acima
    const sequencia = controle[coluna] + 1;
    if (sequencia > 999) throw new ErroNegocio(409, "Limite diário de senhas deste tipo atingido.");
    await c.query(`UPDATE controle_fila SET ${coluna} = ? WHERE data = CURDATE()`, [sequencia]);

    const numero = formatarNumero(controle.data, tipo, sequencia);
    const [res] = await c.query(
      "INSERT INTO senhas (numero, tipo, data, sequencia, estado, emitida_em) VALUES (?, ?, CURDATE(), ?, 'AGUARDANDO', NOW())",
      [numero, tipo, sequencia]
    );
    await c.query(
      "INSERT INTO historico_estados (senha_id, estado, em) VALUES (?, 'EMITIDA', NOW()), (?, 'AGUARDANDO', NOW())",
      [res.insertId, res.insertId]
    );
    return { senha: { numero, tipo, estado: "AGUARDANDO" } };
  });
}

// ---------- Atendente ----------
export async function chamarProxima(usuario, guicheNumero) {
  return transacao(async (c) => {
    await checarExpediente(c);
    const guiche = await obterGuiche(c, guicheNumero);
    await garantirControleDoDia(c);
    // Bloqueia a linha do dia: dois atendentes chamando ao mesmo tempo ficam
    // em fila aqui e cada um recebe uma senha diferente.
    const [[controle]] = await c.query("SELECT proxima_eh_sp FROM controle_fila WHERE data = CURDATE() FOR UPDATE");

    if (await senhaAtiva(c, guiche.id)) {
      throw new ErroNegocio(409, `O guichê ${guiche.numero} já tem um atendimento em andamento.`);
    }
    const [contagem] = await c.query(
      "SELECT tipo, COUNT(*) AS n FROM senhas WHERE data = CURDATE() AND estado = 'AGUARDANDO' AND descartada_em IS NULL GROUP BY tipo"
    );
    const tem = { SP: false, SG: false, SE: false };
    for (const linha of contagem) tem[linha.tipo] = linha.n > 0;

    const tipo = escolherTipo({ proximaEhSP: !!controle.proxima_eh_sp, tem });
    if (!tipo) throw new ErroNegocio(404, "Não há senhas aguardando.");

    const [[senha]] = await c.query(
      "SELECT id, numero, tipo FROM senhas WHERE data = CURDATE() AND estado = 'AGUARDANDO' AND tipo = ? AND descartada_em IS NULL ORDER BY id LIMIT 1",
      [tipo]
    );
    await registrarEstado(c, senha.id, "CHAMADA");
    await c.query(
      "INSERT INTO atendimentos (senha_id, usuario_id, guiche_id, primeira_chamada) VALUES (?, ?, ?, NOW())",
      [senha.id, usuario.id, guiche.id]
    );
    await c.query("UPDATE controle_fila SET proxima_eh_sp = ? WHERE data = CURDATE()", [tipo === "SP" ? 0 : 1]);
    return { senha: { numero: senha.numero, tipo: senha.tipo, estado: "CHAMADA", guiche: guiche.numero } };
  });
}

// Base das ações sobre a senha que já está no guichê.
async function operarNaSenha(usuario, guicheNumero, { permitidos, mensagem, aplicar }) {
  return transacao(async (c) => {
    const guiche = await obterGuiche(c, guicheNumero);
    const senha = await senhaAtiva(c, guiche.id, true);
    if (!senha) throw new ErroNegocio(404, "Não há senha em andamento neste guichê.");
    if (senha.usuario_id !== usuario.id && usuario.perfil !== "GESTOR") {
      throw new ErroNegocio(403, "Este guichê está sendo usado por outro atendente.");
    }
    if (!permitidos.includes(senha.estado)) throw new ErroNegocio(409, mensagem);
    const novoEstado = await aplicar(c, senha);
    await registrarEstado(c, senha.id, novoEstado);
    return { senha: { numero: senha.numero, tipo: senha.tipo, estado: novoEstado, guiche: guiche.numero } };
  });
}

export async function chamarNovamente(usuario, guicheNumero) {
  const r = await operarNaSenha(usuario, guicheNumero, {
    permitidos: ["CHAMADA"],
    mensagem: "A senha já foi chamada duas vezes ou já está em atendimento.",
    aplicar: async (c, senha) => {
      await c.query("UPDATE atendimentos SET segunda_chamada = NOW() WHERE id = ?", [senha.atendimento_id]);
      return "CHAMADA_NOVAMENTE";
    },
  });
  return { ...r, ultimaChamada: true };
}

export const iniciarAtendimento = (usuario, guicheNumero) =>
  operarNaSenha(usuario, guicheNumero, {
    permitidos: ["CHAMADA", "CHAMADA_NOVAMENTE"],
    mensagem: "Chame uma senha antes de iniciar o atendimento.",
    aplicar: async (c, senha) => {
      await c.query("UPDATE atendimentos SET inicio = NOW() WHERE id = ?", [senha.atendimento_id]);
      return "EM_ATENDIMENTO";
    },
  });

export const finalizarAtendimento = (usuario, guicheNumero) =>
  operarNaSenha(usuario, guicheNumero, {
    permitidos: ["EM_ATENDIMENTO"],
    mensagem: "Não há atendimento em andamento para finalizar.",
    aplicar: async (c, senha) => {
      await c.query("UPDATE atendimentos SET fim = NOW() WHERE id = ?", [senha.atendimento_id]);
      return "ATENDIDA";
    },
  });

export const registrarNaoComparecimento = (usuario, guicheNumero) =>
  operarNaSenha(usuario, guicheNumero, {
    permitidos: ["CHAMADA_NOVAMENTE"],
    mensagem: "Chame a senha duas vezes antes de registrar o não comparecimento.",
    aplicar: async () => "NAO_COMPARECEU",
  });

// ---------- Consultas ----------
export async function estadoDoGuiche(guicheNumero) {
  const [[guiche]] = await pool.query("SELECT id, numero FROM guiches WHERE numero = ? AND ativo = 1", [Number(guicheNumero)]);
  if (!guiche) throw new ErroNegocio(404, "Guichê não encontrado.");
  const senha = await senhaAtiva(pool, guiche.id);
  const [contagem] = await pool.query(
    "SELECT tipo, COUNT(*) AS n FROM senhas WHERE data = CURDATE() AND estado = 'AGUARDANDO' AND descartada_em IS NULL GROUP BY tipo"
  );
  const filas = { SP: 0, SG: 0, SE: 0 };
  for (const linha of contagem) filas[linha.tipo] = Number(linha.n);
  return {
    senha: senha ? { numero: senha.numero, tipo: senha.tipo, estado: senha.estado, guiche: guiche.numero } : null,
    filas,
  };
}

// Painel: as 5 últimas senhas chamadas (nunca a próxima).
export async function painel() {
  const [linhas] = await pool.query(
    `SELECT s.numero, s.tipo, g.numero AS guiche,
            COALESCE(a.segunda_chamada, a.primeira_chamada) AS chamada_em,
            (a.segunda_chamada IS NOT NULL) AS ultima_chamada
       FROM atendimentos a
       JOIN senhas s ON s.id = a.senha_id
       JOIN guiches g ON g.id = a.guiche_id
      WHERE s.data = CURDATE()
      ORDER BY COALESCE(a.segunda_chamada, a.primeira_chamada) DESC, a.id DESC
      LIMIT 5`
  );
  return { chamadas: linhas.map((l) => ({ ...l, ultima_chamada: Boolean(l.ultima_chamada) })) };
}

// ---------- Fim de expediente ----------
// Senhas que sobraram na fila são descartadas; chamadas sem resposta viram
// NAO_COMPARECEU. Atendimentos EM_ATENDIMENTO continuam: o atendente encerra.
export async function fecharPendencias({ incluirHoje = false } = {}) {
  const operador = incluirHoje ? "<=" : "<";
  await pool.query(
    `UPDATE senhas SET descartada_em = NOW()
      WHERE data ${operador} CURDATE() AND estado = 'AGUARDANDO' AND descartada_em IS NULL`
  );
  await pool.query(
    `INSERT INTO historico_estados (senha_id, estado, em)
     SELECT id, 'NAO_COMPARECEU', NOW() FROM senhas
      WHERE data ${operador} CURDATE() AND estado IN ('CHAMADA','CHAMADA_NOVAMENTE')`
  );
  await pool.query(
    `UPDATE senhas SET estado = 'NAO_COMPARECEU'
      WHERE data ${operador} CURDATE() AND estado IN ('CHAMADA','CHAMADA_NOVAMENTE')`
  );
}
