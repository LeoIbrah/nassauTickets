// Faixa de aviso (erro ou informação) acessível a leitores de tela.
export default function Aviso({ children, tipo = "erro" }) {
  return (
    <p role={tipo === "erro" ? "alert" : "status"} className={`aviso aviso-${tipo}`}>
      {children}
    </p>
  );
}
