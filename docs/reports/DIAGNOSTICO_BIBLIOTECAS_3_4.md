# Auditoria das bibliotecas oficiais — Partes 3 e 4

Data: 12/11/2026. Checkout verificado: `D:\JLScripter`. Runtime: JLScript 3.2.0.

As sete bibliotecas foram auditadas e corrigidas no código existente. O projeto compilou em Release no Windows com GCC/UCRT64, CMake e Ninja, com `JLS_WARNINGS_AS_ERRORS=ON`. O executável e a extensão principal foram atualizados localmente. Este relatório não declara validação em Linux nem publicação no Marketplace.

## Escopo e contagem

Foram inspecionados os 43 arquivos `.cpp`, `.hpp` e `.def` de `src/std/{fs,json,cli,math,time,system,process}`, `src/runtime/files` e `src/runtime/time`, além dos pontos de integração necessários no parser, interpretador, coleções, executor de processos e catálogo do editor.

A contagem abaixo considera **nomes públicos chamáveis com caminho completo**, incluindo os aliases PT/EN e os namespaces equivalentes. Propriedades e constantes não entram na contagem. Portanto, esses números não representam implementações duplicadas.

| Superfície | Nomes públicos analisados |
|---|---:|
| fs, incluindo pasta/folder | 157 |
| json | 25 |
| cli | 45 |
| math | 88 |
| tempo/time, contando o módulo compartilhado uma vez | 8 |
| system, incluindo file/arquivo e folder/pasta | 56 |
| process | 10 |
| CliApp, CliCommandDefinition, CliLoading e CliProgress | 37 |
| FileWatcher, ProcessHandle e TimerHandle | 16 |
| **Total** | **442** |

O código atual contém **46 operações canônicas de math**, 42 aliases adicionais e duas constantes. Foram verificadas as 46 operações, incluindo chamadas diretas e valores armazenados em variáveis. O inventário reproduzível está em `artifacts/libraries-3-4-followup/public-api-audit.json`.

## Problemas, correções e testes

| Biblioteca | Problema | Arquivo | Correção | Teste | Status |
|---|---|---|---|---|---|
| fs | Watcher cancelado mantinha handles de diretório/evento | `src/std/fs/fs_watcher.cpp` | Cancelar I/O, aguardar worker e liberar handles imediatamente; parada idempotente | 24 ciclos reais com contagem de handles do filho | Aprovado no Windows |
| fs | Exclusão recursiva implícita na superfície legada | `src/std/fs/fs_module.cpp`, `fs_operations.cpp` | Recursão exige opção explícita; proteção de raízes, diretórios críticos e links | Pastas temporárias reais nas quatro superfícies fs/system | Aprovado |
| fs | Regras paralelas para diretórios e movimentação | `src/std/fs/fs_operations.*` | Helpers únicos de criação, listagem, cópia, movimentação e diretório atual | Unicode, espaços, arquivo vazio, não sobrescrita e PNG físico | Aprovado |
| json | Controles sem escape eram aceitos; erro inválido caía em JL010 | `src/std/json/json_parser.*` | Rejeitar controles, conservar posição/linha/coluna e emitir erro tipado | Newline, tab, NUL, U+001F, escapes e surrogate pairs | Aprovado |
| json | Serialização aceitava texto/chaves UTF-8 inválidos | `src/runtime/collections/object_methods.cpp` | Validar no serializador compartilhado | Arquivo binário inválido; objetos/listas cíclicos construídos em C++ | Aprovado |
| cli | Retornos síncronos/assíncronos descartados; flags ignoravam padrão | `src/std/cli/cli_app.cpp` | Devolver código inteiro 0–255 do callback, após await quando necessário; respeitar padrão | Comandos reais `.jls` com argumentos, flags e callbacks | Aprovado |
| cli | Aliases conflitantes, configuração ambígua, perda de precisão e erros internos | `src/std/cli/cli_command.cpp`, `cli_module.hpp` | Rejeitar conflitos e inteiros inexatos; erros de entrada tipados JL013 | Alias repetido, help reservado, defaults duplicados, inteiro acima de 2^53−1 | Aprovado |
| cli | `-.5` interpretado como opção; progresso extremo transbordava | `src/std/cli/cli_app.cpp`, `cli_terminal.cpp` | Reconhecer número negativo completo; calcular fração antes da porcentagem | Número negativo, progresso 10^308 e tabela Unicode | Aprovado |
| math | Determinante recursivo; domínio inválido; resultados NaN/inf | `src/std/math/math_module.cpp` | Eliminação com pivoteamento O(n³), validação de domínio/resultado e overloads escalares | Matriz triangular 12×12, matriz singular, dimensões e domínios inválidos | Aprovado |
| math | Média/mediana/norma transbordavam; inversa rejeitava matriz pequena válida | `src/std/math/math_module.cpp` | Intermediários ampliados, norma escalada e pivoteamento sem limiar absoluto fixo | Valores 10^308, inversa com escala 10^-14 e produto vetorial paralelo extremo | Aprovado |
| tempo | Faltava apresentação completa sem perder os números | `src/runtime/time/civil_time.*`, `src/std/time/time_module.cpp` | `formatarHora/formatHour`, relógio local real, HH/mm/ss com dois dígitos | Relógio real, meia-noite, 09:05:03 e mudança de dia/ano | Aprovado |
| tempo | Callback já selecionada executava apesar de cancelamento; espera aninhada invalidava entregas | `src/runtime/time/time_runtime.*` | Snapshot de callbacks, conclusão separada do cancelamento, proteção contra reentrada e estado ativo | Cancelamento, nested wait, intervalo, erro em callback e parada cooperativa | Aprovado |
| system | Escrita inválida truncava o arquivo; implementação duplicava filesystem | `src/std/system/system_module.cpp` | Validar conteúdo antes da escrita; delegar a FileService/FsOperations | Arquivo KEEP permanece intacto; Unicode e arquivo inexistente | Aprovado |
| system | Alias PT bloqueado pelo parser; arquitetura confundia processo/máquina | `src/frontend/parser/calls.cpp`, `src/std/system/system_module.cpp` | Namespace oficial neutro; APIs do SO para arquitetura da máquina e usuário | PT/EN, OS e arquitetura reais; fallback explícito para SO desconhecido | Aprovado no Windows |
| process | Execução limitada a string de shell, sem timeout/cancelamento e com captura duplicada | `src/std/process/process_module.cpp`, `src/platform/external_process.*` | Execução direta com argv; shell explícito; executor compartilhado; timeout e cancelamento; limite de saída | Filho Python real, saída/erro separados, exit 7, timeout 124 e cancelamento 130 | Aprovado no Windows |
| process | Argumento vazio perdido; PID convertido antes de validar limites; wait ilimitado | `src/std/process/process_handle.*`, `process_module.cpp` | Quoting compartilhado, PID finito/inteiro no intervalo nativo e espera com timeout opcional | Argumentos vazios/Unicode/metacaracteres, PID extremo, wait/terminate repetido | Aprovado no Windows |

## Duplicações e reutilização

Foram removidos **9 grupos de corpos internos redundantes**: seis pares de implementações PT/EN de system (`os`, arquitetura, usuário, existência, leitura e diretório atual), dois pares de registro/execução dos timers e a captura de processos via shell que repetia o executor da plataforma. Os aliases públicos correspondentes foram preservados.

Além disso, **11 operações equivalentes de filesystem em system** passaram a reutilizar os serviços existentes: existência, leitura, escrita/criação, exclusão, tamanho, extensão, criação de pasta, exclusão de pasta, listagem, consulta e mudança do diretório atual. Essa contagem é de operações; não deve ser somada à contagem de corpos acima como se fossem clones independentes.

Após a correção há, entre os pontos explicitamente compartilhados, **23 funções/caminhos internos**:

- FileService: `path`, `info`, `readRaw`, `write`, `remove` — cinco.
- FsOperations usados em múltiplas superfícies: `createDirectory`, `listNames`, `movePath`, `removeDirectory`, `currentDirectory`, `changeDirectory` — seis.
- JSON: parser, serializador e três operações de caminhos delegadas a Collections — cinco. O parser de caminhos existente foi reutilizado, sem criar um segundo parser.
- Tempo: `civilDate`, `formatHour`, helper de agora/now, helper de criação dos timers e agendamento — cinco.
- Plataforma: captura em `ExternalProcess::capturar` (usada pelos adaptadores executar/executarShell) e quoting em `commandLineWindows` — dois.

Os registros de aliases apontam para a operação canônica. A composição do filesystem continua preservando as operações modernas quando acrescenta os métodos do Core; não foi removida essa proteção para forçar o build.

## Arquitetura e dependências

- Operações físicas de arquivos permanecem em `runtime/files`. A composição das operações de diretórios está em `std/fs/fs_operations`; system apenas adapta os retornos históricos.
- O parser só deixou de aplicar uma restrição de idioma incompatível com os aliases já registrados de system. Nenhuma gramática JSON ou de arquivos foi duplicada no frontend.
- JSON continua usando o serializador e os caminhos compartilhados de Collections. A alteração nessa pasta é necessária para validar também os métodos JSON dos objetos nativos.
- O relógio civil e o scheduler permanecem em `runtime/time`. TimerHandle implementa seus próprios métodos; foi removido o despacho especial antigo do interpretador.
- `std/process` adapta valores JLScript. O executor em `platform` recebe um predicado de cancelamento e não depende do interpretador nem de TimeRuntime.
- O catálogo da extensão e o cabeçalho de autocomplete do runtime foram regenerados da fonte atual. Não foram adicionadas dependências externas nem outra biblioteca de filesystem/processos.

## Compatibilidade e uso

```jls
va data = tempo.agora()
mostrar(data.hora)                              // número
mostrar(tempo.agora(hr))                        // número
mostrar(tempo.formatarHora())                   // exemplo: 09h05min03s
mostrar(time.formatHour("HH:mm:ss"))             // exemplo: 09:05:03
mostrar(tempo.formatarHora("HH'h'mm'min'ss's'")) // exemplo: 09h05min03s
```

`tempo/time` continuam globais, sem necessidade de import. `agora/now` preservam seus campos PT/EN e os seletores numéricos. Não foi habilitado um import que o registro oficial atual não oferece.

Mudanças deliberadas e migração:

1. Exclusão de pasta não vazia exige `{recursivo: true}` ou `{recursive: true}`, inclusive nos nomes legados. Os próprios testes foram migrados. Exclusão implícita de árvores deixou de ser permitida.
2. `#file` continua alias temporário de `#fs`, com `DeprecatedModuleWarning`. Não existe uma segunda implementação completa.
3. `fs.readBytes/lerBytes` retorna BYTES, aceito por `writeBytes/escreverBytes`. O Core `file/arquivo` conserva lista numérica por compatibilidade. Não há conversão implícita entre esses contratos.
4. `fs.read/ler` conserva String com os bytes; `readText` decodifica texto. `system.file.read` conserva leitura crua e passa a respeitar os limites de leitura do serviço. `system.file.write` continua retornando null; `fs.write` continua retornando Boolean. `system.folder.create` continua informando se criou uma pasta nova.
5. Entrada inválida da CLI/JSON e resultados matemáticos não finitos agora produzem diagnósticos específicos, em vez de sucesso silencioso ou JL010. Programas que dependiam de NaN/inf ou de arredondamento silencioso de inteiros de CLI devem tratar o erro.
6. O callback da CLI agora devolve seu código 0–255 por `app.run/start/executar/iniciar`; isso não encerra automaticamente o interpretador. Callbacks sem retorno numérico continuam produzindo 0.
7. `process.executar(programa, argumentos[, {timeout: ...}])` evita interpretação de shell. `process.shell(texto[, opções])` é explícito. A forma antiga com uma string permanece com aviso. Saída mantém `saida/output`, `erro/error`, `codigo/code`; acrescenta estados bilíngues de timeout, cancelamento e truncamento. Limite de captura: 1 MiB por canal.
8. `handle.wait/esperar(timeout)` informa expiração sem matar o filho; `terminate/encerrar` é idempotente. O handle continua responsável pelo processo que criou. Sem timeout, a execução direta continua sem prazo automático.

## Verificação executada

Os logs estão em `artifacts/libraries-3-4-2026-11-12/`.

- Build completo e link: aprovados. Nenhuma funcionalidade foi comentada ou removida para compilar.
- Execução completa do CTest: **147/148** inicialmente. O caso restante confirmou o PID acima do limite. Após a correção, a repetição passou. Resultado consolidado: **148 suítes verificadas, nenhuma falha pendente**. Os logs da passagem completa e das repetições são mantidos separadamente.
- Após a correção de PIDs, foram repetidos os testes de processo, CLI, contratos oficiais, matemática/retornos e as duas suítes novas. A última alteração no fallback de SO também foi recompilada e validada com os três testes de system. A extensão do teste C++ para contagem de handles revelou inicialização única da plataforma; a medição passou a ocorrer depois de aquecimento e confirmou contagem estável em execuções repetidas, timeout e cancelamento.
- Integração atual: **31 testes Python aprovados** (27 da primeira rodada e quatro adicionais), com subcasos adicionais de argumentos inválidos e aliases. Não são apenas testes de registro ou parse.
- Nova unidade C++: hora determinística, ciclos JSON, timers e processos reais aprovados. Na execução final, handles de processo: **118 → 118** depois do aquecimento.
- Watcher: teste real de 24 ciclos sem crescimento persistente dos handles, após uma reprodução inicial que aumentava 48 handles.
- Imagem física: cópia binária do PNG `tests/assets/jlscript-vscode-real.png`, comparada por SHA-256.
- Extensão: `npm run compile`, `npm test` e empacotamento aprovados. O teste de catálogo de tempo foi atualizado para incluir as duas novas formas de apresentação.
- Executável instalado: `jls --version` devolveu **JLScript 3.2.0**. O programa real de entrega produziu subtração **8**, hora formatada, campo horário numérico, roundtrip Unicode em arquivo/JSON e execução filha do CLI com código **0**.

Comandos principais:

```powershell
$env:PATH = 'C:\msys64\ucrt64\bin;' + $env:PATH
cmake -S . -B build -DCMAKE_EXPORT_COMPILE_COMMANDS=ON -DJLS_WARNINGS_AS_ERRORS=ON
cmake --build build --parallel 4
ctest --test-dir build --output-on-failure
ctest --test-dir build --rerun-failed --output-on-failure
ctest --test-dir build --output-on-failure -R '^runtime_libraries_3_4(_unit)?$'
npm --prefix vscode-extension run compile
npm --prefix vscode-extension test
npm --prefix vscode-extension run package
```

A primeira reprodução utilizava alguns fixtures que pressupunham expoentes em literais JLScript e escapes Unicode de fonte não suportados. Eles foram corrigidos para usar conversão pública de strings e arquivos contendo os bytes reais. As falhas desses fixtures não foram contabilizadas como bugs do runtime. A linguagem não ganhou uma sintaxe numérica nova nesta auditoria.

## Limites e pendências de ambiente

- Windows foi compilado e executado. Não havia ambiente Linux executável disponível; os caminhos POSIX foram revisados, mas não são declarados aprovados em execução. É necessário validar em CI/Linux antes de anunciar equivalência operacional.
- Watchers/streams que já eram específicos do Windows continuam com essa limitação explícita.
- A fixture de criação de symlink depende de privilégio do Windows e foi omitida pelo teste existente quando o SO a recusou. Proteções lexicais/canônicas e arquivos somente leitura foram executadas. Não foi desativada proteção do sistema para fabricar aprovação.
- A execução de processos usa Job Object no Windows quando permitido pelo SO. Não foi desativado antivírus, isolamento ou política de permissões.
- Números continuam double. Há validação e melhorias de estabilidade, não aritmética de precisão arbitrária nem garantia de tempo real para timers. Operações síncronas longas ainda atrasam callbacks do scheduler.
- Nenhuma falha conhecida dos testes executados permanece aberta. As limitações acima não foram marcadas como recursos multiplataforma concluídos.

## Entrega local

- Build: `D:\JLScripter\build\jls.exe`.
- Cópia do projeto: `D:\JLScripter\bin\jls.exe`.
- CLI instalado: `C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe`.
- Extensão: VSIX 3.2.0 instalado com sucesso pelo CLI do VS Code. Uma janela já aberta pode precisar de “Developer: Reload Window”.
- Os três executáveis têm o mesmo SHA-256: `74ac583cb72feffe2193b42646632f0d967359143750e2ecdba8c7cd1187d769`.
- Os cabeçalhos de autocomplete do build e da cópia de fonte têm o mesmo hash. O catálogo instalado da extensão também foi comparado ao checkout.
- Evidência atual de versão, hashes e execução: `artifacts/libraries-3-4-followup/delivery.json`.

## Arquivos modificados

Lista detalhada a seguir, incluindo as integrações necessárias, testes e catálogos gerados.

- `src/frontend/parser/calls.cpp`
- `src/platform/external_process.cpp`
- `src/platform/external_process.hpp`
- `src/runtime/collections/object_methods.cpp`
- `src/runtime/interpreter/native_methods.cpp`
- `src/runtime/time/civil_time.cpp`
- `src/runtime/time/civil_time.hpp`
- `src/runtime/time/time_runtime.cpp`
- `src/runtime/time/time_runtime.hpp`
- `src/std/cli/cli_app.cpp`
- `src/std/cli/cli_command.cpp`
- `src/std/cli/cli_module.hpp`
- `src/std/cli/cli_terminal.cpp`
- `src/std/fs/fs_module.cpp`
- `src/std/fs/fs_operations.cpp`
- `src/std/fs/fs_operations.hpp`
- `src/std/fs/fs_watcher.cpp`
- `src/std/json/json_module.cpp`
- `src/std/json/json_parser.cpp`
- `src/std/json/json_parser.hpp`
- `src/std/math/math_module.cpp`
- `src/std/process/process_handle.cpp`
- `src/std/process/process_handle.hpp`
- `src/std/process/process_module.cpp`
- `src/std/system/system_module.cpp`
- `src/std/time/time_module.cpp`
- `src/tooling/language/generated/native_completion.hpp`
- `CMakeLists.txt`
- `tests/unit/libraries_3_4_test.cpp`
- `tests/integration/runtime/test_libraries_3_4.py`
- `tests/integration/runtime/test_files.py`
- `tests/integration/runtime/test_src_regressions.py`
- `tests/modules/common/library_aliases_en.jls`
- `tests/editor/time-language.test.js`
- `docs/LIBRARIES_CORE.md`
- `vscode-extension/scripts/generate-library-metadata.js`
- `vscode-extension/generated/library-metadata.json`
- `vscode-extension/syntaxes/jls.tmLanguage.json`
- `DIAGNOSTICO_BIBLIOTECAS_3_4.md`

## Revalidação do mesmo prompt — 12/11/2026

O novo anexo tem o mesmo SHA-256 do anterior: `C06F43BEE65B884BBBEB23CFA944D276D272AD62A6B2E4FBE0D47B364EF24606`. As implementações existentes foram preservadas; esta rodada verificou lacunas dos testes anteriores.

Foram confirmados e corrigidos mais dois problemas:

| Biblioteca | Problema | Arquivo | Correção | Teste | Status |
|---|---|---|---|---|---|
| process | Shell escapava aspas de caminhos como argv de C, tornando scripts com espaços inexequíveis | `src/platform/external_process.*`, `src/std/process/process_module.cpp` | Adaptador explícito de shell que conserva as aspas internas e compartilha captura, timeout e cancelamento com a execução direta | Script `.cmd` real, caminho com espaços, argumento com espaços, exit 7; aliases shell/comandoShell/run | Aprovado no Windows |
| process | Arquivo existente mas não executável causava JL010 em start/iniciar | `src/std/process/process_module.cpp` | ProcessLaunchError/JL013 com código de erro do Windows | Arquivo `.exe` inválido real em pasta temporária, nos dois aliases | Aprovado no Windows |

O shell explícito passa a localizar o interpretador no diretório do Windows. Um teste coloca um arquivo `cmd.exe` inválido no diretório atual e confirma que ele não substitui o interpretador do sistema. A forma direta `process.run(programa, argumentos)` não mudou sua interpretação dos argumentos.

A captura continua em uma implementação canônica, agora denominada `ExternalProcess::capturar`. `executar` e `executarShell` adaptam os protocolos de chamada a esse mesmo fluxo. Não foi acrescentado outro comando público da JLScript; o inventário permanece em 442 nomes chamáveis. Os 23 pontos compartilhados contabilizados anteriormente continuam incluindo a captura canônica e o quoting direto.

Também foi verificado que o valor padrão inteiro `9007199254740991` na CLI mantém seu valor exato. Como esse comportamento já estava correto, não recebeu alteração de implementação.

As regras de aspas foram conferidas nas fontes primárias: [cmd /S e /C](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/cmd) e [interpretação de argumentos pelo runtime C](https://learn.microsoft.com/en-us/cpp/c-language/parsing-c-command-line-arguments?view=msvc-170). A captura de dados preserva os bytes produzidos pelo programa; a codificação da saída de programas externos continua dependendo desses programas.

Verificação desta rodada:

- Build completo e link: aprovados.
- Integração das sete bibliotecas: **31 testes aprovados**, incluindo quatro casos novos.
- Unidade C++ de hora, JSON, timers e processos: aprovada.
- Suíte completa CTest: 147/148 na passagem completa; a única falha foi um timeout intermitente no teste de Copilot em ConPTY. A mesma suíte passou em reexecução isolada, sem mudança de código nem aumento de timeout: resultado consolidado de 148 suítes aprovadas. A causa exata do atraso não foi comprovada; permanece registrada a fragilidade da espera de 8 segundos desse teste, fora das sete bibliotecas.
- Extensão: compile, testes e empacotamento aprovados; VSIX instalado localmente.
- Executável instalado: JLScript 3.2.0, hashes iguais ao build, smoke real com subtração 8, hora formatada, Unicode, script com espaços/exit 7 e ProcessLaunchError/JL013.
- Evidências: `artifacts/libraries-3-4-followup/`, incluindo `ctest-full.log`, `ctest-rerun.log`, `editor-tests.log` e `delivery.json`.

As limitações de Linux e de criação de symlinks descritas acima continuam explícitas. Não foi instalado outro toolchain nem desativada proteção do Windows.
