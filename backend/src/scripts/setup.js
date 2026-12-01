// Cria o banco, as tabelas e os dados iniciais. Uso: npm run db:setup
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import { readFile } from "node:fs/promises";

const banco = process.env.DB_NAME ?? "nassautickets";
if (!/^[A-Za-z0-9_]+$/.test(banco)) {
  console.error("DB_NAME inválido: use apenas letras, números e sublinhado.");
  process.exit(1);
}

let con;
try {
  con = await mysql.createConnection({
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    multipleStatements: true,
  });
} catch (erro) {
  if (erro.code === "ECONNREFUSED") console.error("O MySQL não está rodando (ou a porta está errada).");
  else if (erro.code === "ER_ACCESS_DENIED_ERROR") console.error("Usuário ou senha do MySQL incorretos. Confira o arquivo .env.");
  else console.error("Erro ao conectar:", erro.message);
  process.exit(1);
}

await con.query(`CREATE DATABASE IF NOT EXISTS \`${banco}\` CHARACTER SET utf8mb4`);
await con.query(`USE \`${banco}\``);
await con.query(await readFile(new URL("../../sql/schema.sql", import.meta.url), "utf8"));

for (const numero of [1, 2, 3, 4]) {
  await con.query("INSERT IGNORE INTO guiches (numero) VALUES (?)", [numero]);
}

const usuarios = [
  ["Gestor", "gestor", process.env.SENHA_GESTOR ?? "gestor123", "GESTOR"],
  ["Atendente 1", "atendente1", process.env.SENHA_ATENDENTE ?? "atendente123", "ATENDENTE"],
];
for (const [nome, login, senha, perfil] of usuarios) {
  const hash = await bcrypt.hash(senha, 10);
  await con.query(
    "INSERT IGNORE INTO usuarios (nome, login, senha_hash, perfil) VALUES (?, ?, ?, ?)",
    [nome, login, hash, perfil]
  );
}

await con.end();
console.log(`Banco "${banco}" pronto.`);
console.log("Usuários iniciais: gestor e atendente1 (senhas definidas no .env).");
