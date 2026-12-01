import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api.js";
import { usePolling } from "../hooks/usePolling.js";
import { falar } from "../services/audio.js";
import { TIPOS, textoDaChamada } from "../utils/senhas.js";
import SenhaTag from "../components/SenhaTag.jsx";
import Aviso from "../components/Aviso.jsx";

export default function Atendente() {
  const [guiches, setGuiches] = useState([]);
  const [guiche, setGuiche] = useState(null);
  const [mensagem, setMensagem] = useState("");
  const [audio, setAudio] = useState(false);
  const [versao, setVersao] = useState(0); // muda a cada ação para recarregar já

  useEffect(() => {
    api
      .get("/guiches")
      .then((r) => {
        setGuiches(r.guiches);
        setGuiche((atual) => atual ?? r.guiches[0]?.numero ?? null);
      })
      .catch((e) => setMensagem(e.message));
  }, []);

  const buscar = useCallback(
    () => (guiche == null ? Promise.resolve(null) : api.get(`/atendimento/atual?guiche=${guiche}`)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [guiche, versao]
  );
  const { dados, erro } = usePolling(buscar, 3000);
  const atual = dados?.senha ?? null;
  const filas = dados?.filas ?? { SP: 0, SG: 0, SE: 0 };

  async function agir(caminho, { falarChamada = false } = {}) {
    setMensagem("");
    try {
      const r = await api.post(`/atendimento/${caminho}`, { guiche });
      if (falarChamada && audio) falar(textoDaChamada(r.senha, r.ultimaChamada));
      setVersao((v) => v + 1);
    } catch (e) {
      setMensagem(e.message);
    }
  }

  const emAtendimento = atual?.estado === "EM_ATENDIMENTO";

  return (
    <main className="tela atendente">
      <h1>Atendimento</h1>

      {erro && <Aviso>{erro.message} Tentando reconectar...</Aviso>}

      <div className="linha">
        <label className="campo">
          Guichê
          <select value={guiche ?? ""} onChange={(e) => setGuiche(Number(e.target.value))}>
            {guiches.map((g) => (
              <option key={g.id} value={g.numero}>{g.numero}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          <input type="checkbox" checked={audio} onChange={(e) => setAudio(e.target.checked)} />
          Tocar áudio neste computador
        </label>
      </div>

      <section className="fila-resumo" aria-label="Senhas aguardando">
        {Object.keys(TIPOS).map((t) => (
          <div key={t} className={`contador tipo-${t}`}>
            <strong>{filas[t]}</strong>
            <span>{TIPOS[t]}</span>
          </div>
        ))}
      </section>

      <section className="atual" aria-live="polite">
        {atual ? (
          <>
            <SenhaTag numero={atual.numero} tipo={atual.tipo} grande />
            <p>
              {emAtendimento
                ? "Em atendimento"
                : atual.estado === "CHAMADA_NOVAMENTE"
                  ? "Chamada 2 de 2 (última chamada)"
                  : "Chamada 1 de 2"}
            </p>
          </>
        ) : (
          <p className="apoio">Guichê livre.</p>
        )}
      </section>

      <div className="acoes">
        <button onClick={() => agir("chamar", { falarChamada: true })} disabled={!!atual || guiche == null}>
          Chamar próxima
        </button>
        <button onClick={() => agir("chamar-novamente", { falarChamada: true })} disabled={atual?.estado !== "CHAMADA"}>
          Chamar novamente
        </button>
        <button onClick={() => agir("iniciar")} disabled={!atual || emAtendimento}>
          Iniciar atendimento
        </button>
        <button onClick={() => agir("finalizar")} disabled={!emAtendimento}>
          Finalizar atendimento
        </button>
        <button className="secundario" onClick={() => agir("nao-compareceu")} disabled={atual?.estado !== "CHAMADA_NOVAMENTE"}>
          Cliente não compareceu
        </button>
      </div>

      {mensagem && <Aviso>{mensagem}</Aviso>}
    </main>
  );
}
