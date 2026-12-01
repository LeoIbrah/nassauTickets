import { useEffect, useState } from "react";
import { api } from "../services/api.js";
import { TIPOS } from "../utils/senhas.js";
import SenhaTag from "../components/SenhaTag.jsx";
import Aviso from "../components/Aviso.jsx";

const OPCOES = [
  { tipo: "SP", descricao: "Idosos, gestantes, pessoas com deficiência" },
  { tipo: "SG", descricao: "Atendimento geral" },
  { tipo: "SE", descricao: "Retirar resultados de exames" },
];

export default function Totem() {
  const [emitida, setEmitida] = useState(null);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  // Some da tela depois de 15 segundos, para o próximo cliente.
  useEffect(() => {
    if (!emitida) return;
    const temporizador = setTimeout(() => setEmitida(null), 15000);
    return () => clearTimeout(temporizador);
  }, [emitida]);

  async function emitir(tipo) {
    setEnviando(true);
    setErro("");
    try {
      const resposta = await api.post("/senhas", { tipo });
      setEmitida(resposta.senha);
    } catch (e) {
      setEmitida(null);
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="tela totem">
      <h1>Retire sua senha</h1>
      <p className="apoio">Escolha o tipo de atendimento e aguarde ser chamado no painel.</p>

      <div className="opcoes">
        {OPCOES.map((o) => (
          <button key={o.tipo} className={`opcao tipo-${o.tipo}`} onClick={() => emitir(o.tipo)} disabled={enviando}>
            <strong>{TIPOS[o.tipo]}</strong>
            <span>{o.descricao}</span>
          </button>
        ))}
      </div>

      {erro && <Aviso>{erro}</Aviso>}

      {emitida && (
        <section className="ticket" aria-live="polite">
          <p>Sua senha</p>
          <SenhaTag numero={emitida.numero} tipo={emitida.tipo} grande />
          <p>Acompanhe a chamada no painel.</p>
        </section>
      )}
    </main>
  );
}
