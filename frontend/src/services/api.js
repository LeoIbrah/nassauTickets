// Comunicação com o backend (API REST, JSON).
const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3001/api";
const CHAVE_SESSAO = "nassautickets:sessao";

export function obterSessao() {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE_SESSAO));
  } catch {
    return null;
  }
}

export function salvarSessao(sessao) {
  sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
}

export function limparSessao() {
  sessionStorage.removeItem(CHAVE_SESSAO);
}

export class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem);
    this.status = status; // 0 = não conseguiu falar com o servidor
  }
}

async function chamar(metodo, caminho, corpo) {
  const sessao = obterSessao();
  let resposta;
  try {
    resposta = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      headers: {
        "Content-Type": "application/json",
        ...(sessao ? { Authorization: `Bearer ${sessao.token}` } : {}),
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ErroApi("Sistema temporariamente indisponível.", 0);
  }
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    if (resposta.status === 401 && sessao) {
      limparSessao();
      window.dispatchEvent(new Event("sessao-expirada"));
    }
    throw new ErroApi(dados?.erro ?? "Erro inesperado.", resposta.status);
  }
  return dados;
}

export const api = {
  get: (caminho) => chamar("GET", caminho),
  post: (caminho, corpo) => chamar("POST", caminho, corpo ?? {}),
};
