import jwt from "jsonwebtoken";

const segredo = () => process.env.JWT_SECRET ?? "segredo-de-desenvolvimento";

export function gerarToken(usuario) {
  return jwt.sign({ id: usuario.id, nome: usuario.nome, perfil: usuario.perfil }, segredo(), {
    expiresIn: "8h",
  });
}

export function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization ?? "").split(" ");
  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({ erro: "Faça login para continuar." });
  }
  try {
    req.usuario = jwt.verify(token, segredo());
    next();
  } catch {
    res.status(401).json({ erro: "Sessão expirada. Entre novamente." });
  }
}

export function exigirGestor(req, res, next) {
  if (req.usuario?.perfil !== "GESTOR") {
    return res.status(403).json({ erro: "Acesso restrito ao gestor." });
  }
  next();
}

// Limite simples contra tentativas de adivinhar senha: 10 falhas / 15 min por IP.
const falhas = new Map();
const JANELA = 15 * 60 * 1000;

function recentes(ip) {
  const agora = Date.now();
  const lista = (falhas.get(ip) ?? []).filter((t) => agora - t < JANELA);
  falhas.set(ip, lista);
  return lista;
}

export function limitarLogin(req, res, next) {
  if (recentes(req.ip).length >= 10) {
    return res.status(429).json({ erro: "Muitas tentativas. Aguarde alguns minutos." });
  }
  next();
}

export function registrarFalha(ip) {
  recentes(ip).push(Date.now());
}
