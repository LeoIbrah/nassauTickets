import { useEffect, useState } from "react";

// Consulta a API de tempos em tempos. Se falhar, mantém os últimos dados,
// guarda o erro e tenta de novo (reconexão automática).
export function usePolling(buscar, intervaloMs) {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [atualizadoEm, setAtualizadoEm] = useState(null);

  useEffect(() => {
    let ativo = true;
    let temporizador;

    async function ciclo() {
      let falhou = false;
      try {
        const resultado = await buscar();
        if (!ativo) return;
        setDados(resultado);
        setErro(null);
        setAtualizadoEm(new Date());
      } catch (e) {
        falhou = true;
        if (ativo) setErro(e);
      }
      if (ativo) temporizador = setTimeout(ciclo, falhou ? Math.max(intervaloMs, 5000) : intervaloMs);
    }

    ciclo();
    return () => {
      ativo = false;
      clearTimeout(temporizador);
    };
  }, [buscar, intervaloMs]);

  return { dados, erro, atualizadoEm };
}
