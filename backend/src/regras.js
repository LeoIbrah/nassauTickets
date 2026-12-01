// Regras de negócio PURAS (sem banco e sem HTTP): fáceis de testar.
import { ErroNegocio } from "./erros.js";

export const TIPOS = {
  SP: "Senha Prioritária",
  SG: "Senha Geral",
  SE: "Retirada de Exames",
};

export const EXPEDIENTE = { inicio: 7, fim: 17 };

// dataISO = "2026-10-03" -> "261003-SP001"  (formato YYMMDD-PPSQ)
export function formatarNumero(dataISO, tipo, sequencia) {
  const aammdd = dataISO.slice(2, 4) + dataISO.slice(5, 7) + dataISO.slice(8, 10);
  return `${aammdd}-${tipo}${String(sequencia).padStart(3, "0")}`;
}

// Alternância [SP] -> [SE|SG] -> [SP] -> [SE|SG].
// Premissa do grupo: na vez de SE|SG, a SE é chamada antes da SG.
// Se a fila da vez estiver vazia, usa as demais mantendo as prioridades.
export function escolherTipo({ proximaEhSP, tem }) {
  if (proximaEhSP) {
    if (tem.SP) return "SP";
    if (tem.SE) return "SE";
    if (tem.SG) return "SG";
    return null;
  }
  if (tem.SE) return "SE";
  if (tem.SG) return "SG";
  if (tem.SP) return "SP";
  return null;
}

// Tempo médio de atendimento sorteado (minutos), conforme o documento:
// SP 15 ±5 (uniforme), SG 5 ±3 (uniforme), SE 1 min em 95% e 5 min em 5%.
export function sortearTempoAtendimento(tipo, aleatorio = Math.random) {
  if (tipo === "SP") return 10 + aleatorio() * 10;
  if (tipo === "SG") return 2 + aleatorio() * 6;
  return aleatorio() < 0.95 ? 1 : 5;
}

// Converte (periodo, referencia) em [inicio, fim) para filtrar por data.
export function intervalo(periodo, ref) {
  if (periodo === "diario") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ref ?? "")) {
      throw new ErroNegocio(400, "Informe a data no formato AAAA-MM-DD.");
    }
    const inicio = new Date(`${ref}T00:00:00Z`);
    if (Number.isNaN(inicio.getTime())) throw new ErroNegocio(400, "Data inválida.");
    const fim = new Date(inicio);
    fim.setUTCDate(fim.getUTCDate() + 1);
    return [ref, fim.toISOString().slice(0, 10)];
  }
  if (periodo === "mensal") {
    if (!/^\d{4}-\d{2}$/.test(ref ?? "")) {
      throw new ErroNegocio(400, "Informe o mês no formato AAAA-MM.");
    }
    const inicio = new Date(`${ref}-01T00:00:00Z`);
    if (Number.isNaN(inicio.getTime())) throw new ErroNegocio(400, "Mês inválido.");
    const fim = new Date(inicio);
    fim.setUTCMonth(fim.getUTCMonth() + 1);
    return [`${ref}-01`, fim.toISOString().slice(0, 10)];
  }
  throw new ErroNegocio(400, "Período inválido. Use diario ou mensal.");
}
