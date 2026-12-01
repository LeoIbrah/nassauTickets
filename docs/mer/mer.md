# Modelo Entidade-Relacionamento (MER)

Implementado em [`backend/sql/schema.sql`](../../backend/sql/schema.sql) (MySQL 8.0).

```mermaid
erDiagram
    USUARIOS ||--o{ ATENDIMENTOS : realiza
    GUICHES ||--o{ ATENDIMENTOS : recebe
    SENHAS ||--o| ATENDIMENTOS : "gera"
    SENHAS ||--o{ HISTORICO_ESTADOS : registra
    CONTROLE_FILA ||--o{ SENHAS : "controla o dia de"

    USUARIOS {
        int id PK
        string nome
        string login UK
        string senha_hash
        string perfil "ATENDENTE | GESTOR"
        bool ativo
    }
    GUICHES {
        int id PK
        int numero UK
        bool ativo
    }
    CONTROLE_FILA {
        date data PK
        bool proxima_eh_sp
        int seq_sp
        int seq_sg
        int seq_se
    }
    SENHAS {
        int id PK
        string numero UK "YYMMDD-PPSQ"
        string tipo "SP | SG | SE"
        date data
        int sequencia
        string estado
        datetime emitida_em
        datetime descartada_em
    }
    ATENDIMENTOS {
        int id PK
        int senha_id FK
        int usuario_id FK
        int guiche_id FK
        datetime primeira_chamada
        datetime segunda_chamada
        datetime inicio
        datetime fim
    }
    HISTORICO_ESTADOS {
        int id PK
        int senha_id FK
        string estado
        datetime em
    }
```

## Observações

- `controle_fila` tem uma linha por dia: guarda a sequência de cada tipo (reinício diário) e de quem é a vez na alternância. A linha é bloqueada nas operações de emitir e chamar, resolvendo a concorrência.
- `historico_estados` registra cada mudança de estado da senha (máquina de estados).
- `atendimentos` guarda os horários usados no relatório de auditoria e no tempo médio.
