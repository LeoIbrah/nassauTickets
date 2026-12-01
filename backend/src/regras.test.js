import test from "node:test";
import assert from "node:assert/strict";
import { formatarNumero, escolherTipo, sortearTempoAtendimento, intervalo } from "./regras.js";
import { simularDia, criarAleatorio } from "./simulacao.js";

test("numeração segue YYMMDD-PPSQ", () => {
  assert.equal(formatarNumero("2026-10-03", "SP", 1), "261003-SP001");
  assert.equal(formatarNumero("2026-12-31", "SG", 42), "261231-SG042");
});

test("alternância SP -> SE|SG -> SP", () => {
  const tem = { SP: true, SG: true, SE: true };
  assert.equal(escolherTipo({ proximaEhSP: true, tem }), "SP");
  assert.equal(escolherTipo({ proximaEhSP: false, tem }), "SE");
  assert.equal(escolherTipo({ proximaEhSP: false, tem: { SP: true, SG: true, SE: false } }), "SG");
});

test("fila da vez vazia cai para as demais", () => {
  assert.equal(escolherTipo({ proximaEhSP: true, tem: { SP: false, SG: true, SE: false } }), "SG");
  assert.equal(escolherTipo({ proximaEhSP: false, tem: { SP: true, SG: false, SE: false } }), "SP");
  assert.equal(escolherTipo({ proximaEhSP: true, tem: { SP: false, SG: false, SE: false } }), null);
});

test("tempos de atendimento respeitam as faixas", () => {
  const a = criarAleatorio(7);
  for (let i = 0; i < 500; i++) {
    const sp = sortearTempoAtendimento("SP", a);
    const sg = sortearTempoAtendimento("SG", a);
    const se = sortearTempoAtendimento("SE", a);
    assert.ok(sp >= 10 && sp <= 20);
    assert.ok(sg >= 2 && sg <= 8);
    assert.ok(se === 1 || se === 5);
  }
});

test("intervalo de datas", () => {
  assert.deepEqual(intervalo("diario", "2026-10-03"), ["2026-10-03", "2026-10-04"]);
  assert.deepEqual(intervalo("diario", "2026-12-31"), ["2026-12-31", "2027-01-01"]);
  assert.deepEqual(intervalo("mensal", "2026-12"), ["2026-12-01", "2027-01-01"]);
  assert.throws(() => intervalo("mensal", "12/2026"));
  assert.throws(() => intervalo("anual", "2026"));
});

test("simulação é determinística e consistente", () => {
  const a = simularDia({ semente: 5 });
  const b = simularDia({ semente: 5 });
  assert.deepEqual(a, b);
  const t = a.total;
  assert.equal(t.emitidas, t.atendidas + t.ausentes + t.descartadas);
});

test("simulação: ausência fica perto de 5% em muitos dias", () => {
  let emitidas = 0;
  let ausentes = 0;
  for (let s = 1; s <= 40; s++) {
    const r = simularDia({ semente: s });
    emitidas += r.total.emitidas;
    ausentes += r.total.ausentes;
  }
  const taxa = (ausentes / emitidas) * 100;
  assert.ok(taxa > 3 && taxa < 7, `taxa fora do esperado: ${taxa}`);
});

test("com poucos guichês e fila cheia, as SP continuam sendo atendidas", () => {
  const r = simularDia({ semente: 3, guiches: 1, chegadasPorMinuto: 1.5 });
  assert.ok(r.porTipo.SP.atendidas > 0);
});
