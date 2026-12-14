# Entrega de Core e bibliotecas JLScript

## WhatsApp

`whatsapp.abrirConversa(numero, texto)` e `whatsapp.openChat(number, text)` fazem a abertura equivalente ao `window.open()` do exemplo JavaScript. O runtime valida o telefone, gera `https://wa.me/<numero>?text=<mensagem>` e entrega a URL ao sistema. `whatsapp.link()` retorna a URL para copiar ou exibir. O usuário confirma o envio no WhatsApp.

`whatsapp.cliente(config)` cria a sessão local para callbacks, mensagens, mídia, contatos, grupos e presença. A ponte usa a autenticação de dispositivos vinculados e espera a conexão do socket antes de indicar que está pronta. `whatsapp.criar(config)` continua sendo a entrada da Cloud API. Consulte [o guia de WhatsApp](../WHATSAPP.md).

## Contratos e compatibilidade

| Componente | Mudança |
| --- | --- |
| Array | `tem/has`, `clonar/clone` e `reduzir/reduce` com acumulador inicial opcional. `paraTexto/toString` usa o separador do contrato de Array. |
| Object | Acesso por ponto e chave validado. O validador de JSON é compartilhado com a biblioteca, que mantém a serialização fornecida pelos tipos nativos. |
| String | `indice/index` usa a mesma busca Unicode que `indiceDe/indexOf`. |
| JSON | Leitura, formatação, ordenação de chaves, validação com linha e coluna e caminhos de objeto. `validar` passou a retornar detalhes. Para Boolean, use `valido`, `isValid` ou `validate`. |
| FS | Arquivos, caminhos, criação/remoção recursiva, glob, temporários e observação real de diretório. Cópia sobre arquivo existente exige `{overwrite: true}`. A cópia de pastas exige destino novo. `#file` conserva o aviso de depreciação em favor de `#fs`. |
| CLI | Configuração estruturada, aliases, argumentos, opções, flags, contexto e ajuda. Entrada e apresentação usam os componentes do terminal existentes. O callback antigo de `app.comando(nome, funcao)` conserva o contexto plano. |
| WhatsApp local | Sessão, eventos e operações de rede assíncronas. A ponte exige `JLS_WHATSAPP_TOKEN` nas rotas que acessam sessões. `abrirConversa`, `openChat` e `link` são independentes dessa configuração. |
| VS Code e JLShell | As duas ferramentas consomem o catálogo gerado a partir dos contratos do runtime. A extensão reconhece aliases de import, `aguarda`, objetos retornados e argumentos de callbacks. O executor direciona sessões locais ao terminal. |

## Arquivos

| Área | Arquivos modificados ou adicionados |
| --- | --- |
| Core | `src/runtime/collections/collection_methods.def`, `collection_methods.hpp`, `list_methods.cpp`, `object_methods.cpp`, `src/runtime/text/string_methods.def`, `string_operations.cpp`, `src/runtime/core/byte_buffer.cpp`, `byte_buffer.hpp`, `src/std/crypto/crypto_module.cpp` |
| Runtime | `src/runtime/modules/official_modules.cpp`, `official_modules.hpp`, `src/runtime/interpreter/interpreter.cpp`, `native_methods.cpp`, `src/runtime/files/file_core_module.cpp`, `CMakeLists.txt` |
| JSON | `src/std/json/json_module.cpp`, `json_parser.cpp`, `json_parser.hpp`, novos `json_format.cpp` e `json_format.hpp` |
| FS | `src/std/fs/fs_module.cpp`, `fs_module.hpp`, novos `fs_operations.cpp`, `fs_operations.hpp`, `fs_watcher.cpp` e `fs_watcher.hpp` |
| CLI | `src/std/cli/cli_app.cpp`, `cli_app.hpp`, `cli_module.cpp`, novos `cli_command.cpp`, `cli_command.hpp`, `cli_terminal.cpp` e `cli_terminal.hpp`, `src/application/cli/terminal/shell_task.hpp` |
| WhatsApp | `src/std/whatsapp/whatsapp_module.cpp`, `whatsapp_module.hpp`, `whatsapp_link.cpp`, `whatsapp_link.hpp`, novos `whatsapp_local.cpp`, `whatsapp_local.hpp` e `whatsapp_methods.def`, `whatsapp-connector/server.mjs`, novo `adapter.mjs` |
| Metadados | `vscode-extension/scripts/generate-library-metadata.js`, novo `extract-official-contracts.js`, `vscode-extension/generated/library-metadata.json`, `vscode-extension/execution/execution-policy.js`, `src/tooling/language/native_metadata.cpp` e `generated/native_completion.hpp` |
| Testes | Novos `tests/integration/runtime/test_official_contracts.py`, `whatsapp_bridge_fixture.py`, `whatsapp-connector/adapter.test.mjs` e `server.test.mjs`. Atualizados `test_files.py`, `test_completion_windows.py`, `tests/unit/whatsapp_chat_test.cpp`, o smoke das bibliotecas e os testes de metadados, conclusão, execução e Extension Host da extensão. |
| Exemplos | Novos `examples/libraries/whatsapp_envio.jls`, `whatsapp_bot.jls`, `whatsapp_cli.jls`, `cli_app.jls`, `json_config.jls` e `examples/files/fs_basics.jls`. Atualizado `examples/libraries/whatsapp_link.jls`. |
| Documentação | `docs/WHATSAPP.md`, novo `docs/LIBRARIES_CORE.md`, `docs/FEATURE_STATUS.md`, `docs/language/native-files.md`, `docs/migration/file-to-fs.md`, `whatsapp-connector/README.md` e `vscode-extension/README.md` |

A compilação também exigiu correções pontuais de formatação em `console_win32.cpp`, `repl_history.cpp`, `terminal.cpp`, `api_module.cpp` e `compress_module.cpp`. Nenhum arquivo ou biblioteca foi removido. As rotas antigas da ponte continuam com autenticação por token.

## Provas de execução

O executável de build é `build/jls.exe`. A compilação usa `cmake --build build -j 2` com a ferramenta CMake do UCRT64 existente. `jls --version` retorna `JLScript 3.2.0`.

| Exemplo executado | Saída observada |
| --- | --- |
| `whatsapp_link.jls` | `https://wa.me/5511999999999?text=Ol%C3%A1!%20Estou%20usando%20JLScript.` |
| `cli_app.jls -- say Lucas -p Olá -m` | `OLÁ, LUCAS!` |
| `json_config.jls` | `Ana` e `{"itens":[],"usuario":{"nome":"Ana"}}` |
| `fs_basics.jls` | `JLScript + FS`, `13` bytes e `1` arquivo listado. |
| `whatsapp_cli.jls` | O teste envia somente o destinatário ativo ao transporte controlado e recebe o identificador `sent`. |

O watcher foi executado no Windows com criação, alteração, renomeação, remoção, pausa e retomada de arquivos temporários. O teste de mídia usou PNG, MP4, MP3 e TXT sintéticos do projeto e comparou os bytes recebidos pelo adaptador.

| Verificação final | Resultado |
| --- | --- |
| CMake e CTest | Build completo e 26 de 26 suites selecionadas aprovadas, incluindo Collections, String, FS, Crypto, API, Style, JLShell e WhatsApp. |
| Contratos novos no `jls.exe` | 14 testes, com zero falhas. Incluem autenticação recusada, callback assíncrono, bytes recebidos, cópia explícita e entradas reais do CLI. |
| `npm test` da ponte | 10 testes, com zero falhas. Inclui HTTP real, reinício após pareamento e assinantes sem repetição do histórico. |
| Extensão | `npm test` e `npm run lint` aprovados. 28 cenários passaram no Extension Host real do VS Code 1.145.2. |
| Exemplos | 39 exemplos oficiais passaram pelo parser. Os exemplos da tabela acima foram executados. |

A primeira rodada encontrou conflitos de `paraTexto` com o conversor genérico e da validação de JSON com serializadores de `#api` e `#style`. O teste de cópia foi atualizado para usar a substituição explícita, e o smoke agora aceita o total real de casos. Os quatro grupos que falharam passaram na rodada final.

O runtime do PATH foi atualizado em `C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe`. O hash corresponde ao binário de build. `--version`, o exemplo de link e o comando CLI foram executados pelo caminho instalado. O VSIX `vscode-extension/dist/jlscripter-3.2.0-stdlib.vsix` foi instalado localmente e o catálogo e a política de execução instalados foram comparados com os do projeto. O empacotador emitiu um aviso sobre a ausência de um arquivo LICENSE na pasta da extensão.

## Limites da validação

A sessão do WhatsApp foi verificada por testes do adaptador, HTTP em loopback e execução do `jls.exe`. A leitura do QR em uma conta e a confirmação de entrega pelo WhatsApp são testes com a conta autorizada do usuário. O watcher novo depende da API de notificações do Windows. Caminhos JSON usam segmentos de chaves de objetos. Streams de filesystem ficam para uma etapa futura.
