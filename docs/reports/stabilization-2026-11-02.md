# Saneamento e correção — JLScript 3.2.0

Entrega local em **02/11/2026**, checkout `D:\JLScripter`. Executável, catálogos
locais e VSIX atualizados; nenhuma publicação, credencial ou serviço externo usado.

| Verificação | Resultado |
| --- | --- |
| Build + link, GCC/UCRT64, C++17, Release, warnings como erros | PASS |
| Execução real | `JLScript 3.2.0` |
| Contratos direcionados | **14/14 PASS** |
| Regressão CTest | **136/136 PASS**, 264.58 s |
| WhatsApp (link, transporte loopback, abridor injetado) | **3/3 PASS** |
| Math | **4/4 testes PASS**, 46 métodos canônicos |
| Time | **1/1 PASS**, além da regressão existente de timers/datas |
| Chat/If/retornos gerais | **7/7 PASS**, além de ConPTY e VS Code |
| Headers autossuficientes | **182/182 PASS** |
| Unidades src registradas no CMake | **186/186** |
| Extensão Node | **21/21 suítes PASS** |
| VS Code Extension Host instalado | **6/6 cenários reais PASS** |
| Analisador da JLS AI | **6/6 PASS** |
| Catálogo da JLS AI contra lexer/registro/diagnósticos | **Zero inconsistências** |
| Exemplos e snippets da extensão | **15 exemplos e 57 templates PASS** |

Os números contam suítes/casos nos respectivos níveis; não devem ser somados como
se cada CTest fosse um único assert. Há subcasos e execuções `.jls` dentro deles.

## 1. Estado inicial

O projeto já compilava. O problema principal era semântico: `chat()` criava um
objeto pendente, misturando entrada e exibição. Existiam módulos públicos de
imagem/áudio, dependências, referências editoriais e testes exclusivos que a nova
ordem determinou retirar. Exemplos estavam espalhados na raiz; vários runners
tinham referências antigas, inclusive o pacote portátil.

## 2. Causas encontradas

- `ChatPrompt`/`resolverEntrada` adiavam a leitura para usos posteriores e para
  `mostrar`, deixando de armazenar uma String imediatamente.
- `#math` não tinha subtração escalar em `subtrair`, tinha casts sem validação
  integral/limite e diagnóstico genérico em argumentos inválidos.
- O getter de tempo só aceitava a forma sem argumento; não existia seletor `hr`.
- WhatsApp possuía `open/abrir`, mas faltava o nome `chat` pedido e uma fronteira
  de teste que permitisse verificar abertura sem iniciar o navegador.
- Metadados ainda anunciavam superfícies retiradas e perdiam retornos union de
  FunctionSpec. O portátil usava nomes antigos de exemplos.

## 3. Código removido

Retirados os bindings/implementações exclusivos de áudio e imagem, `ExternalFile`
sem outro consumidor, encoder `stb_image_write`, enumerações/diagnósticos exclusivos,
link `winmm`, `ChatPrompt`, `resolverEntrada` e caminhos de leitura adiada.
Os ordinais dos erros sobreviventes foram preservados com valor explícito no enum.
Não se comentou código nem se desativou recurso sobrevivente para passar no build.

## 4. Arquivos removidos

**37 arquivos**, com classificação e SHA-256 em
`artifacts/stabilization/removed-files.json`. Cópias locais em `removed/` permitem
auditar/reverter a remoção. Os movimentos de exemplos não entram nesta contagem.

- `src/std/audio/audio_module.cpp`
- `src/std/audio/audio_module.hpp`
- `src/std/audio/equalizer.cpp`
- `src/std/audio/equalizer.hpp`
- `src/std/audio/wav_audio.cpp`
- `src/std/audio/wav_audio.hpp`
- `src/std/audio/backend/audio_backend.hpp`
- `src/std/audio/backend/windows_audio_backend.cpp`
- `src/std/image/image_module.cpp`
- `src/std/image/image_module.hpp`
- `src/std/image/image_object.cpp`
- `src/std/image/image_object.hpp`
- `tests/modules/audio/audio_composition_real.jls`
- `tests/modules/audio/audio_named_args_regression.jls`
- `tests/modules/audio/audio.test.jls`
- `tests/modules/audio/run_audio_composition.ps1`
- `tests/modules/image/image_crop_overflow_regression.jls`
- `tests/modules/image/image.test.jls`
- `tests/e2e/audio/controls.jls`
- `tests/e2e/audio/invalid.jls`
- `tests/e2e/audio/missing.jls`
- `tests/e2e/audio/pcm_operations.jls`
- `tests/e2e/audio/play.jls`
- `tests/e2e/audio/run.ps1`
- `tests/e2e/audio/unsupported.jls`
- `src/platform/external_file.cpp`
- `src/platform/external_file.hpp`
- `tests/helpers/run_image_module.ps1`
- `tests/helpers/run_audio_module.ps1`
- `tests/e2e/compiler/audio_operations.jls`
- `tests/e2e/runtime/bytes_image_error.jls`
- `tests/e2e/runtime/bytes_audio_error.jls`
- `examples/media_edit_preview.jls`
- `docs/AUDIO_COMPOSITION.md`
- `tests/modules.zip`
- `third_party/stb/stb_image_write.h`
- `tests/assets/audio-pcm-real.wav`

## 5. Arquivos criados

- `src/runtime/time/time_selector.hpp`: enum e símbolo nativo de seleção.
- `src/std/ui/ui_bitmap.hpp/.cpp`: decoder interno compartilhado pela UI,
  sem registro de biblioteca pública e sem API de edição/exportação.
- `tests/unit/whatsapp_chat_test.cpp`, `ui_bitmap_test.cpp`;
  `tests/helpers/run_ui_bitmap.ps1`, `runtime_observer.py`.
- `tests/integration/runtime/test_stabilization.py`, `test_examples.py`;
  `tests/e2e/compiler/module_calls.jls`.
- `tests/README.md`, `examples/README.md`; exemplos `basics/password.jls`,
  `basics/local_time.jls`, `libraries/math_returns.jls`.
- Este relatório. Scripts auxiliares e logs ficam em `artifacts/stabilization/`,
  área ignorada de evidências; não são um segundo runtime ou sistema de build.

## 6. Arquivos modificados e componentes afetados

Runtime: `runtime/core/builtin.cpp/.hpp`, `runtime/interpreter/functions.cpp`,
`expressions.cpp`, `interpreter.cpp`, `std/console/console.cpp`,
`std/math/math_module.cpp`, `std/time/time_module.cpp`,
`std/whatsapp/whatsapp_link.cpp/.hpp`, `std/ui/ui_renderer.cpp`,
`runtime/modules/official_modules.cpp`, `diagnostics/jerror.cpp/.hpp`.

Integração: `CMakeLists.txt`, `scripts/Build-Portable.ps1`,
`installer/scripts/install-termux.sh`, `third_party/stb/README.md`;
testes mistos de bytes, retorno PT/EN, stdin, aliases, REPL e parser;
metadados, snippets e testes da extensão; catálogos/fixtures de `JLS_AI`; testes reais do Extension Host;
README e documentação ativa de módulos, UI, bytes, WhatsApp e layout.
O inventário de arquivos modificados ao fim deste relatório e os logs `migrated-tests.json` e `example-reference-updates.json` detalham migrações.

Dependências: UI continua dependendo apenas de stb_image; WhatsApp usa o abridor
seguro `ExternalUrl` já existente, agora injetável em teste; chat/ler compartilham
`Console::entrada`. Parser, AST, ValueType e arquitetura do compilador não foram
substituídos. Alterações anteriores do checkout foram preservadas.

## 7. Organização de tests

Mantida a divisão existente `unit`, `integration`, `modules`, `e2e`, `helpers`,
`fixtures`, `assets`, `cli`, `security`, `manual`. Não foi criada uma árvore
paralela. `tests/build`, caches, binários e `artifacts` são saídas ignoradas.
O ZIP obsoleto foi retirado. Caches residuais dos módulos retirados foram
preservados em `artifacts/stabilization/retired-generated/`.

Cinco CTests exclusivos retirados: imagem PNG/JPEG/BMP, overflow de crop,
WAV PCM, playback e composição áudio/arquivo. Seus recursos foram retirados por
ordem explícita, não por falha de teste. Testes mistos sobrevivem para BYTES,
SQLite/BLOB, compilação, assinaturas, alias, mídia WhatsApp e UI.

## 8. Organização de examples

**17 movimentos** por domínio, com caminhos de consumidores atualizados.
`basics/`, `collections/`, `strings/`, `files/`, `libraries/`, `languages/`, `ui/`.
O runner percorre os 26 exemplos oficiais e usa `jls lint` real. Não executa
automaticamente exemplos de rede/hardware/janelas. O portátil mantém a estrutura.

| Origem | Destino |
| --- | --- |
| `examples/ola_mundo.jls` | `examples/basics/ola_mundo.jls` |
| `examples/variaveis.jls` | `examples/basics/variaveis.jls` |
| `examples/condicoes.jls` | `examples/basics/condicoes.jls` |
| `examples/loops.jls` | `examples/basics/loops.jls` |
| `examples/funcoes.jls` | `examples/basics/funcoes.jls` |
| `examples/funcao_curta.jls` | `examples/basics/funcao_curta.jls` |
| `examples/nativos_basicos.jls` | `examples/basics/nativos_basicos.jls` |
| `examples/style_basico.jls` | `examples/ui/style_basico.jls` |
| `examples/ui_preview_panel.jls` | `examples/ui/ui_preview_panel.jls` |
| `examples/ui_stylesheet.jls` | `examples/ui/ui_stylesheet.jls` |
| `examples/ui_viewport.jls` | `examples/ui/ui_viewport.jls` |
| `examples/api_browser.jls` | `examples/libraries/api_browser.jls` |
| `examples/api_get_nativo.jls` | `examples/libraries/api_get_nativo.jls` |
| `examples/mobile_android_info.jls` | `examples/libraries/mobile_android_info.jls` |
| `examples/watch_basico.jls` | `examples/libraries/watch_basico.jls` |
| `examples/whatsapp_sessoes.jls` | `examples/libraries/whatsapp_link.jls` |
| `examples/file_text.jls` | `examples/files/text_file.jls` |

## 9. Situação de #image

Não existe na superfície oficial, no registro, CMake, completions ou tipos
retornados. `import #image` produz **JL002**, módulo ausente. PNG/JPEG/BMP em
`ui.img` continuam pelo decoder interno `UIBitmap`; não é uma biblioteca substituta.

## 10. Situação de #audio

Não existe na superfície oficial, registro, CMake, completions ou snippets.
`import #audio` produz **JL002**. BYTES, transporte MIME e validação de mídia de
WhatsApp/e-mail permanecem. Não foi retirado o elemento de schema HTML `audio`:
ele já estava marcado como não suportado no backend, sem prometer reprodução.

## 11. Correção de WhatsApp

Adicionado `chat` como alias do backend de `open`; validação de telefone usa erro
estruturado de argumento. `UrlOpener` é injetado apenas na construção dos métodos,
sem flags ocultas de produção, bypass global ou automação de sessão. Metadados
extraem o FunctionSpec e a documentação do fonte, incluindo aliases posteriores.

## 12. API final de WhatsApp

```jls
import #whatsapp
va link = whatsapp.link("+55 (11) 99999-9999", "Olá!")
mostrar(link)
// Ação explícita, abre/preenche e retorna a URL String:
// whatsapp.chat("+55 (11) 99999-9999", "Olá!")
```

`link/ligacao(phone[, message])` só retorna wa.me. `chat/open/abrir` prepara a
conversa pelo aplicativo padrão e retorna a URL. Preservados argumentos nomeados
`phone/telefone/numero`, `message/texto/mensagem`. Não há envio automático nem
comprovação de entrega; anexos/Cloud API existentes têm seu caminho separado.

## 13. Causa do alegado bug de retorno Math

Os quatro retornos solicitados e PI já funcionaram no baseline executado nesta
rodada. Não foi reproduzido um defeito geral de atribuição/retorno numérico; seria
incorreto inventar essa causa. Houve causas reais independentes: subtração escalar
ausente, conversões integrais sem proteção e erros de argumento tratados como
erro interno. A confusão de entrada vinha do objeto pendente de chat.

## 14. Correção do Math

Subtração escalar com dois argumentos; validação numérica/tipos/finite e cast
integral seguro; identidade limitada a 1..1024; gerador aleatório `thread_local`;
lista auxiliar passa a ter ownership compartilhado; alias redundante removido.
Erros de tipo/argumento são **JL004/JL013**, inclusive lista vazia, dimensões,
vetores incompatíveis, raiz negativa, matriz singular e assinatura aleatória.
Não foi criado um conjunto gigante de novas funções nem se alterou Value global.

## 15. Métodos Math testados em variável

Todos os **46 métodos canônicos** existentes foram cobertos:
`absoluto`, `acosseno`, `aleatorio`, `arredondar`, `aseno`, `atangente`, `booleano`, `cosseno`, `decimal`, `desvioPadrao`, `determinante`, `distancia`, `exibir`, `exp`, `formatar`, `graus`, `identidade`, `inteiro`, `inversa`, `log`, `log10`, `matriz`, `maximo`, `media`, `mediana`, `minimo`, `moda`, `multiplicar`, `normalizar`, `piso`, `produtoEscalar`, `produtoLista`, `produtoVetorial`, `radianos`, `raiz`, `raizCubica`, `seno`, `somaLista`, `somar`, `subtrair`, `tangente`, `teto`, `transposta`, `truncar`, `variancia`, `vetor`.

São **82 nomes determinísticos PT/EN** comparados chamada
direta versus variável; **4 nomes aleatórios** verificados por
tipo/faixa, **2 nomes de exibição** por saída e constantes
`PI`, `E`. `exibir/display` são procedimentos, não prometem retorno de cálculo.
Também foram testados 12 argumentos inválidos sem fallback JL010.

## 16. Implementação de tempo.agora(hr)

`time_selector.hpp` centraliza `Field` e a tabela de símbolos. O interpretador
registra `hr` como NativeObject imutável. `nowSpec` aceita seletor opcional e
`TimeModule` usa o mesmo relógio civil local já existente. Sem argumento conserva
o objeto completo e nomes PT/EN. Sem palavras-chave especiais ou leitura do fonte
no parser. Não foram adicionados seletores futuros sem implementação.

## 17. Tipo de retorno de hr

`hr` é o seletor nativo; **`tempo.agora(hr)` retorna NUMBER integral, 0..23**.
JLScript usa NUMBER e não recebeu um novo tipo Int nesta fase. `"hr"` e `1` são
rejeitados como seletor. O horário vem do fuso local do sistema, sem offset fixo.

## 18. Causa do bug de chat()

O resultado era um ChatPrompt com leitura adiada. `mostrar`, lookup e retorno
tentavam resolvê-lo posteriormente. Atribuição/comparação podiam trabalhar com
um objeto pendente em vez do texto digitado; entrada dependia de exibição.

## 19. Funcionamento atual de chat()

1. Recebe no máximo um prompt e o exibe exatamente, sem acrescentar pontuação.
2. Faz flush e lê uma linha pelo transporte Console já existente.
3. Remove só o terminador CR/LF, preservando espaços, vazio, acentos e emoji.
4. Retorna String imediatamente; atribuição recebe o valor real.
5. EOF produz InputError controlado; ler compartilha a mesma implementação.

Não há leitura acionada por mostrar e não se perdeu o protocolo de entrada da
extensão. ConPTY comprova entrada real no terminal/JLShell/modo assistido; o
runner VS Code usa solicitação de entrada em vez de tentar editar o Output.

## 20. Resultado de se/senao

Senha `12345` -> `certa`; senha `999` -> `errada`. Independentes de chat: strings
iguais/diferentes, booleano, expressão de idade e função que retorna bool passaram.
O parser de condicionais não foi reescrito porque não era a causa reproduzida.

## 21. Testes criados

`test_stabilization.py`: 14 testes reais (7 Chat/If/retorno geral, 4 Math, 1 Time,
1 remoção, 1 URL WhatsApp), com subprocesso e stdin binário. `whatsapp_chat_mock`:
aliases/Unicode/nomeados/telefone inválido e callbacks de abertura verificados,
sem navegador. `ui_bitmap_decoder_real`: PNG do projeto e JPEG/BMP gerados por
System.Drawing; dimensões/RGBA e falha tipada. `official_examples_parse`: todos os
exemplos reais pelo frontend. Adicionadas assertivas de catálogo/retornos da extensão.

## 22. Comandos reais de build

```powershell
& C:\msys64\ucrt64\bin\cmake.exe --build build -j 3
cd vscode-extension
npm run compile
npm run package
```

O build existente foi reconfigurado pelo CMake ao mudar a lista de fontes/testes,
sem trocar toolchain. Houve build+link após cada etapa. Artefato: `build/jls.exe`.
`scripts/Build-Portable.ps1 -ProjectRoot D:\JLScripter -OutputDirectory
D:\JLScripter\artifacts\stabilization\portable` também empacotou de verdade.

## 23. Comandos reais de teste e execução

```powershell
python tests/integration/runtime/test_stabilization.py
python tests/integration/editor/audit_cpp_config.py --build build --headers --jobs 2
ctest --test-dir build --output-on-failure --timeout 180 -j 1
cd vscode-extension
npm test
```

Com `JLS_NO_UPDATE_CHECK=1`, executável configurado para o build, UTF-8 e guard
Python de rede externa (`PYTHONPATH=artifacts/strings/offline-hook`). Loopback
permitido para mocks reais. Exemplos Math, hora local e senha certa/errada foram
executados, não apenas parseados. `jls --version` retornou `JLScript 3.2.0`.

## 24. Quantidade total de testes

136 entradas CTest, 14 casos direcionados incluídos em uma delas e 21 suítes Node.
A auditoria de compilação verifica 186 unidades de fonte e 182 headers separados.
As contagens se sobrepõem e descrevem níveis diferentes de evidência.

## 25. Quantidade que passou

**136/136 CTests, 14/14 direcionados, 21/21 suítes Node, 182/182 headers** na
fotografia final. Build, link, executável instalado e pacote local verificados.

## 26. Quantidade que falhou

**Zero na validação final.** Uma primeira regressão teve erro de exclusão de
`literal.exe` temporário no Windows; o caso, a suíte e a regressão completa foram
repetidos com sucesso. Um teste Node foi disparado enquanto o linker substituía o
binário (EFTYPE); repetido após link concluído. Logs iniciais foram preservados,
não tratados como defeitos fictícios de linguagem.

## 27. Regressões encontradas durante a integração

- Helper de prompt sem uso causou Werror após remover ChatPrompt.
- Include de diagnóstico faltando no binding WhatsApp.
- Fixture mista de retorno ainda usava a variável de áudio retirada.
- Testes/metadata antigos ainda esperavam módulo e entrada adiada.
- Script portátil ainda copiava exemplo removido/movido.
- Revisão extra reproduziu `math.media("x")` como JL010 antes da correção.

## 28. Regressões corrigidas e continuidade do src

Todas as acima foram corrigidas nos seus componentes e exercitadas novamente.
Nenhuma suíte sobrevivente foi desativada. A validação da JLS AI também revelou duas lacunas anteriores de catálogo (`#fs` e JL852/FILE_OPERATION), agora documentadas a partir dos contratos existentes; nenhuma funcionalidade de arquivos foi adicionada. Continuada a auditoria ampla do src:
186 unidades registradas/compiladas e 182 headers autossuficientes PASS; as 17
regressões da auditoria anterior permanecem no CTest (lógicos, conversões, limites
de parser, XML/CSV, timers, geração C++ e broker de ferramentas). Veja também
[a auditoria do src](src-audit.md), sem confundir sua fotografia anterior com esta.

## 29. Limitações e impacto futuro

- Verificado no Windows desta máquina; não foi simulada validação Linux/Termux,
  hardware Android ou serviços externos.
- Não há afirmação de linguagem sem bugs ou revisão manual linha por linha.
- Só `hr` foi implementado como seletor. O editor documenta o retorno union de
  agora/now; não foi introduzido um sistema geral novo de overloads dependentes.
- `#image` e `#audio` são remoções intencionais incompatíveis com programas que
  os importavam. Os consumidores precisam migrar; não existe shim falso.
- O ownership global legado de objetos/listas não foi redesenhado nesta fase.
- WhatsApp click-to-chat prepara a conversa; envio exige ação/autenticação do
  usuário. Cloud API permanece separada e não teve entrega externa comprovada.
- Matrizes grandes têm custo de memória/CPU; identidade tem limite explícito.
- Catálogos são conhecimento local de suporte, não treinamento externo de IA.
- Sessões abertas conservam o executável/extensão carregados: reabra JLShell e
  recarregue VS Code para usar os artefatos novos. A sessão antiga foi preservada.

Instalação: `JLScript 3.2.0`. Hash SHA-256 único para build,
binário de desenvolvimento e instalado: `9A23BBA5D720A4E815F1A8DB4587AA77DCF27395F64F7D7F8F89567E098384E9`.
Backup do executável anterior: `C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.pre-stabilization-20261102-081438184.exe`.

Evidências completas: `artifacts/stabilization/` (builds por etapa, CTest final e
inicial, testes direcionados, Node, pacote, instalação, inventário e hashes).

## Complemento de integração final

O teste do VS Code foi atualizado para o contrato de execução restrita da IA:
o `.jls` não tenta gravar marcadores no filesystem bloqueado. Um observador
Python exclusivo de teste registra o stdout/exit code **reais** de `run_runtime`,
preservando execução, permissões, stdin e limites de processo. O terminal recebe
consentimento somente para a fixture descartável e recusa transmissão aos provedores.
Não existe hook de produção ou ampliação de permissões.

Extension Host instalado: Output com retorno 20; terminal normal com Unicode;
CLI real; parada de processo; agente JLS AI separado com `chat` e resultado real;
volta ao Output sem fechar a IA — **6/6 PASS**. A falha inicial era uma fixture
incompatível com o sandbox, não ausência de entrada no runtime. A referência
segmentada `examples / loops.jls` do teste Python também foi atualizada para
`examples/basics/loops.jls`; **6/6 testes do analisador passaram**.

`python -m JLS_AI.tools.validate_data` passou com quatro documentos, 171 exemplos,
41 itens de conhecimento e zero inconsistências com lexer, builtins, módulos e
códigos de erro atuais. JL850/JL851 foram retirados do catálogo ativo; #fs e JL852
já existiam no runtime e foram sincronizados. Os cinco catálogos mantidos na
instalação têm hashes iguais aos do checkout.

O ZIP portátil foi extraído, comparado ao SHA-256 do build e executado de verdade:
versão, Math e ambas as respostas de senha passaram. Não contém `.env` privado
nem GGUF. A ordem não solicitou publicar nova release ou enviar código ao GitHub;
os artefatos estão locais e a versão continua 3.2.0.

## Inventário dos arquivos modificados/migrados

- `CMakeLists.txt`
- `JLS_AI/data/builtins.json`
- `JLS_AI/data/errors.json`
- `JLS_AI/data/examples.jsonl`
- `JLS_AI/data/knowledge.jsonl`
- `JLS_AI/data/libraries.json`
- `JLS_AI/tests/test_language.py`
- `README.md`
- `docs/BYTES.md`
- `docs/CONNECTOR_MOBILE.md`
- `docs/DELIVERY_INPUT_EXTENSION_2026-10-12.md`
- `docs/FEATURE_STATUS.md`
- `docs/LIBRARY_AUDIT.md`
- `docs/REPOSITORY_LAYOUT.md`
- `docs/RUNTIME_INPUT_RETURN_FIX_2026-10-12.md`
- `docs/STDLIB_INTEGRATION_2026-10-07.md`
- `docs/TESTER_READINESS_2026-10-15.md`
- `docs/UI_COMPATIBILITY.md`
- `docs/UI_STYLE_EVOLUTION.md`
- `docs/UI_VIEWPORT.md`
- `docs/WHATSAPP.md`
- `docs/dependencies.md`
- `docs/modules.md`
- `docs/reports/native-files-audit.md`
- `examples/files/text_file.jls`
- `examples/libraries/api_browser.jls`
- `installer/scripts/install-termux.sh`
- `scripts/Build-Portable.ps1`
- `src/diagnostics/jerror.cpp`
- `src/diagnostics/jerror.hpp`
- `src/runtime/core/builtin.cpp`
- `src/runtime/core/builtin.hpp`
- `src/runtime/interpreter/expressions.cpp`
- `src/runtime/interpreter/functions.cpp`
- `src/runtime/interpreter/interpreter.cpp`
- `src/runtime/modules/official_modules.cpp`
- `src/std/console/console.cpp`
- `src/std/math/math_module.cpp`
- `src/std/time/time_module.cpp`
- `src/std/ui/ui_renderer.cpp`
- `src/std/whatsapp/whatsapp_link.cpp`
- `src/std/whatsapp/whatsapp_link.hpp`
- `src/tooling/language/generated/native_completion.hpp`
- `tests/e2e/runtime/bytes.jls`
- `tests/e2e/runtime/functions/function_return_bilingual_test.jls`
- `tests/e2e/runtime/io/chat_store_test.jls`
- `tests/helpers/run_build_modes.ps1`
- `tests/integration/run_bytes.ps1`
- `tests/integration/runtime/test_repl_editor_windows.py`
- `tests/integration/runtime/test_tester_readiness.py`
- `tests/integration/runtime/test_ui_document.py`
- `tests/modules/common/phase1.test.jls`
- `tests/modules/whatsapp/whatsapp_media_real.jls`
- `tests/unit/return_alias_parser_test.cpp`
- `third_party/stb/README.md`
- `vscode-extension/README.md`
- `vscode-extension/generated/library-metadata.json`
- `vscode-extension/scripts/generate-library-metadata.js`
- `vscode-extension/scripts/test-smart-runner.ps1`
- `vscode-extension/snippets/jls.json`
- `vscode-extension/tests/contextual-language.test.js`
- `vscode-extension/tests/editor-input.test.js`
- `vscode-extension/tests/execution-policy.test.js`
- `vscode-extension/tests/fixtures/smart-ai.jls`
- `vscode-extension/tests/host/index.js`
- `vscode-extension/tests/library-aliases.test.js`
- `vscode-extension/tests/metadata.test.js`
- `vscode-extension/tests/model.test.js`
- `vscode-extension/tests/smart-runner.vscode.test.js`
