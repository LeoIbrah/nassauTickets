import { useEffect, useState } from "react";
import Menu from "./components/Menu.jsx";
import Aviso from "./components/Aviso.jsx";
import Totem from "./pages/Totem.jsx";
import Painel from "./pages/Painel.jsx";
import Atendente from "./pages/Atendente.jsx";
import Relatorios from "./pages/Relatorios.jsx";
import Cadastros from "./pages/Cadastros.jsx";
import Login from "./pages/Login.jsx";
import { limparSessao, obterSessao } from "./services/api.js";

// acesso: publico (qualquer pessoa), atendente (login) ou gestor (login + perfil)
const PAGINAS = {
  totem: { Componente: Totem, acesso: "publico" },
  painel: { Componente: Painel, acesso: "publico" },
  atendente: { Componente: Atendente, acesso: "atendente" },
  relatorios: { Componente: Relatorios, acesso: "gestor" },
  cadastros: { Componente: Cadastros, acesso: "gestor" },
};

// Roteamento por hash (#/totem, #/painel...) para abrir cada tela em uma aba.
function paginaDaUrl() {
  const id = window.location.hash.replace("#/", "");
  return PAGINAS[id] ? id : "totem";
}

export default function App() {
  const [pagina, setPagina] = useState(paginaDaUrl);
  const [sessao, setSessao] = useState(obterSessao);

  useEffect(() => {
    const aoMudarHash = () => setPagina(paginaDaUrl());
    const aoExpirar = () => setSessao(null);
    window.addEventListener("hashchange", aoMudarHash);
    window.addEventListener("sessao-expirada", aoExpirar);
    return () => {
      window.removeEventListener("hashchange", aoMudarHash);
      window.removeEventListener("sessao-expirada", aoExpirar);
    };
  }, []);

  function sair() {
    limparSessao();
    setSessao(null);
  }

  const { Componente, acesso } = PAGINAS[pagina];
  let conteudo;
  if (acesso !== "publico" && !sessao) {
    conteudo = <Login onEntrar={setSessao} />;
  } else if (acesso === "gestor" && sessao.usuario.perfil !== "GESTOR") {
    conteudo = (
      <main className="tela">
        <Aviso>Acesso restrito ao gestor.</Aviso>
      </main>
    );
  } else {
    conteudo = <Componente />;
  }

  return (
    <>
      <Menu atual={pagina} sessao={sessao} onSair={sair} />
      {conteudo}
    </>
  );
}
