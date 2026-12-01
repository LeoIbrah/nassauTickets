// Tabela reutilizável: colunas = [{ chave, titulo, formatar? }], linhas = [{...}]
export default function Tabela({ colunas, linhas, vazio = "Sem registros no período." }) {
  if (!linhas.length) return <p className="apoio">{vazio}</p>;
  return (
    <div className="tabela-scroll">
      <table>
        <thead>
          <tr>
            {colunas.map((c) => (
              <th key={c.chave} scope="col">{c.titulo}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha, i) => (
            <tr key={i}>
              {colunas.map((c) => (
                <td key={c.chave}>{c.formatar ? c.formatar(linha[c.chave], linha) : (linha[c.chave] ?? "")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
