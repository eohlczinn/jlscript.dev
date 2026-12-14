# Fase 2 — baseline inicial por alvo

Classificação inicial por inspeção de fonte, não por equivalência funcional. Testes arquivados da Fase 1 não são comparações diferenciais do candidato atual.

| Alvo | Ponto de partida observado | Próxima evidência |
|---|---|---|
| Interpretador | Executa AST; referência para ordem, mutabilidade, exceções e efeitos. | Casos comuns pelos testes oficiais e comando original. |
| C++ | Emissor AST→C++; pipeline/extração explicitamente recusados no gerador; manifestos JLB ainda explícitos como indisponíveis nesse caminho. | Compilar e executar casos de aritmética, funções e controle pelo Native Build; registrar recusas. |
| JLSB | Emite arquivo JLSB finito com validação de cabeçalho e integridade. O código já recusa várias operações; execução em VM e semântica verificada não comprovadas. | Documentar formato real e testar versão/cabeçalho; não rotular exportação como execução. |
| WASM | Web Engine e integração de host existentes. Emissão WASM não comprova que toda lógica anunciada executa no módulo binário. | Navegador real e separação de resultados do módulo, UI e bridge; Complements AI de referência. |
| CLI, JLShell e editor | Rotas existentes; guard do catálogo mais runtime atual aprovado. | Compatibilidade e diagnósticos por alvo, clique e cancelamento no VS Code real e sem fallback oculto. |

Próxima coleta: versões, hash do candidato, comando usado, código de saída, diagnósticos e diferenças observáveis por fixture. Sem normalização de divergências semânticas.

## Pré-verificação observada no candidato anterior

O teste `test_native_compatibility_slice.py` foi executado com o candidato arquivado em `artifacts/fase2a-gate-20261212-0355/snapshot/build-native/release/jls.exe`. As quatro verificações do Inspector passaram para pipeline no alvo bytecode, o alvo interpretador, operadores em strings e comentários e alvo desconhecido. O teste das rotas de compilação falhou nos dois subcasos porque esse executável anterior ainda fornece os diagnósticos legados, enquanto o código atual inclui `requireFlowCompatibility` nessas rotas. É necessário repetir com um executável recompilado a partir da árvore atual antes de concluir que as rotas estão integradas.

O executável `build/jls.exe` também foi testado e rejeitou a opção `check --target`. Sua data precede a implementação de compatibilidade atual, portanto não constitui validação desse código. Um build independente estrito com paralelismo limitado a dois foi iniciado usando o candidato arquivado como runner. A primeira tentativa com o runner mais antigo falhou porque ele não reconhece a receita atual.
