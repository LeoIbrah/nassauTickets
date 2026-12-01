-- Esquema do banco nassautickets (MySQL 8.0)
-- O banco em si e criado por "npm run db:setup".

CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  login VARCHAR(50) NOT NULL UNIQUE,
  senha_hash VARCHAR(100) NOT NULL,
  perfil ENUM('ATENDENTE','GESTOR') NOT NULL DEFAULT 'ATENDENTE',
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS guiches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  numero INT NOT NULL UNIQUE,
  ativo TINYINT(1) NOT NULL DEFAULT 1
);

-- Uma linha por dia: guarda a sequencia de cada tipo e de quem e a vez.
-- A linha do dia e bloqueada (SELECT ... FOR UPDATE) ao emitir e ao chamar,
-- o que serializa as operacoes e evita que dois atendentes recebam a mesma senha.
CREATE TABLE IF NOT EXISTS controle_fila (
  data DATE PRIMARY KEY,
  proxima_eh_sp TINYINT(1) NOT NULL DEFAULT 1,
  seq_sp INT NOT NULL DEFAULT 0,
  seq_sg INT NOT NULL DEFAULT 0,
  seq_se INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS senhas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  numero VARCHAR(16) NOT NULL UNIQUE,
  tipo ENUM('SP','SG','SE') NOT NULL,
  data DATE NOT NULL,
  sequencia INT NOT NULL,
  estado ENUM('EMITIDA','AGUARDANDO','CHAMADA','CHAMADA_NOVAMENTE',
              'EM_ATENDIMENTO','ATENDIDA','NAO_COMPARECEU') NOT NULL,
  emitida_em DATETIME NOT NULL,
  descartada_em DATETIME NULL,
  UNIQUE KEY uq_senha_dia (data, tipo, sequencia),
  KEY idx_fila (data, estado, tipo, id)
);

CREATE TABLE IF NOT EXISTS atendimentos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  senha_id INT NOT NULL UNIQUE,
  usuario_id INT NOT NULL,
  guiche_id INT NOT NULL,
  primeira_chamada DATETIME NOT NULL,
  segunda_chamada DATETIME NULL,
  inicio DATETIME NULL,
  fim DATETIME NULL,
  FOREIGN KEY (senha_id) REFERENCES senhas(id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  FOREIGN KEY (guiche_id) REFERENCES guiches(id)
);

CREATE TABLE IF NOT EXISTS historico_estados (
  id INT AUTO_INCREMENT PRIMARY KEY,
  senha_id INT NOT NULL,
  estado VARCHAR(20) NOT NULL,
  em DATETIME NOT NULL,
  FOREIGN KEY (senha_id) REFERENCES senhas(id)
);
