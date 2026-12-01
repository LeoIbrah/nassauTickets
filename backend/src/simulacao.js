// Simulação de um dia de atendimento (7h-17h) com as regras do documento.
// Serve para medir o desempenho do modelo (tempo de espera, TM, descartes)
// e para demonstrar os 5% de não comparecimento e a variação aleatória do TM.
import { pathToFileURL } from "node:url";
import { EXPEDIENTE, escolherTipo, sortearTempoAtendimento } from "./regras.js";

// Gerador pseudoaleatório com semente (mesma semente = mesmo resultado).
export function criarAleatorio(semente) {
  let s = semente | 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const arred = (n) => Math.round(n * 100) / 100;

export function simularDia({
  guiches = 3,
  chegadasPorMinuto = 0.6,
  semente = 1,
  probAusencia = 0.05,
  mix = { SP: 0.2, SE: 0.2, SG: 0.6 },
} = {}) {
  const aleatorio = criarAleatorio(semente);
  const filas = { SP: [], SG: [], SE: [] };
  const livreEm = Array(guiches).fill(0);
  const est = {};
  for (const t of ["SP", "SG", "SE"]) {
    est[t] = { emitidas: 0, atendidas: 0, ausentes: 0, descartadas: 0, somaAtend: 0, somaEspera: 0, esperaMax: 0 };
  }
  let proximaEhSP = true;
  const duracao = (EXPEDIENTE.fim - EXPEDIENTE.inicio) * 60;

  for (let minuto = 0; minuto < duracao; minuto++) {
    for (let k = 0; k < 2; k++) {
      if (aleatorio() < chegadasPorMinuto / 2) {
        const r = aleatorio();
        const tipo = r < mix.SP ? "SP" : r < mix.SP + mix.SE ? "SE" : "SG";
        filas[tipo].push(minuto);
        est[tipo].emitidas++;
      }
    }
    for (let g = 0; g < guiches; g++) {
      if (livreEm[g] > minuto) continue;
      const tem = { SP: filas.SP.length > 0, SG: filas.SG.length > 0, SE: filas.SE.length > 0 };
      const tipo = escolherTipo({ proximaEhSP, tem });
      if (!tipo) continue;
      const chegada = filas[tipo].shift();
      const espera = minuto - chegada;
      proximaEhSP = tipo !== "SP";
      est[tipo].esperaMax = Math.max(est[tipo].esperaMax, espera);
      if (aleatorio() < probAusencia) {
        est[tipo].ausentes++;
        livreEm[g] = minuto + 2; // duas chamadas sem comparecimento
      } else {
        const tempo = sortearTempoAtendimento(tipo, aleatorio);
        est[tipo].atendidas++;
        est[tipo].somaAtend += tempo;
        est[tipo].somaEspera += espera;
        livreEm[g] = minuto + tempo;
      }
    }
  }
  for (const t of Object.keys(filas)) est[t].descartadas = filas[t].length;

  const porTipo = {};
  const total = { emitidas: 0, atendidas: 0, ausentes: 0, descartadas: 0 };
  for (const [t, e] of Object.entries(est)) {
    porTipo[t] = {
      emitidas: e.emitidas,
      atendidas: e.atendidas,
      ausentes: e.ausentes,
      descartadas: e.descartadas,
      tmMin: e.atendidas ? arred(e.somaAtend / e.atendidas) : 0,
      esperaMediaMin: e.atendidas ? arred(e.somaEspera / e.atendidas) : 0,
      esperaMaxMin: e.esperaMax,
    };
    for (const k of Object.keys(total)) total[k] += e[k];
  }
  total.taxaAusencia = total.emitidas ? arred((total.ausentes / total.emitidas) * 100) : 0;
  return { parametros: { guiches, chegadasPorMinuto, semente, probAusencia }, total, porTipo };
}

// Uso: npm run simular
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = simularDia({ guiches: 3, semente: Date.now() });
  console.log("Parâmetros:", r.parametros);
  console.log("Total:", r.total);
  console.table(r.porTipo);
}
