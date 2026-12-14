# Fase 2 — rastreabilidade inicial

Esta matriz identifica gates do plano oficial, não declara conclusão. A auditoria detalhada por capacidade e as evidências do candidato final permanecem pendentes. Fontes: `FASE_2_IMPLEMENTATION_PLAN.md`, `FASE_2_AUDITORIA.md` e `FASE_2_BACKEND_BASELINE.md`.

| Requisito | Pontos existentes ou alteração inicial | Evidência necessária | Estado |
| --- | --- | --- | --- |
| 2A: reutilizar frontend e unidade de compilação | `src/frontend/{lexer,parser,ast}`; `src/compiler/compilation_unit.hpp`; `src/compiler/{compiler,bytecode_compiler}.cpp` | Build, regressões das duas rotas e testes negativos com o candidato atual | Implementação inicial; build em andamento |
| 2A: semântica, escopos, valores, diagnóstico e origem | `src/runtime/core/{scope,value}.hpp`; `src/runtime/interpreter/`; `src/diagnostics/`; `src/tooling/language/inspector.cpp` | Contratos explícitos, testes semânticos e propagação de localização para todos os construtos; o recorte numérico já usa tabela lateral | Pendente |
| 2A: IR, IDs, blocos, efeitos, lowering e verificador | `src/compiler/ir.hpp`, `src/compiler/cpp_generator.cpp`; `tests_oficioal/unit/compiler_ir_test.cpp` | Compilar e validar o candidato pelo fluxo oficial, ampliar semântica, origem, efeitos e controle de fluxo | Recorte numérico puro implementado e teste unitário aprovado; integração no candidato pendente |
| 2A: matriz de capacidades e diferenciais | `docs/phase-1-backend-capabilities.json`; `docs/phase-1-capability-policies.json`; `tests_oficioal/integration/runtime/` | Inventário completo, saída, efeitos, falhas e recusa antecipada por alvo | Parcial, recorte de Flow |
| 2B: C++ por construção a partir da IR | `src/compiler/{compiler,cpp_generator}.cpp` | Artefatos executados e diferenciais para tipos, saída, ordem, identidade, efeitos e exceções | Pendente |
| 2C: JLSB versionado e VM executável | `src/compiler/bytecode_compiler.cpp`; `src/application/cli/jls_cli_build.cpp` | Verificação de instruções, execução real e diferenciais; validação de contêiner não prova execução | Pendente |
| 2D: IR e WASM preservando Web Engine | `src/application/cli/wasm*`; `tests_oficioal/integration/universal/test_wasm_preview.py` | Módulo e UI/Style reais no navegador com o candidato final; bridge e permissões | Pendente |
| 2E: otimização e desempenho | IR e backends futuros | Diferenciais de otimização e benchmarks reproduzíveis | Pendente |
| 2F: gate de release, Native Build, JLShell e extensão | `src/application/dev/native_release.hpp`; `vscode-extension/`; `tests_oficioal/editor/host/` | Build completo e incremental, guard, suites, JLB e navegador reais com o mesmo SHA-256 | Pendente |

A unidade atual reúne lexer/parser e preserva a vida dos nós; não é análise semântica nem integração do interpretador/WASM. A IR atual cobre apenas árvores numéricas puras com aritmética, sinais unários e comparações numéricas em um bloco linear e é consumida pelo gerador C++; as demais expressões seguem o caminho preexistente. O parser fornece uma tabela lateral opcional para intervalos do recorte numérico; origens não registradas permanecem desconhecidas. O bloco numérico recebe a identidade da fonte de entrada; imports e outros construtos ainda exigem integração. A emissão JLSB atual não demonstra uma VM. A matriz detalhada de todos os recursos do catálogo ainda deve ser produzida a partir do catálogo e de testes executados.

## Inventário agregado declarado pelo catálogo

Este retrato contém as 13 categorias de `phase-1-backend-capabilities.json`; os estados são declarações históricas do catálogo, não resultados do candidato atual. Não substitui o inventário dos recursos individuais nem testes de cada célula. JLSB indica emissão/validação do contêiner, não execução. Ver notas e evidências no próprio JSON.

| Recurso (identidade no catálogo) | Interpretador | C++ | Bytecode | WASM |
| --- | --- | --- | --- | --- |
| `applicationExecution` — Execução da aplicação no alvo | implemented | implemented | unavailable | implemented |
| `basicSyntax` — Sintaxe básica, aritmética e funções com retorno | implemented | implemented | partial | partial |
| `pipelineExtraction` — Pipeline e extração (>> e <<) | implemented | unavailable | unavailable | unavailable |
| `asyncExceptions` — Async/await, exceções e recuperação | implemented | unverified | unavailable | partial |
| `standardLibraries` — Bibliotecas nativas, aliases e métodos de coleção | implemented | partial | partial | partial |
| `jlbTextManifest` — JLB textual (entradas e imports locais) | implemented | unverified | unverified | implemented |
| `namespacedModules` — JLS Module com namespace e dependências | implemented | unverified | unverified | unavailable |
| `uiTree` — Árvore declarativa de UI e CSS básico | implemented | unverified | unavailable | implemented |
| `uiEvents` — Eventos e atualização de estado de UI | implemented | unverified | unavailable | implemented |
| `cssAdvanced` — CSS avançado, responsividade, calc e animações | partial | unverified | unavailable | partial |
| `jlsb` — Emissão e validação do bytecode binário JLSB | unavailable | unavailable | implemented | unavailable |
| `packaging` — Artefato de distribuição do alvo | unavailable | implemented | unverified | implemented |
| `compilerLdk` — LDK de linguagens personalizadas, Stage 1 | experimental | unverified | unverified | unverified |

## Inventário individual

`FASE_2_COMPATIBILIDADE_CATALOGO.csv` registra as 4.603 identidades do índice materializado e 18.412 células para os quatro alvos. Inclui condições, referências e proveniência declaradas pelo índice. A coluna `current_candidate_validation` fica `unverified` em todas as linhas: não infere aprovação da existência de evidência histórica. Regerar com `node tools/export-phase2-compatibility.js`; a ferramenta valida o formato serializado, mas não substitui o Architecture Guard ou a revisão individual das evidências.

As duas identidades adicionais em relação ao retrato anterior são `component/pagina` e `grammar/conditionalContent`, extraídas do código atual pelo gerador oficial. Nenhuma das 4.601 identidades anteriores foi removida. Os estados continuam não verificados para o candidato atual até que haja evidência por recurso e alvo.
