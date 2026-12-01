# nassauTickets

Sistema de Controle de Atendimento (tickets) para um Laboratório de Análises Clínicas.

> **Vídeo de apresentação (até 1 minuto):** [`apresentacao.mp4`](apresentacao.mp4), na raiz do repositório.

## Descrição

O nassauTickets controla a emissão, a fila, a chamada e o atendimento de senhas de um laboratório. O cliente retira a senha em um **totem**, acompanha as chamadas em um **painel** (com áudio) e é atendido em um guichê por um **atendente**. O **gestor** consulta relatórios e faz cadastros. As regras seguem o documento "Sistema para controle de atendimento" (UNINASSAU).

## Objetivo

Aplicar conhecimentos de desenvolvimento Web, React, API REST, banco de dados, Git/GitHub e documentação em um sistema com regras de negócio reais: prioridades de atendimento, máquina de estados, concorrência, auditoria e relatórios.

## Membros

| Nome | Matrícula | Papel |
|------|-----------|-------|
| Leonardo Ibrahim | 01773992 | Scrum Master |
| Leonardo Ibrahim | 01773992 | Documentador |
| Leonardo Ibrahim | 01773992 | Desenvolvedor |
| Leonardo Ibrahim | 01773992 | Testador |

> Projeto desenvolvido individualmente; o integrante acumula todos os papéis.

## Tecnologias

| Camada | Tecnologia |
|--------|-----------|
| Frontend | React 19 + Vite 7 |
| Backend | Node.js LTS 22 + Express 5 |
| Banco de dados | MySQL 8.0 |
| Autenticação | JWT (jsonwebtoken) e senhas com hash bcrypt (bcryptjs) |
| Testes | `node:test` |
| Documentação | Markdown + Mermaid |

### Justificativa da escolha do backend

Node.js com Express usa a mesma linguagem (JavaScript) do frontend React, reduz o número de ferramentas, tem bom desempenho para uma API de muitas requisições curtas (painel, totem e atendentes) e está entre as opções suportadas pela infraestrutura do laboratório. O driver `mysql2` permite usar transações e bloqueio de linhas do MySQL 8.0 para resolver a concorrência.

## Arquitetura

```
Totem ─────────┐
Painel ────────┼── React (frontend) ── HTTP/JSON ──> Express (backend) ──> MySQL 8.0
Atendente ─────┤                                    regras de fila,
Gestor ────────┘                                    login JWT, relatórios
```

- **Concorrência:** emitir e chamar senhas rodam em uma transação que bloqueia a linha do dia (`SELECT ... FOR UPDATE`), então dois atendentes nunca recebem a mesma senha.
- **Falhas:** se a API ou o banco cair, o painel e as telas mostram "Sistema temporariamente indisponível", mantêm a última informação e tentam reconectar sozinhos.
- **Máquina de estados:** EMITIDA → AGUARDANDO → CHAMADA → CHAMADA_NOVAMENTE → EM_ATENDIMENTO → ATENDIDA (ou NÃO_COMPARECEU), com histórico em `historico_estados`.

## Estrutura do repositório

```
nassauTickets/
├── backend/        API Express, regras de fila, SQL e testes
├── docs/
│   ├── branding/
│   ├── mer/        Modelo Entidade-Relacionamento
│   ├── mockups/
│   ├── models/uml/ Casos de uso, máquina de estados, sequência
│   └── requirements/ Requisitos, regras de negócio, API, indicadores
├── frontend/       React (Totem, Painel, Atendente, Relatórios, Cadastros)
├── .gitignore
├── LICENSE
└── README.md
```

## Pré-requisitos

- Node.js 22 (LTS) e npm
- MySQL 8.0 em execução
- Git

## Instalação

```bash
git clone https://github.com/LeoIbrah/nassauTickets.git
cd nassauTickets
```

### 1. Backend e banco de dados

```bash
cd backend
npm install
copy .env.example .env      # no Linux/Mac: cp .env.example .env
```

Abra o arquivo `.env` e preencha `DB_PASSWORD` (senha do seu MySQL) e `JWT_SECRET`. Depois crie o banco, as tabelas e os usuários iniciais:

```bash
npm run db:setup
```

### 2. Frontend

```bash
cd ../frontend
npm install
```

## Execução

Use **dois terminais**.

```bash
# Terminal 1 - backend (porta 3001)
cd backend
npm start

# Terminal 2 - frontend (porta 5173)
cd frontend
npm run dev
```

Abra `http://localhost:5173` e use as telas (cada uma pode ficar em uma aba):

| Tela | Endereço | Acesso |
|------|----------|--------|
| Totem | `/#/totem` | público |
| Painel | `/#/painel` | público |
| Atendente | `/#/atendente` | login |
| Relatórios | `/#/relatorios` | gestor |
| Cadastros | `/#/cadastros` | gestor |

### Usuários iniciais

Criados por `npm run db:setup` (senhas definidas no `.env`; troque em uso real):

| Login | Senha padrão | Perfil |
|-------|--------------|--------|
| `gestor` | `gestor123` | Gestor (também atende) |
| `atendente1` | `atendente123` | Atendente |

## Configuração (`backend/.env`)

| Variável | Para que serve |
|----------|----------------|
| `PORT` | Porta da API (padrão 3001) |
| `CORS_ORIGIN` | Endereço(s) do frontend autorizados (padrão `http://localhost:5173`) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexão com o MySQL |
| `JWT_SECRET` | Segredo usado para assinar os tokens de login |
| `IGNORAR_EXPEDIENTE` | `true` ignora o horário 7h-17h (testes e demonstração); use `false` em produção |
| `SENHA_GESTOR`, `SENHA_ATENDENTE` | Senhas iniciais criadas pelo `db:setup` |

No frontend, `VITE_API_URL` (opcional) muda o endereço da API; veja `frontend/.env.example`.

## Testes e simulação

```bash
cd backend
npm test          # regras de prioridade, numeração, TM e simulação
npm run simular   # simula um dia de atendimento no terminal
```

## Branches

| Branch | Uso |
|--------|-----|
| `main` | Versão estável; recebe apenas merges da `dev` |
| `dev` | Desenvolvimento; todos os commits são feitos aqui primeiro |

Padrão de commits: `feat:`, `fix:`, `docs:`, `chore:`.

## Documentação

- [Requisitos e regras de negócio](docs/requirements/requisitos.md)
- [API REST](docs/requirements/api.md)
- [Indicadores de desempenho](docs/requirements/indicadores-desempenho.md)
- [Máquina de estados](docs/models/uml/maquina-de-estados.md)
- [Casos de uso](docs/models/uml/casos-de-uso.md)
- [Diagrama de sequência](docs/models/uml/sequencia-chamar-proxima.md)
- [Modelo Entidade-Relacionamento](docs/mer/mer.md)

## Segurança, LGPD e acessibilidade

- **Segurança:** senhas com hash bcrypt, login com JWT (8 h), perfis (atendente/gestor), consultas SQL parametrizadas e limite de tentativas de login.
- **LGPD:** o cliente é anônimo (nenhum dado pessoal é coletado); só atendentes e gestor têm cadastro, com o mínimo necessário (nome e login).
- **Acessibilidade:** fonte de alta legibilidade, contraste, foco visível, navegação por teclado, regiões `aria-live` no painel e áudio das chamadas.

## Licença

[MIT](LICENSE)
