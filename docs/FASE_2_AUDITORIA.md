# Fase 2A — auditoria inicial

Estado: em andamento. Inspeção do checkout Windows em 12/12/2026, HEAD c1c5818 e 712 entradas locais reportadas por git status. O HEAD, sozinho, não identifica o código compilado. Nenhum arquivo existente alterado nesta inspeção.

## Evidência recuperada da Fase 1

- O log `artifacts/fase1-20261211-214244/consolidacao-final/native-validation-resume.log` registra 287 tarefas verificadas, 242 executadas, 40 cache, 1.357.213 ms. O mesmo checkpoint registra 0 executadas, 282 cache, 1.861 ms em `native-no-change.log`. São provas desse checkpoint, não do checkout atual.
- SHA-256 do candidato arquivado: `390A3244762A06ACEDDC7F9763AE7759EA27075D8D5695D6DE08AAFDF5995DB8`. OfficialContracts: 15 aprovados no log dessa pasta. A validação arquivada tem 14 entradas com retorno 0, mas o log separado do JLShell registra uma falha operacional do PowerShell; isso não comprova a validação do clique no JLShell nesse candidato.
- No checkout atual, `node vscode-extension/scripts/architecture-guard.js --runtime [checkout]/build/jls.exe` retornou 0. O executável declarou JLScript 4.2.0 e seu SHA-256 é `ABEF4C983F2EA910E349DA31CA2D09379475FD98D4DE95DDAE8C08526F0FA113`. O guard comprova os contratos que verifica, não a compilação integral nem equivalência funcional.
- `.github/workflows/release.yml` ainda chama CMake/Ninja. O dispatcher nativo `native_release.hpp` exige o passo de testes, porém permite hook configurável e não chama o Architecture Guard como verificação obrigatória separada. Bloqueio de aprovação, não autorização para executar o CI legado.

## Reuso e divergências

| Área | Arquivos observados | Conclusão inicial |
|---|---|---|
| Frontend | `src/frontend/{lexer,parser,ast}` | Frontend único a reutilizar; C++ e bytecode hoje instanciam Lexer/Parser em caminhos próprios. |
| Semântica | `src/runtime/interpreter/{expressions,functions,flow,control_flow,imports}.cpp` e `src/runtime/core/value.hpp` | Interpretador é referência comportamental; Value distingue nulo e retorno ausente e mistura referências emprestadas/retidas. Auditar ciclo e vida útil antes de alterar ownership. |
| C++ | `src/compiler/{compiler,cpp_generator}.cpp` | Gera a partir de AST e rejeita pipeline/extração. Não tratar texto gerado como prova de semântica equivalente. |
| Bytecode | `src/compiler/bytecode_compiler.cpp`, `src/application/cli/jls_cli_build.cpp` | Há exportação do payload JLSB e verificação de formato, tamanho e SHA-256; isso não é um verificador de instruções executáveis nem uma prova de VM. |
| WASM/Web | `src/application/cli/{wasm_generator,wasm_ui_generator,wasm_native_bridge}.hpp` | Inventário do Web Engine, UI e bridge identificado; execução em navegador real e separação das responsabilidades ainda em auditoria. |
| Ferramentas | `src/tooling/language/{inspector,inspector_ast,native_metadata}.cpp` e `src/application/cli/command_router.cpp` | Reusar AST, dados oficiais e roteador. Pré-verificação Python existente não comprova um fluxo nativo de todos os backends. |
| Diagnósticos | `src/diagnostics/{runtime_error.hpp,jerror.cpp}`, `src/application/cli/repl/diagnostic_renderer.cpp` | Há produtores ainda lançando texto; preservar códigos, locais e causas no caminho estruturado. |

Ainda faltam: fechar a auditoria de estruturas, comprovar análise antecipada nativa e gate no release, medir invalidação seletiva e validar aplicações reais. Nenhuma implementação da IR é declarada nesta auditoria.

## Gate local e baseline no navegador (12/12)

- Gate ligado em native_release.hpp, native_release_actions.py e release-existing08.py, separado dos hooks. O candidato ABEF4C98 passou; o candidato arquivado 390A3244 foi recusado por divergencias reais no catalogo e nas capacidades. O fluxo C++ atualizado ainda aguarda seu proprio build; a CI multipla continua pendente.
- Contra ABEF4C98: 3/3 em gramática e 9/9 na verificacao de compatibilidade assistida, sem evidenciar a implementacao nativa desta ultima.
- Chrome real, perfil isolado, executou example.wasm do Complements AI arquivado e o controle de configuracoes abriu e fechou o painel. A sondagem de /__jls/native recebeu 404; bridge e modelo de IA nao validados. Sem uso de credenciais. Log: artifacts/fase2a-gate-20261212-0355/wasm-browser-loopback.log.
- Novo Native Build --independent --strict --fast-cache --parallel 2 em execucao. SHA-256, guard e OfficialContracts sao evidencias a coletar no novo candidato. Nenhuma publicacao ou instalacao.

## Candidato isolado validado (12/12)

- SHA-256 DDA95E2E28FD7C2924BFB5568DABC9596FA90A82B6ED7920FE945F4300FFD206.
- Native Build independente estrito: 281/281 tarefas executadas, 1.269.807 ms, paralelismo 2. Sem mudancas: 0 executadas, 281/281 do cache, 624 ms, mesmo SHA-256.
- Architecture Guard contra esse executavel: passou. OfficialContracts: 15/15, 5,77 s.
- DIST WASM do Complements AI gerado com esse mesmo candidato, sem reaproveitar o arquivo WASM arquivado. O Chrome real inicializou o modulo, renderizou a aplicacao, abriu e fechou as configuracoes. Hospedagem e perfil isolados; sondagem da bridge respondeu 404 e o modelo nao foi testado.
- Evidencias: artifacts/fase2a-gate-20261212-0355/{native-build,native-warm,architecture,official-contracts,candidate-wasm-build,candidate-wasm-browser}.log.
- Nao aprova a fase inteira: testes de invalidação seletiva, CI de release, semântica/IR e os demais requisitos ainda nao foram validados nesta rodada.

## Gate local e invalidação seletiva

- O comando real jls -r release --use-built --docs foi exercitado no clone, com um marcador no lugar do empacotamento. Candidato novo: saída 0 e etapa docs acionada. Candidato anterior: saída 1 por RUNTIME_CATALOG_MISMATCH e etapa docs não acionada. Consultar native-release-{current,stale}-verified.log.
- Alterações inofensivas isoladas: cabeçalho, 17 tarefas/264 cache; fonte C++, 2/279; cabeçalho gerado pelo catálogo, 2/279. A restauração de cada arquivo repetiu as quantidades e os bytes dos arquivos voltaram aos originais. Consultar cache-probes/results.json.
- Após religar, SHA-256 do binário diferente. Comparação PE confirmou diferença apenas nos campos timestamp e checksum do cabeçalho; todos os outros bytes coincidem. Não confundir reaproveitamento sem mudanças com reprodutibilidade do link.
- CI multiplataforma não migrada. native_project_graph.cpp recusa a receita independente fora de Windows x64/UCRT64. Sem seeds verificadas para as demais plataformas nesses manifestos, não foi executado o fluxo legado nem removido alvo.
- Pré-verificação nativa inicial está em validação independente. Usa AST e Universal Registry V2 para pipeline e extração; não executa o programa e não cobre todo o conjunto de capacidades.

## Contratos de escopo e valores observados no código

`Scope::definir` troca a célula do nome no escopo de declaração; `atribuir` altera a célula encontrada na cadeia e falha para nome ausente. Capturas compartilham células, enquanto overlays de arquivo têm regras próprias de visibilidade de aliases. `visitarVariable` avalia o inicializador antes de definir o nome e aplica a verificação especial de `lista`. Valores têm tipos dinâmicos e distinguem nulo de ausência de retorno (`VOID`); listas e objetos podem ser emprestados ou retidos. Essas observações vêm de `src/runtime/core/{scope.cpp,value.hpp}` e `src/runtime/interpreter/expressions.cpp`, não constituem ainda testes de conformidade nem autorizam uma análise estática que rejeite programas válidos.
