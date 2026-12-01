import { useState } from "react";
import { api } from "../services/api.js";
import { TIPOS, NOMES_ESTADO, hojeISO, formatarDataHora } from "../utils/senhas.js";
import Tabela from "../components/Tabela.jsx";
import Aviso from "../components/Aviso.jsx";

const hora = (v) => (v ? v.split(" ")[1] : "");

export default function Relatorios() {
  const [periodo, setPeriodo] = useState("diario");
  const [referencia, setReferencia] = useState(hojeISO());
  const [relatorio, setRelatorio] = useState(null);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  const [guiches, setGuiches] = useState(3);
  const [chegadas, setChegadas] = useState(0.6);
  const [simulacao, setSimulacao] = useState(null);

  function mudarPeriodo(valor) {
    setPeriodo(valor);
    setReferencia(valor === "diario" ? hojeISO() : hojeISO().slice(0, 7));
  }

  async function gerar(evento) {
    evento.preventDefault();
    setCarregando(true);
    setErro("");
    try {
      setRelatorio(await api.get(`/relatorios?periodo=${periodo}&ref=${referencia}`));
    } catch (e) {
      setRelatorio(null);
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  async function simular(evento) {
    evento.preventDefault();
    setErro("");
    try {
      setSimulacao(await api.get(`/relatorios/simulacao?guiches=${guiches}&chegadas=${chegadas}&semente=${Date.now()}`));
    } catch (e) {
      setErro(e.message);
    }
  }

  const resumo = relatorio?.resumo;

  return (
    <main className="tela">
      <h1>Relatórios</h1>

      <form className="formulario linha" onSubmit={gerar}>
        <label>
          Período
          <select value={periodo} onChange={(e) => mudarPeriodo(e.target.value)}>
            <option value="diario">Diário</option>
            <option value="mensal">Mensal</option>
          </select>
        </label>
        <label>
          {periodo === "diario" ? "Data" : "Mês"}
          <input
            type={periodo === "diario" ? "date" : "month"}
            value={referencia}
            onChange={(e) => setReferencia(e.target.value)}
            required
          />
        </label>
        <button type="submit" disabled={carregando}>{carregando ? "Gerando..." : "Gerar relatório"}</button>
      </form>

      {erro && <Aviso>{erro}</Aviso>}

      {resumo && (
        <>
          <section>
            <h2>Quantitativos</h2>
            <div className="cards">
              <div className="card"><strong>{resumo.total.emitidas}</strong><span>Emitidas</span></div>
              <div className="card"><strong>{resumo.total.atendidas}</strong><span>Atendidas</span></div>
              <div className="card"><strong>{resumo.total.nao_compareceu}</strong><span>Não compareceram</span></div>
              <div className="card"><strong>{resumo.total.descartadas}</strong><span>Descartadas</span></div>
              <div className="card"><strong>{resumo.total.taxa_nao_comparecimento}%</strong><span>Taxa de não comparecimento</span></div>
            </div>
            <Tabela
              colunas={[
                { chave: "tipo", titulo: "Prioridade", formatar: (v) => `${v} - ${TIPOS[v]}` },
                { chave: "emitidas", titulo: "Emitidas" },
                { chave: "atendidas", titulo: "Atendidas" },
                { chave: "nao_compareceu", titulo: "Não compareceram" },
                { chave: "descartadas", titulo: "Descartadas" },
              ]}
              linhas={Object.entries(resumo.porTipo).map(([tipo, v]) => ({ tipo, ...v }))}
            />
          </section>

          <section>
            <h2>Tempo médio de atendimento (TM)</h2>
            <Tabela
              colunas={[
                { chave: "tipo", titulo: "Prioridade" },
                { chave: "atendimentos", titulo: "Atendimentos" },
                { chave: "tm_min", titulo: "TM (min)" },
                { chave: "espera_min", titulo: "Espera média (min)" },
              ]}
              linhas={relatorio.tempoMedio}
            />
            <h3>Atendimentos por hora</h3>
            <Tabela
              colunas={[
                { chave: "hora", titulo: "Hora", formatar: (v) => `${String(v).padStart(2, "0")}h` },
                { chave: "atendidas", titulo: "Atendidas" },
              ]}
              linhas={relatorio.porHora}
            />
          </section>

          <section>
            <h2>Relatório detalhado das senhas</h2>
            <Tabela
              colunas={[
                { chave: "numero", titulo: "Senha" },
                { chave: "tipo", titulo: "Tipo" },
                { chave: "estado", titulo: "Situação", formatar: (v) => NOMES_ESTADO[v] ?? v },
                { chave: "emitida_em", titulo: "Emissão", formatar: formatarDataHora },
                { chave: "atendimento_em", titulo: "Atendimento", formatar: formatarDataHora },
                { chave: "guiche", titulo: "Guichê" },
              ]}
              linhas={relatorio.detalhado}
            />
          </section>

          <section>
            <h2>Relatório de auditoria</h2>
            <Tabela
              colunas={[
                { chave: "atendente", titulo: "Atendente" },
                { chave: "guiche", titulo: "Guichê" },
                { chave: "senha", titulo: "Senha" },
                { chave: "primeira_chamada", titulo: "1ª chamada", formatar: hora },
                { chave: "segunda_chamada", titulo: "2ª chamada", formatar: hora },
                { chave: "inicio", titulo: "Início", formatar: hora },
                { chave: "fim", titulo: "Fim", formatar: hora },
              ]}
              linhas={relatorio.auditoria}
            />
          </section>
        </>
      )}

      <section>
        <h2>Simulação de desempenho</h2>
        <p className="apoio">
          Simula um dia (7h às 17h) com as regras do documento: TM aleatório por tipo e 5% de
          clientes que não comparecem. Serve para dimensionar o número de guichês.
        </p>
        <form className="formulario linha" onSubmit={simular}>
          <label>
            Guichês
            <input type="number" min="1" max="20" value={guiches} onChange={(e) => setGuiches(Number(e.target.value))} />
          </label>
          <label>
            Chegadas por minuto
            <input type="number" min="0.1" max="3" step="0.1" value={chegadas} onChange={(e) => setChegadas(Number(e.target.value))} />
          </label>
          <button type="submit">Simular</button>
        </form>
        {simulacao && (
          <>
            <div className="cards">
              <div className="card"><strong>{simulacao.total.emitidas}</strong><span>Emitidas</span></div>
              <div className="card"><strong>{simulacao.total.atendidas}</strong><span>Atendidas</span></div>
              <div className="card"><strong>{simulacao.total.descartadas}</strong><span>Descartadas no fim do dia</span></div>
              <div className="card"><strong>{simulacao.total.taxaAusencia}%</strong><span>Não compareceram</span></div>
            </div>
            <Tabela
              colunas={[
                { chave: "tipo", titulo: "Tipo" },
                { chave: "emitidas", titulo: "Emitidas" },
                { chave: "atendidas", titulo: "Atendidas" },
                { chave: "ausentes", titulo: "Ausentes" },
                { chave: "descartadas", titulo: "Descartadas" },
                { chave: "tmMin", titulo: "TM (min)" },
                { chave: "esperaMediaMin", titulo: "Espera média (min)" },
                { chave: "esperaMaxMin", titulo: "Espera máx. (min)" },
              ]}
              linhas={Object.entries(simulacao.porTipo).map(([tipo, v]) => ({ tipo, ...v }))}
            />
          </>
        )}
      </section>
    </main>
  );
}
