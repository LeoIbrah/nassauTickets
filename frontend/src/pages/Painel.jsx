import { useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";
import { usePolling } from "../hooks/usePolling.js";
import { falar } from "../services/audio.js";
import { textoDaChamada } from "../utils/senhas.js";
import SenhaTag from "../components/SenhaTag.jsx";
import Aviso from "../components/Aviso.jsx";

const buscarPainel = () => api.get("/painel");

export default function Painel() {
  const { dados, erro, atualizadoEm } = usePolling(buscarPainel, 2000);
  const [audioAtivo, setAudioAtivo] = useState(false);
  const ultimaChave = useRef(null);

  const [atual, ...anteriores] = dados?.chamadas ?? [];

  // Fala quando surge uma chamada nova (ou a "última chamada" da mesma senha).
  useEffect(() => {
    if (!dados) return;
    const chave = atual ? `${atual.numero}|${atual.ultima_chamada}` : "vazio";
    if (ultimaChave.current === null) {
      ultimaChave.current = chave; // primeira carga: não fala
      return;
    }
    if (chave !== ultimaChave.current) {
      ultimaChave.current = chave;
      if (atual && audioAtivo) falar(textoDaChamada(atual, atual.ultima_chamada));
    }
  }, [dados, atual, audioAtivo]);

  return (
    <main className="tela painel">
      <h1>Painel de chamadas</h1>

      {erro && (
        <Aviso>
          Sistema temporariamente indisponível. Exibindo as últimas informações recebidas.
          Tentando reconectar...
        </Aviso>
      )}

      <button className="secundario" onClick={() => setAudioAtivo((a) => !a)} aria-pressed={audioAtivo}>
        {audioAtivo ? "Desativar áudio" : "Ativar áudio"}
      </button>

      <section aria-live="assertive" aria-label="Senha chamada agora" className="destaque">
        {atual ? (
          <>
            <SenhaTag numero={atual.numero} tipo={atual.tipo} grande />
            <p className="guiche">Guichê {atual.guiche}</p>
            {atual.ultima_chamada && <p className="ultima-chamada">Última chamada</p>}
          </>
        ) : (
          <p className="apoio">{dados ? "Nenhuma senha chamada até o momento." : "Conectando ao sistema..."}</p>
        )}
      </section>

      {anteriores.length > 0 && (
        <section aria-label="Chamadas anteriores">
          <h2>Chamadas anteriores</h2>
          <ul className="historico">
            {anteriores.map((u) => (
              <li key={u.numero}>
                <SenhaTag numero={u.numero} tipo={u.tipo} />
                <span>Guichê {u.guiche}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {atualizadoEm && <p className="apoio">Atualizado às {atualizadoEm.toLocaleTimeString("pt-BR")}</p>}
    </main>
  );
}
