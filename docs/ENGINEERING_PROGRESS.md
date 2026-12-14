# Engenharia JLScript — tarefa mestre

Fonte da verdade: `D:/JLScripter/src`. Atualizado em 03/10/2026.

Este relatório preserva a baseline histórica. A versão atual do produto é
**3.2.0**, build **146**; os resultados da atualização em 08/10/2026 estão em
[RELEASE_3_2_0.md](RELEASE_3_2_0.md). Recursos ainda parciais não mudam de status
apenas por causa da versão.

## Baseline — fase 0: READY

- Git possui muitas alteracoes anteriores, incluindo fontes importadas e arquivos staged; foram preservadas. Nenhum reset/checkout/commit executado.
- CMake/Ninja Release, compilador existente `C:/msys64/ucrt64/bin/c++.exe`, C++17.
- `cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release` e `cmake --build build --clean-first -j 4`: compilacao e link completos, exit 0.
- `build/jls.exe --version`: `JLScript 2.3.0`.
- Programa novo `tests_oficioal/e2e/core/engineering_baseline.jls`: `JLScript BASELINE_OK`, `42`, exit 0.
- CTest antes das mudancas: **87/87 PASS**, 56,36 segundos.
- Nenhum erro de build ou regressao inicial encontrado nesta baseline.

## Arquitetura e problemas confirmados

- CLI -> ExecutionEngine -> Lexer -> Parser (AST owned por unique_ptr) -> Interpreter -> Scope/Value -> Module/NativeObject -> backend real.
- Chamadas nativas convergem para `Module::executarNativo`; ja existe `definirAliasNativo`, incluindo funcoes nomeadas. Reutilizar essa entrada.
- `ModuleUtils` compartilha alguns checks, mas bibliotecas ainda repetem quantidade/tipos e `JLError` classifica strings. Erros perdem sua identidade em wrappers de funcao/import.
- `Value` tem ponteiros crus para Object/List/Module; factories `new` e `fromObject/fromLista/fromModule` nao declaram owner. Function e closures usam shared_ptr: uma troca cega pode criar ciclos. Fase 4 permanece aberta.
- `ModuleResolver` enumera modulos e Interpreter repete factories em uma cadeia de if/else. Fase 5 requer registro unificado preservando factories com contexto/callback.
- HttpServer serializa handlers apenas por servidor. Dois servidores podem compartilhar um Interpreter. RuntimeDispatcher/TaskQueue existem, mas ainda nao governam todos os callbacks. Isolates de thread criam outro Interpreter, sem capturar Scope; AST ainda pertence ao Interpreter original.
- `ThreadTask.wait(timeout)` retorna false no timeout, ambiguo com retorno false real.
- `#net.on` e one-shot; mutex de socket permanece adquirido durante recv/accept/send. `#watch` produz snapshot HTTP, nao watcher persistente.
- `#log` le/escreve nivel/formato/arquivo fora do mutex em parte das operacoes.
- `Value::toJson` nao escapa todos os controles, nao rejeita NaN/Infinity e nao detecta ciclos.
- PackageManager mantem lista em memoria; `.jlb` atual possui emissao/verificacao, sem VM oficial de execucao. VM do LanguageKit e outra funcionalidade.
- `#style` Win32 e parcialmente visual; presets Android nao sao backend Android. Credenciais/hardware externos precisam ser validados quando disponiveis.

## Fase 1: READY (contrato central e primeira fatia de bibliotecas)

Arquivos: `src/runtime/core/function_spec.hpp/.cpp`, `src/runtime/core/module.hpp/.cpp`, `src/std/common/module_utils.hpp`, bibliotecas migradas e testes unit/integration/e2e.

Solucao: contratos declarativos com aliases, tipos, posicao, obrigatoriedade, defaults, limites, enums, documentacao e retorno. Aliases compartilham a mesma entrada/callback. Registros antigos continuam disponiveis para migracao vertical.

Testes: `runtime_function_spec_unit` e `runtime_function_spec_integration` PASS. E2E positivo usa `.jls` e arquivo real; quatro negativos conferem exit code e campos estruturados. Regressao: aliases EN, modulos oficiais e API profissional PASS (5/5 testes, 12,61 s). Documentacao: `RUNTIME_CONTRACTS.md`. Migracao declarativa inicial: JSON parse/stringify, file.read/ler e api.server/servidor; outras assinaturas ainda migram verticalmente.

## Fase 2: IMPLEMENTING

Fatia validada READY: `JLRuntimeError` estruturado, diagnostico de CLI e identidade preservada nos wrappers de import/funcao; `try/catch/finally` e `tente/capture/finalmente` executam no Interpreter. Erro capturado e Object real bilingue. Testes unitarios do parser e E2E conferiram erro, finally, return, break, continue, propagacao e mistura de idioma (5/5 do grupo PASS, 4,28 s). Extensao: keywords e classificacao de simbolos PASS. Documentacao: `EXCEPTIONS.md`. Encontrado e corrigido linker do alvo unitario do parser: dependencia existente `Duration::unidadeValida` exigiu `src/runtime/time/duration.cpp`. Migracao de todos os throws antigos permanece PARTIAL; a classificacao textual e compatibilidade para legados.

## Demais fases

## Fase 3: READY (fatia binaria real)

Arquivos: `src/runtime/core/byte_buffer.hpp/.cpp`, Value/Interpreter/FunctionSpec, `src/std/common/module_utils.hpp`, file/crypto/database/net/image/audio/compress, API RequestObject/ResponseObject/UploadedFile e cliente. Buffer imutavel com ownership compartilhado sem ciclos; aliases PT/EN reutilizam o mesmo callback; APIs legadas de texto mantidas. Documentacao `BYTES.md` descreve limites e mudanca BLOB -> BYTES.

Problemas encontrados/corrigidos: operador `==/!=` tinha switch separado do Value, causando falha do primeiro E2E apesar do unitario passar; corrigidos ambos. SQLite TEXT truncava NUL; BLOB retornava STRING e BLOB vazio podia virar NULL; agora preservados. Encode Base64 reservava somente tamanho sem espaco explicito para terminador EVP; buffer/limite int corrigidos e decode canonico validado. WAV PCM impar precisava padding RIFF; leitura binaria agora tambem confere limites de chunks. stb decode agora usa RAII para liberar memoria mesmo se copia de pixels falhar.

Testes: `runtime_bytes_unit`, `runtime_bytes_integration`, `runtime_bytes_network`: **3/3 PASS**, 2,77 s. CLI real copiou PNG, persistiu/reabriu SQLite BLOB, decodificou/redimensionou PNG, abriu/serializou WAV, compactou/descompactou gzip. Integracao externa conferiu SHA256, System.Drawing, header WAV e GZipStream .NET. Nove negativos e ownership BYTES validados. Rede: PNG HTTP, POST NUL/FF, upload, TCP/UDP reais, shutdown e porta liberada. Novos contratos/métodos nao concluem eventos persistentes ou thread safety das bibliotecas.

## Fases seguintes

## Fase 4: IMPLEMENTING (ownership geral PARTIAL)

Auditoria detalhada em `OWNERSHIP_AUDIT.md`: Object/List/Module crus sem owner geral; caso emprestado de Object na pilha em StyleObject impede adocao cega. Ciclo Function -> Scope capturado -> binding -> Function confirmado. Correcao localizada em Scope e destructor do Interpreter: registro weak de capturas, shutdown ordenado de callbacks/timers e rompimento dos ciclos no fim do runtime. Nao existe coleta continua nem RuntimeHeap completo; nao anunciar memoria geral READY.

Testes novos: `runtime_scope_lifetime_unit` (weak_ptr, destruicao, 10000 ciclos e recursos) e `runtime_scope_lifetime_integration` (.jls com closures mutaveis/ciclicas e SQLite). Ambos PASS; worker escreveu arquivo real durante shutdown. Regressao desta fatia: 96/96 PASS, 76,37 s. Ownership geral permanece PARTIAL.

Regressao encontrou edicao externa em `tests_oficioal/modules/audio/audio.test.jls`: agora tenta abrir MP3 e nao contem as operacoes PCM usadas por dois testes. Arquivo do usuario preservado. CMake agora usa fixtures dedicadas `tests_oficioal/e2e/audio/pcm_operations.jls` (todas as operacoes, incluindo playback real) e `tests_oficioal/e2e/compiler/audio_operations.jls` (mesmas assertions de corte/named arguments/bytecode). WAV estavel real em tests/assets, sem diminuir asserts nem implementar decoder MP3 falso. Outro negativo revelou erro no novo fixture do worker: a API existente e `esperar`, nao `time.wait`; corrigido o teste, nao criada API arbitraria.

Regressao antes desta fatia: CTest de 94 casos terminou sem falhas no LastTest.log; `npm test` passou (10 grupos). O teste JLS AI da extensao resolveu o executavel instalado em AppData, nao o novo build; por isso valida o caminho instalado, nao afirma instalacao da versao atual. Clean build do grupo 0-3 iniciada antes da fatia 4; sera seguida de build incremental e regressao do novo estado.

| Fases | Status | Pendencia |
| --- | --- | --- |
| 3 | READY | Fatia binaria real documentada acima; expansoes por biblioteca nas fases correspondentes |
| 4 | IMPLEMENTING | Auditoria feita; correcao de ciclos de closures no shutdown em validacao; ownership geral/coleta continuam PARTIAL |
| 5 | READY | Registro central, cache/aliases, ownership raiz, unitario e programa real; 98/98 regressao PASS |
| 6 | PLANNED | Dispatch efetivo de callbacks |
| 7–10 | PARTIAL | Threads/net/watch/log existentes, com limitacoes confirmadas acima |
| 11–18 | PARTIAL | JSON/file/database/API/process/time/style/UI existentes; evolucao e negativos pendentes |
| 19–28 | PARTIAL | Backends atuais preservados; expansoes solicitadas ainda pendentes |
| 29–32 | PLANNED | Pacotes persistentes, VM oficial, matriz de compilacao, INT64 |
| 33 | IMPLEMENTING | Este relatorio registra evidencias; revisar matriz global ao validar cada fatia |

READY exige unitario, integracao, `.jls` real, efeito, negativo e documentacao. PARTIAL descreve apenas o que existe; nao promete a tarefa mestre concluida.

## Fase 5: READY (registro central de modulos oficiais)

Registro central em `src/runtime/modules/module_registry.hpp/.cpp` e `official_modules.hpp/.cpp`;
ModuleResolver e Interpreter reutilizam as mesmas factories. CMake incluiu os novos
cpp e compilou/linkou sem erro com a toolchain existente. CLI `JLScript 2.3.0`;
programa real verificou aliases e gravou/leu `tests/build/module-registry/real.txt`.
Documentacao em `MODULE_REGISTRY.md`. Nao amplia imports de time/tempo nem assume
ownership dos ponteiros emprestados. Unitario e programa real PASS; CTest completo
98/98 PASS, 129,76 s. Primeiro fixture usou `as`, que nao e sintaxe vigente de
alias; corrigido para `como`, preservando o parser atual. Arquivos de factories
foram retirados dos includes do Interpreter; permanecem no registro oficial.
Thread safety geral, coleta continua e demais fases continuam pendentes.
