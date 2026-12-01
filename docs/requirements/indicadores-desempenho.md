# Proposta para quantificar e acompanhar o desempenho

Os indicadores saem do relatório do gestor (`/relatorios`) e da simulação (`/relatorios/simulacao`).

| Indicador | Como é medido | Para que serve |
|-----------|---------------|----------------|
| Tempo médio de atendimento (TM) por tipo | Média de `fim - inicio` das senhas ATENDIDA | Comparar com o esperado: SG 5 min, SP 15 min, SE 1 min |
| Tempo médio de espera por tipo | Média de `primeira_chamada - emitida_em` | Avaliar se a prioridade funciona (SP deve esperar menos) |
| Atendimentos por hora | Contagem de `fim` por hora | Achar horários de pico |
| Taxa de não comparecimento | NÃO_COMPARECEU ÷ emitidas | Comparar com a referência histórica de 5% |
| Senhas descartadas no fim do dia | Senhas com `descartada_em` | Indicar falta de capacidade (poucos guichês) |
| Simulação | `simularDia()` com N guichês | Dimensionar guichês antes de contratar ou remanejar |

**Acompanhamento:** o gestor gera o relatório diário ao fim do expediente e o mensal para ver tendências. Se a espera média de SG passar do aceitável ou houver descartes frequentes, a recomendação é aumentar guichês (testado na simulação).
