export const TIPOS = {
  SP: "Senha Prioritária",
  SG: "Senha Geral",
  SE: "Retirada de Exames",
};

export const NOMES_ESTADO = {
  EMITIDA: "Emitida",
  AGUARDANDO: "Aguardando",
  CHAMADA: "Chamada",
  CHAMADA_NOVAMENTE: "Chamada novamente",
  EM_ATENDIMENTO: "Em atendimento",
  ATENDIDA: "Atendida",
  NAO_COMPARECEU: "Não compareceu",
};

// "261003-SP001" + guichê 2 -> "Senha Prioritária, SP 1, guichê 2"
// Na repetição vem precedido de "Última chamada".
export function textoDaChamada({ numero, tipo, guiche }, ultimaChamada = false) {
  const sequencial = numero.split("-")[1].slice(2).replace(/^0+/, "") || "0";
  const prefixo = ultimaChamada ? "Última chamada. " : "";
  return `${prefixo}${TIPOS[tipo]}, ${tipo} ${sequencial}, guichê ${guiche}`;
}

// Data de hoje no formato AAAA-MM-DD (horário local).
export function hojeISO() {
  return new Date().toLocaleDateString("sv-SE");
}

export function formatarDataHora(texto) {
  if (!texto) return "";
  const [data, hora] = texto.split(" ");
  const [a, m, d] = data.split("-");
  return `${d}/${m}/${a} ${hora ?? ""}`.trim();
}
