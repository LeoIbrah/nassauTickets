import express from "express";
import cors from "cors";
import rotas from "./rotas.js";
import { tratarErros } from "./erros.js";
import { pool } from "./db.js";
import { fecharPendencias } from "./servicoFila.js";
import { EXPEDIENTE } from "./regras.js";

const app = express();
app.use(cors({ origin: (process.env.CORS_ORIGIN ?? "http://localhost:5173").split(",") }));
app.use(express.json());
app.use("/api", rotas);
app.use(tratarErros);

const porta = Number(process.env.PORT ?? 3001);
app.listen(porta, async () => {
  console.log(`nassauTickets backend em http://localhost:${porta}/api`);
  if (!process.env.JWT_SECRET) console.warn("AVISO: defina JWT_SECRET no arquivo .env");
  try {
    await pool.query("SELECT 1");
    console.log("MySQL conectado.");
    await fecharPendencias(); // limpa pendências de dias anteriores
  } catch (erro) {
    console.error("Não foi possível conectar ao MySQL:", erro.code ?? erro.message);
  }
});

// Fim do expediente (17h): descarta as senhas que sobraram na fila.
if (process.env.IGNORAR_EXPEDIENTE !== "true") {
  setInterval(async () => {
    try {
      const [[{ h }]] = await pool.query("SELECT HOUR(NOW()) AS h");
      if (h >= EXPEDIENTE.fim) await fecharPendencias({ incluirHoje: true });
    } catch (erro) {
      console.error("Falha ao encerrar expediente:", erro.code ?? erro.message);
    }
  }, 60_000);
}
