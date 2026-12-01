import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api.js";
import Tabela from "../components/Tabela.jsx";
import Aviso from "../components/Aviso.jsx";

export default function Cadastros() {
  const [guiches, setGuiches] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [numero, setNumero] = useState("");
  const [novo, setNovo] = useState({ nome: "", login: "", senha: "" });
  const [mensagem, setMensagem] = useState(null); // { tipo, texto }

  const carregar = useCallback(async () => {
    try {
      const [g, u] = await Promise.all([api.get("/guiches"), api.get("/usuarios")]);
      setGuiches(g.guiches);
      setUsuarios(u.usuarios);
    } catch (e) {
      setMensagem({ tipo: "erro", texto: e.message });
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function enviar(evento, caminho, corpo, aoSucesso, textoSucesso) {
    evento.preventDefault();
    setMensagem(null);
    try {
      await api.post(caminho, corpo);
      aoSucesso();
      setMensagem({ tipo: "info", texto: textoSucesso });
      carregar();
    } catch (e) {
      setMensagem({ tipo: "erro", texto: e.message });
    }
  }

  return (
    <main className="tela">
      <h1>Cadastros</h1>
      {mensagem && <Aviso tipo={mensagem.tipo}>{mensagem.texto}</Aviso>}

      <section>
        <h2>Guichês</h2>
        <form
          className="formulario linha"
          onSubmit={(e) => enviar(e, "/guiches", { numero: Number(numero) }, () => setNumero(""), "Guichê cadastrado.")}
        >
          <label>
            Número do guichê
            <input type="number" min="1" max="99" value={numero} onChange={(e) => setNumero(e.target.value)} required />
          </label>
          <button type="submit">Cadastrar guichê</button>
        </form>
        <Tabela colunas={[{ chave: "numero", titulo: "Guichê" }]} linhas={guiches} />
      </section>

      <section>
        <h2>Atendentes</h2>
        <form
          className="formulario linha"
          onSubmit={(e) => enviar(e, "/usuarios", novo, () => setNovo({ nome: "", login: "", senha: "" }), "Atendente cadastrado.")}
        >
          <label>
            Nome
            <input value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} required />
          </label>
          <label>
            Login
            <input value={novo.login} onChange={(e) => setNovo({ ...novo, login: e.target.value.toLowerCase() })} required />
          </label>
          <label>
            Senha (mín. 6)
            <input type="password" value={novo.senha} onChange={(e) => setNovo({ ...novo, senha: e.target.value })} minLength={6} required />
          </label>
          <button type="submit">Cadastrar atendente</button>
        </form>
        <Tabela
          colunas={[
            { chave: "nome", titulo: "Nome" },
            { chave: "login", titulo: "Login" },
            { chave: "perfil", titulo: "Perfil" },
          ]}
          linhas={usuarios}
        />
      </section>
    </main>
  );
}
