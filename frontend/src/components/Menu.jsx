const TELAS = [
  { id: "totem", nome: "Totem", acesso: "publico" },
  { id: "painel", nome: "Painel", acesso: "publico" },
  { id: "atendente", nome: "Atendente", acesso: "atendente" },
  { id: "relatorios", nome: "Relatórios", acesso: "gestor" },
  { id: "cadastros", nome: "Cadastros", acesso: "gestor" },
];

export default function Menu({ atual, sessao, onSair }) {
  // Gestor vê tudo; atendente não vê as telas de gestão.
  const visiveis = TELAS.filter((t) => t.acesso !== "gestor" || sessao?.usuario.perfil === "GESTOR");
  return (
    <header className="menu">
      <a className="marca" href="#/totem">nassauTickets</a>
      <nav aria-label="Telas do sistema">
        {visiveis.map((t) => (
          <a key={t.id} href={`#/${t.id}`} aria-current={atual === t.id ? "page" : undefined}>
            {t.nome}
          </a>
        ))}
      </nav>
      {sessao && (
        <div className="usuario">
          <span>{sessao.usuario.nome}</span>
          <button onClick={onSair}>Sair</button>
        </div>
      )}
    </header>
  );
}
