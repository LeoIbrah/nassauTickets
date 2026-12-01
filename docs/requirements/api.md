# API REST do nassauTickets

Base: `http://localhost:3001/api` · Formato: JSON · Autenticação: `Authorization: Bearer <token>`.

| Método | Rota | Acesso | Descrição |
|--------|------|--------|-----------|
| GET | `/saude` | público | Verifica se a API e o banco respondem |
| POST | `/auth/login` | público | `{ login, senha }` devolve `{ token, usuario }` |
| POST | `/senhas` | público (totem) | `{ tipo: "SP"｜"SG"｜"SE" }` emite a senha |
| GET | `/painel` | público | 5 últimas senhas chamadas |
| GET | `/guiches` | login | Lista os guichês ativos |
| GET | `/atendimento/atual?guiche=N` | login | Senha em andamento no guichê e tamanho das filas |
| POST | `/atendimento/chamar` | login | `{ guiche }` chama a próxima senha (regras de prioridade) |
| POST | `/atendimento/chamar-novamente` | login | Segunda chamada ("Última chamada") |
| POST | `/atendimento/iniciar` | login | Inicia o atendimento |
| POST | `/atendimento/finalizar` | login | Finaliza o atendimento |
| POST | `/atendimento/nao-compareceu` | login | Registra NÃO_COMPARECEU (após 2 chamadas) |
| POST | `/guiches` | gestor | `{ numero }` cadastra guichê |
| GET/POST | `/usuarios` | gestor | Lista e cadastra atendentes |
| GET | `/relatorios?periodo=diario｜mensal&ref=AAAA-MM-DD｜AAAA-MM` | gestor | Quantitativos, TM, detalhado e auditoria |
| GET | `/relatorios/simulacao?guiches=3&chegadas=0.6` | gestor | Simulação de um dia de atendimento |

Erros voltam como `{ "erro": "mensagem" }` com o status HTTP adequado (400, 401, 403, 404, 409, 503...).
