# HTTP nativo e fluxos assíncronos — entrega de 03/11/2026

Implementação no projeto `D:\JLScripter`, mantendo a versão **3.2.0**.
Runtime e extensão atualizados localmente. Não houve publicação de release nem
uso de APIs externas, contas ou credenciais para executar os testes HTTP.

| Verificação executada | Resultado |
|---|---|
| Build completo e link, Release / Ninja / UCRT64, C++17 | PASS; warnings como erros |
| Regressão CTest | **138/138 PASS**, 302,16 s |
| Casos HTTP/async novos | **37/37 PASS** |
| Mesmos casos no `jls.exe` instalado | **37/37 PASS** |
| Suítes Node da extensão | **22/22 PASS** |
| Extension Host real com a extensão instalada | **26/26 PASS** |
| Exemplos do README verificados pelo runtime | **16**; os seguros também executados |
| Templates verificados por `jls lint` | **60** |
| Exemplos finais contra servidor JLScript real | POST **201**, JSON nativo e pipeline GET |
| Versão pelo comando instalado `jls --version` | `JLScript 3.2.0` |

Os 37 casos HTTP estão incluídos em `native_api_real`, um dos 138 testes CTest;
esses números não são somados como se fossem testes independentes.

## Os 46 pontos da entrega

| # | Tópico | Implementação e verificação |
|---|---|---|
| 1 | Arquitetura anterior | Helpers HTTP síncronos, resultados como Object, servidor existente; caminhos WinHTTP/curl separados e um downloader libcurl. Não havia funções async nem pipeline nativo. A auditoria inicial executou cinco testes HTTP existentes, todos aprovados. |
| 2 | Arquitetura final | `api` global callable ligado à mesma instância de `#api`; bindings em `runtime/http`, scheduler genérico em `runtime/concurrency` e transporte compartilhado em `network/http/client`. |
| 3 | Componentes reaproveitados | ModuleRegistry, Module, NativeObject, Value, Scope, Function, Lexer, Parser, AST, RuntimeDispatcher, TaskQueue, TimeRuntime, ByteBuffer, parser JSON e servidor HTTP existentes. |
| 4 | Componentes criados | AsyncContext, AsyncValue, ErrorInfo/ErrorValue/ValueError, ApiClient, ApiRequest, ApiResponse e tabela executável dos membros HTTP. |
| 5 | ApiClient | URL base validada, composição de endpoints, configuração padrão, verbos, req e representação segura. `api(url)` cria cliente e não executa GET implicitamente. |
| 6 | ApiRequest | Estados próprios, aliases PT/EN, URL, verbo, tempo, status, resultado e erro. Continua vivo durante a operação mesmo sem variável explícita. |
| 7 | ApiResponse | Status, ok, URL, verbo, headers como Object, MIME, tamanho, tempo e dados reais. Conversões explícitas json/txt/bytes. |
| 8 | ApiError | Erros estruturados de URL, conexão, DNS, TLS, timeout, JSON, cancelamento, corpo e cabeçalho; campos PT/EN e integração ao diagnóstico existente. HTTP 4xx/5xx permanece resposta, sem ApiHttpError automático. |
| 9 | GET | Cliente e atalho global; execução real, query, headers, JSON, texto, binário e redirecionamento. |
| 10 | POST | Object/List e primitivos JSON, texto bruto, Bytes, endpoint e configuração. Atalho global com String + configuração testado para não confundir corpo com endpoint. |
| 11 | PUT | Mesmo caminho de preparação e transporte, com o verbo PUT real. |
| 12 | PATCH | Mesmo caminho de preparação e transporte, com o verbo PATCH real. |
| 13 | DELETE | Cliente e atalho global; configuração e endpoint. Corpo avançado disponível por req. |
| 14 | req() | URL, method/metodo, body/corpo, headers, query e timeout explícitos. HEAD também verificado. |
| 15 | cfg() | Mescla defaults somente para requisições futuras. Cada request captura dados preparados; alterações posteriores não modificam requests já criados. |
| 16 | query | Percent-encoding UTF-8, primitivos e listas; teste confere a URL exata com acentos, espaços e caracteres reservados. |
| 17 | headers | Merge sem distinção de caixa, validação de nomes/controles e limite agregado de 64 KiB. Resposta usa Object imutável com lookup sem distinção de caixa. |
| 18 | timeout | Positivo em ms ou Duration, padrão 5 s, máximo 10 min. Timeout real em servidor lento; erro contém timeout=true. O prazo é do transporte, não da espera na fila. |
| 19 | Cancelamento | Sinal atômico observado pelo libcurl, estado liquidado uma única vez, retorno booleano idempotente. Testes antes do envio e durante conexão aberta; encerramento cancela e junta workers. |
| 20 | JSON automático | Object/List/primitivos nativos; Content-Type JSON e Accept padrão quando ausentes. UTF-8, números finitos, surrogate pairs e profundidade são validados no parser compartilhado. |
| 21 | Texto | MIME textual produz String UTF-8; txt() explícito valida texto. Bytes inválidos como UTF-8 geram erro real. |
| 22 | Bytes | ByteBuffer existente, sem import para receber binário. Upload e download reais com NUL, 0xFF e 0x80; nenhum truncamento por terminador de String. |
| 23 | Aliases PT/EN | fluxo/async, aguarda/await, tenta/try, pegar/catch, entao/then, fim/finally, lanca/throw, erro/error; propriedades e cancelamento compartilham estado. |
| 24 | fluxo | Flag no mesmo FunctionNode/FunctionExpressionNode e Function; funções nomeadas e anônimas produzem valores aguardáveis. Capturas mantêm ownership. |
| 25 | aguarda | Aguarda request e retorno de função async; aceita o contexto de função async. Fora dele, AsyncContextError; operando incompatível, AsyncTypeError. |
| 26 | tenta | Reutiliza TryNode. Também trata erros gerais; formas anteriores tente/capture/finalmente continuam disponíveis. |
| 27 | pegar | Handler de try e etapa de recuperação em pipeline. Escopo do erro preservado e reconhecido pelo editor. |
| 28 | entao | Encaminha valores e assimila retornos async. Callback executa no proprietário do interpretador. |
| 29 | fim | Executa em sucesso, falha e cancelamento explícito; aguarda limpeza async. Preserva o resultado anterior, exceto quando a limpeza lança falha. Shutdown descarta callbacks antes de destruir escopos. |
| 30 | lanca | ThrowNode e ValueError preservam o valor lançado; erro/error constrói erro nativo estruturado. |
| 31 | Pipeline | Encadeamento PT/EN, recuperação, propagação, finally e observadores tardios verificados. Await repetido devolve a mesma resposta; não repete HTTP. |
| 32 | Servidor existente | GET e POST entre servidor JLScript e cliente JLScript reais. Imports antigos de #api, handlers, middleware, upload, stream e ciclo de vida continuam cobertos pela regressão. |
| 33 | Autocomplete | Contratos HTTP compartilhados pelo runtime e catálogo gerado. Inferência de cliente, request, resposta após await, retorno async do usuário e parâmetros dos callbacks. |
| 34 | VS Code | Sugestões, hover, assinatura, snippets e cores atualizados. Cliente simples continua em Output; criação de servidor global também é identificada para terminal. VSIX instalado e seus arquivos conferidos contra o source. |
| 35 | JLShell | Aliases e membros nativos no catálogo compilado de Tab; mesmo runtime para execução. Testes reais de REPL/ConPTY, bridge e completamento passaram. |
| 36 | Documentação | `docs/language/native-api.md` descreve assinaturas, exemplos, erros, limites, segurança e migração. README da extensão atualizado. |
| 37 | Exemplos | Sete arquivos `examples/api/native_*.jls`, incluindo servidor, GET, POST, pipeline, async EN, erros e configuração. |
| 38 | Arquivos criados | Relação completa abaixo; novos arquivos de produção ficam em core, concurrency e http, conforme responsabilidade. |
| 39 | Arquivos modificados | Relação por camada abaixo; sem reorganização de pastas existentes e sem remoção de bibliotecas. |
| 40 | Bugs encontrados | Colisão entre import e api global; ownership manual de JSON incompatível com árvores compartilhadas; dupla propriedade de função anônima durante a integração; comparação nativa ignorada; método catch/finally bloqueado após ponto; atalho POST confundindo String com endpoint; automação UI aguardando fechamento manual. |
| 41 | Bugs corrigidos | Import aceita a mesma instância e preserva conflito com variável do usuário; JsonDocument usa ownership de Value; factory fromOwnedFunction evita controle duplo; comparação usa identidade nativa; parser aceita métodos com tokens de keyword; POST global prepara forma explícita; helper UI fecha somente sua janela e verifica o resultado. |
| 42 | Testes criados | Suíte HTTP/async com fixtures de rede reais, casos do editor e quatro verificações novas no Extension Host. Expectativas antigas de ausência de api/async foram atualizadas para a nova especificação; nenhum teste foi desativado. |
| 43 | Comandos | Build, CTest, testes Python/Node, Extension Host, pacote, instalação local e exemplos listados abaixo. |
| 44 | Resultados | Tabela inicial e logs em `artifacts/native-api`. Falhas intermediárias foram corrigidas antes da validação final. |
| 45 | Regressão | 138/138 CTest aprovados; inclui lexer/parser, runtime, retornos, coleções, textos, arquivos, math, time, módulos, pacotes, PostgreSQL local, API server, UI/style, segurança, CLI/JLShell e IA isolada. |
| 46 | Limitações | Lista explícita abaixo. Não se anuncia streaming, multipart, cookies persistentes, reatividade UI ou compilação async nos backends experimentais. |

## Organização e dependências

| Pasta | Responsabilidade |
|---|---|
| `src/network/http/client` | Único backend libcurl compartilhado; URI, TLS, limites, headers, redirects e cancelamento de transporte. Reutiliza dependência já existente. |
| `src/runtime/http` | Bindings e valores HTTP; preparação de dados no proprietário do interpretador. |
| `src/runtime/concurrency` | Futures, callbacks e pool reutilizável; workers não executam código JLScript nem manipulam Values/AST. |
| `src/runtime/core` | Ownership e valores de erro genéricos, reutilizáveis fora de HTTP. |
| `src/frontend` | Nós canônicos e aliases contextuais; não existe uma segunda gramática HTTP. |
| `src/runtime/interpreter` | Integração de escopos, chamada async, await, throws e despacho. |
| `src/tooling/package` | Migração de JsonDocument para ownership compartilhado do parser comum. |
| `vscode-extension` | Catálogo e apresentação; nenhuma requisição é executada para inferir tipos ou completar código. |

O pool tem quatro workers por interpretador e 128 operações aguardando. A fila
é limitada; saturação resulta em AsyncQueueError. O encerramento interrompe o
transporte, junta workers e descarta callbacks antes de encerrar escopos/AST.
Não há thread detached nem engine HTTP duplicada para os novos métodos.

## Arquivos criados

```text
src/runtime/core/error_value.hpp
src/runtime/core/error_value.cpp
src/runtime/concurrency/async_value.hpp
src/runtime/concurrency/async_value.cpp
src/runtime/http/native_api.hpp
src/runtime/http/native_api.cpp
src/runtime/http/api_contract.hpp
src/runtime/http/api_contract.def
tests/integration/runtime/test_native_api.py
vscode-extension/tests/native-api.test.js
examples/api/native_server.jls
examples/api/native_get.jls
examples/api/native_post.jls
examples/api/native_pipeline.jls
examples/api/native_async.jls
examples/api/native_errors.jls
examples/api/native_config.jls
docs/language/native-api.md
docs/reports/native-api-2026-11-03.md
```

## Arquivos atualizados

```text
CMakeLists.txt
src/network/http/client/http_client.hpp
src/network/http/client/http_client.cpp
src/runtime/concurrency/runtime_dispatcher.hpp
src/runtime/core/value.hpp
src/runtime/core/value.cpp
src/runtime/core/object.hpp
src/runtime/core/object.cpp
src/runtime/core/function.hpp
src/runtime/core/function.cpp
src/runtime/core/builtin.cpp
src/runtime/execution/execution_engine.cpp
src/runtime/interpreter/interpreter.hpp
src/runtime/interpreter/interpreter.cpp
src/runtime/interpreter/functions.cpp
src/runtime/interpreter/control_flow.cpp
src/runtime/interpreter/expressions.cpp
src/runtime/interpreter/imports.cpp
src/runtime/interpreter/completion.cpp
src/frontend/lexer/token.hpp
src/frontend/lexer/keywords.hpp
src/frontend/lexer/keywords.cpp
src/frontend/ast/ast.hpp
src/frontend/parser/parser.hpp
src/frontend/parser/declarations.cpp
src/frontend/parser/primary.cpp
src/frontend/parser/expressions.cpp
src/frontend/parser/statements.cpp
src/frontend/parser/calls.cpp
src/compiler/bytecode_compiler.cpp
src/compiler/cpp_generator.cpp
src/std/json/json_parser.cpp
src/tooling/package/package_metadata.hpp
src/tooling/package/package_metadata.cpp
src/application/cli/repl/syntax_highlight.cpp
src/tooling/language/generated/native_completion.hpp
tests/helpers/run_ui_window.ps1
vscode-extension/scripts/generate-library-metadata.js
vscode-extension/generated/library-metadata.json
vscode-extension/language/model/parser.js
vscode-extension/language/model/expressions.js
vscode-extension/language/model/resolution.js
vscode-extension/language/context/call-context.js
vscode-extension/execution/execution-policy.js
vscode-extension/snippets/jls.json
vscode-extension/syntaxes/jls.tmLanguage.json
vscode-extension/tests/contextual-language.test.js
vscode-extension/tests/metadata.test.js
vscode-extension/tests/model.test.js
vscode-extension/tests/visual.test.js
vscode-extension/tests/host/index.js
vscode-extension/package.json
vscode-extension/README.md
```

A alteração no helper UI não muda a interface: automatiza fechamento e mantém
as verificações reais de janela, controles, tamanho, cor, minimizar/maximizar e
marker final. A fixture de configuração tem margem branca padrão de 8 px;
o teste verifica branco no pixel (5,5). O teste existente sem essa margem
continua verificando o fundo `#101010`.

## Comandos e evidências

Executados em `D:\JLScripter`, com o ambiente UCRT64 configurado:

```powershell
& C:\msys64\ucrt64\bin\cmake.exe --build build -j 3
& C:\msys64\ucrt64\bin\ctest.exe --test-dir build --output-on-failure --timeout 180 -j 1
python -X utf8 -B tests/integration/runtime/test_native_api.py
npm --prefix vscode-extension run compile
npm --prefix vscode-extension run lint
npm --prefix vscode-extension test
npm --prefix vscode-extension run package
& .\vscode-extension\scripts\test-smart-runner.ps1 -Installed -Language
python -X utf8 artifacts/native-api/run_examples.py
jls --version
```

O executável instalado também foi usado na suíte Python por `JLS_EXECUTABLE`.
O Extension Host foi aberto com perfil, workspace e configurações de teste
isolados; não alterou preferências pessoais nem enviou código para provedores.

Resultado real dos exemplos contra o servidor JLScript, com porta dinâmica:

```text
native_post:
POST
201
{"id":2,"nome":"Lucas","email":"lucas@email.com"}
Finalizado

native_pipeline:
[{"nome":"Lucas","id":1}]
Finalizado

Server stopped; port released.
```

Logs principais:

```text
artifacts/native-api/baseline.log
artifacts/native-api/transport-regression.log
artifacts/native-api/build-release.log
artifacts/native-api/final-build-check.log
artifacts/native-api/regression-release.log
artifacts/native-api/native-api.log
artifacts/native-api/installed-api.log
artifacts/native-api/extension-compile.log
artifacts/native-api/extension-lint.log
artifacts/native-api/extension-tests.log
artifacts/native-api/extension-package.log
artifacts/native-api/installed-language-host.log
artifacts/native-api/real-examples.log
artifacts/native-api/install-runtime.log
artifacts/native-api/install-extension.log
artifacts/native-api/verified-artifacts.json
```

## Artefatos locais

```text
Build:     D:\JLScripter\build\jls.exe
Dev:       D:\JLScripter\bin\jls.exe
Instalado: C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe
Extensão:  C:\Users\WIN 10 PRO\.vscode\extensions\eohlczin.jlscripter-3.2.0
VSIX:      D:\JLScripter\vscode-extension\dist\jlscripter-3.2.0.vsix
```

Os três executáveis têm o mesmo SHA-256:
`bec2906cf282d2a925ce754b2b701f0c48436f33e33185063ff3e573fb77534c`.
VSIX: `7ad0edd340a4ffab5f3b7b57005b8b5a11976f429dae9e76c32af6f88509524a`.
Arquivos essenciais da extensão instalada foram comparados com o source e
o catálogo dentro do VSIX. O último build confirmou `ninja: no work to do`.
Backups dos executáveis anteriores ficam em `artifacts/native-api/previous`.

## Limites e decisões

- A validação foi executada no Windows. Não se afirma validação em Linux/Termux.
- Await exige função async; top-level await não está habilitado.
- `.jlb` e transpiler C++ não executam async/await/throw; emitem diagnóstico e
  orientam `jls run`, sem descartar silenciosamente os nós.
- Scheduling é cooperativo: código síncrono longo bloqueia callbacks no
  interpretador. Não foi implementado binding reativo de HTTP para UI/style.
- Timeout mede transporte; espera em fila não está incluída. Cancelar o request
  original interrompe sua rede; cancelar uma continuação não cancela outros observadores.
- Validação de cliente/argumentos/configuração é síncrona; falhas posteriores
  de I/O/conversão são rejeições do request.
- Padrões de transporte: 5 s, corpos de 16 MiB e headers de 64 KiB; o cliente
  permite configurar corpos até 64 MiB. Helpers síncronos legados também usam
  o novo transporte e seus limites padrão.
- Redirect automático do novo cliente permanece na mesma origem, com limite
  de saltos e timeout acumulado. O downloader legado pode seguir GET para
  outra origem removendo headers, sem downgrade HTTPS e sem reenviar corpo.
- TLS valida certificado/host. A rejeição de certificado local não confiável
  foi testada; não houve chamada HTTPS externa ou alteração da trust store.
- DNS tem classificação de erro, mas não foi feito teste de DNS externo.
- Sem cookie jar persistente, streaming incremental público de cliente,
  multipart de cliente, websocket ou HTTP/3. HTTP/2 depende do libcurl/servidor
  e não foi negociado nas fixtures HTTP/1.1 locais.
- Headers repetidos mantêm o último valor no mapa atual; não há interface
  multimap/gerenciador de Set-Cookie nesta fase.
- JSON remoto é dinâmico no editor. Não se inventam seus campos nem se
  executam requests para completar código.
- JSON de corpo aceita valores JSON nativos; recursos nativos exigem conversão
  explícita. Client/Request/Response recusam serialização JSON direta.
- Não foi executado ASan nem se afirma prova de ausência de todo vazamento;
  ownership foi auditado e exercitado por closures, descarte, cancelamento,
  término com erro, pacotes, REPL e suíte completa.
