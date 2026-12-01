import { useState } from "react";
import { api, salvarSessao } from "../services/api.js";
import Aviso from "../components/Aviso.jsx";

export default function Login({ onEntrar }) {
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function entrar(evento) {
    evento.preventDefault();
    setEnviando(true);
    setErro("");
    try {
      const sessao = await api.post("/auth/login", { login, senha });
      salvarSessao(sessao);
      onEntrar(sessao);
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="tela login">
      <h1>Entrar</h1>
      <p className="apoio">Área restrita a atendentes e ao gestor.</p>
      <form className="formulario" onSubmit={entrar}>
        <label>
          Login
          <input value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" required />
        </label>
        <label>
          Senha
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" required />
        </label>
        <button type="submit" disabled={enviando}>{enviando ? "Entrando..." : "Entrar"}</button>
      </form>
      {erro && <Aviso>{erro}</Aviso>}
    </main>
  );
}
