# Sequência: chamar próxima senha

```mermaid
sequenceDiagram
    actor AA as Atendente
    participant FE as Frontend
    participant AS as Sistema (backend)
    participant DB as Banco de dados
    participant PN as Painel

    AA->>FE: Clica em "Chamar próxima"
    FE->>AS: POST /senhas/chamar (guichê)
    AS->>DB: BEGIN + bloqueia a linha do dia (SELECT ... FOR UPDATE)
    AS->>DB: Aplica a regra de prioridade e seleciona a senha
    DB-->>AS: Senha escolhida
    AS->>DB: Atualiza estado para CHAMADA + auditoria + COMMIT
    AS-->>FE: Senha, guichê e texto do áudio
    PN->>AS: Consulta GET /painel a cada 2 s
    AS-->>PN: 5 últimas chamadas
    PN->>PN: Detecta a nova chamada e toca o áudio
```
