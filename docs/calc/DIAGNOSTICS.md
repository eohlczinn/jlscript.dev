# Diagnósticos Calc

As operações usam o sistema de diagnóstico existente. O callback enriquece o erro com o nome real da operação, mantendo código, arquivo e localização de chamada disponíveis ao interpretador. Uma coluna dentro do texto matemático é informada na mensagem de sintaxe; não se confunde com a coluna do arquivo `.jls`. Nem todo erro numérico possui um subintervalo exato de fonte identificável.

| Código | Significado | Ação sugerida |
|---|---|---|
| JL-CALC-001 | Sintaxe matemática inválida | Verifique gramática e coluna na expressão |
| JL-CALC-002 | Domínio, singularidade, dimensão ou escala Real inválida | Confira denominadores, limites e dimensões |
| JL-CALC-003 | Tipo incompatível | Use bindings explícitos e entradas exatas quando exigidas |
| JL-CALC-004 | Operação fora do subconjunto certificado | Consulte as limitações e use método aplicável |
| JL-CALC-005 | Limite de recursos | Reduza bits, grau, termos, tokens, profundidade ou tamanho |
| JL-CALC-006 | Não convergência | Revise intervalo, tolerância, hipóteses e orçamento |

Erros de aridade/nome de parâmetro continuam sendo os oficiais do `FunctionSpec`. Não se troca exceção por texto de sucesso ou resultado zero. Saídas normais, `mostrar()`, listas, objetos, Flow e sua formatação global não foram modificados.

Configuração inválida é transacional: nenhum campo é aplicado se algum falhar. Reduzir limites limpa cache de AST, impedindo que uma expressão anteriormente aceita contorne novos limites por cache. Cálculos têm tetos finitos; cancelamento cooperativo global e orçamento total de todos os módulos ainda são pendências.
