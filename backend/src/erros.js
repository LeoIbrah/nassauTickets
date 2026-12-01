// Erro previsto pelas regras de negocio (vira resposta HTTP com a mensagem).
export class ErroNegocio extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

export function tratarErros(err, req, res, next) {
  if (err instanceof ErroNegocio) return res.status(err.status).json({ erro: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ erro: "JSON inválido." });
  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ erro: "Já existe um registro com esses dados." });
  }
  const indisponivel = ["ECONNREFUSED", "PROTOCOL_CONNECTION_LOST", "ETIMEDOUT", "ER_ACCESS_DENIED_ERROR", "ER_BAD_DB_ERROR"];
  if (indisponivel.includes(err.code)) {
    return res.status(503).json({ erro: "Banco de dados indisponível." });
  }
  console.error(err);
  res.status(500).json({ erro: "Erro interno do servidor." });
}
