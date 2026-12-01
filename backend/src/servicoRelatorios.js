import { pool } from "./db.js";
import { TIPOS, intervalo } from "./regras.js";

const num = (v, casas = 2) => (v == null ? 0 : Math.round(Number(v) * 10 ** casas) / 10 ** casas);

export async function gerarRelatorio(periodo, ref) {
  const [inicio, fim] = intervalo(periodo, ref);
  const p = [inicio, fim];

  const [linhasResumo] = await pool.query(
    `SELECT tipo, COUNT(*) AS emitidas,
            SUM(estado = 'ATENDIDA') AS atendidas,
            SUM(estado = 'NAO_COMPARECEU') AS nao_compareceu,
            SUM(descartada_em IS NOT NULL) AS descartadas
       FROM senhas WHERE data >= ? AND data < ? GROUP BY tipo`,
    p
  );
  const porTipo = {};
  const total = { emitidas: 0, atendidas: 0, nao_compareceu: 0, descartadas: 0 };
  for (const tipo of Object.keys(TIPOS)) {
    const l = linhasResumo.find((x) => x.tipo === tipo);
    porTipo[tipo] = {
      emitidas: Number(l?.emitidas ?? 0),
      atendidas: Number(l?.atendidas ?? 0),
      nao_compareceu: Number(l?.nao_compareceu ?? 0),
      descartadas: Number(l?.descartadas ?? 0),
    };
    for (const k of Object.keys(total)) total[k] += porTipo[tipo][k];
  }
  total.taxa_nao_comparecimento = total.emitidas ? num((total.nao_compareceu / total.emitidas) * 100) : 0;

  const [tm] = await pool.query(
    `SELECT s.tipo, COUNT(*) AS atendimentos,
            AVG(TIMESTAMPDIFF(SECOND, a.inicio, a.fim)) / 60 AS tm_min,
            AVG(TIMESTAMPDIFF(SECOND, s.emitida_em, a.primeira_chamada)) / 60 AS espera_min
       FROM atendimentos a JOIN senhas s ON s.id = a.senha_id
      WHERE s.estado = 'ATENDIDA' AND s.data >= ? AND s.data < ?
      GROUP BY s.tipo`,
    p
  );

  // Campos de atendimento ficam em branco para senhas não atendidas.
  const [detalhado] = await pool.query(
    `SELECT s.numero, s.tipo, s.estado, s.emitida_em,
            CASE WHEN s.estado IN ('EM_ATENDIMENTO','ATENDIDA') THEN a.inicio END AS atendimento_em,
            CASE WHEN s.estado IN ('EM_ATENDIMENTO','ATENDIDA') THEN g.numero END AS guiche
       FROM senhas s
       LEFT JOIN atendimentos a ON a.senha_id = s.id
       LEFT JOIN guiches g ON g.id = a.guiche_id
      WHERE s.data >= ? AND s.data < ?
      ORDER BY s.id`,
    p
  );

  const [auditoria] = await pool.query(
    `SELECT u.nome AS atendente, g.numero AS guiche, s.numero AS senha,
            a.primeira_chamada, a.segunda_chamada, a.inicio, a.fim
       FROM atendimentos a
       JOIN senhas s ON s.id = a.senha_id
       JOIN usuarios u ON u.id = a.usuario_id
       JOIN guiches g ON g.id = a.guiche_id
      WHERE s.data >= ? AND s.data < ?
      ORDER BY a.id`,
    p
  );

  const [porHora] = await pool.query(
    `SELECT HOUR(a.fim) AS hora, COUNT(*) AS atendidas
       FROM atendimentos a JOIN senhas s ON s.id = a.senha_id
      WHERE s.estado = 'ATENDIDA' AND s.data >= ? AND s.data < ?
      GROUP BY HOUR(a.fim) ORDER BY hora`,
    p
  );

  return {
    periodo,
    referencia: ref,
    resumo: { total, porTipo },
    tempoMedio: tm.map((l) => ({
      tipo: l.tipo,
      atendimentos: Number(l.atendimentos),
      tm_min: num(l.tm_min),
      espera_min: num(l.espera_min),
    })),
    detalhado,
    auditoria,
    porHora: porHora.map((l) => ({ hora: Number(l.hora), atendidas: Number(l.atendidas) })),
  };
}
