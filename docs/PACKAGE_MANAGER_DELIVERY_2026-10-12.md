# Entrega de pacotes/providers — 12/10/2026

Implementação e execução verificadas em `D:\JLScripter`, Windows x64.
Versão mantida: **JLScript 3.2.0**, build 146; fonte canônica
`installer/version.json`. Esta entrega não equivale à conclusão do roadmap inteiro.

## ARQUITETURA

O `PackageManager` existente passou a persistir dependências, em vez de apenas
informar instalação em memória. CLI e JLShell chamam a mesma implementação.
`RegistryClient`, resolução SemVer, artefatos/cache e transações têm
responsabilidades separadas dentro de `src/tooling/package/`.

`IntegrationRegistry` lê o mesmo lockfile verificado no runtime. Não há um
segundo cadastro divergente de providers. O pacote fornece `database:postgresql`;
o programador continua usando `#database`, sem uma biblioteca PostgreSQL paralela.
Módulos externos usam o Lexer/Parser/AST/ModuleRegistry existentes e são
executados somente no import, não durante instalação.

`DatabaseConnection` centraliza aliases/validação e serializa acesso ao backend;
`DatabaseDriver` define o contrato comum. SQLite e PostgreSQL implementam esse
contrato. Novos drivers precisam de um adaptador real, não apenas metadata.
Isso reduz duplicação; mantém explícitas diferenças como IDs e parâmetros SQL,
em vez de prometer portabilidade SQL absoluta.

## ARQUIVOS

Principais componentes criados/alterados nesta integração:

- `src/tooling/package/package.hpp/.cpp`: `run`, `verifyProject`, `bundleProject`;
  novos `package_metadata`, `package_version`, `package_registry`,
  `package_artifact` e `package_transaction`.
- `src/runtime/modules/integration_registry.hpp/.cpp`: `find`, `module` e
  contexto do projeto; `runtime/interpreter/imports.cpp`, `interpreter.hpp`,
  `runtime/execution/execution_engine.cpp` e `runtime/core/scope.*` integram
  execução/importação sem substituir o frontend.
- `src/std/database/database_driver.hpp`, `database_connection.hpp/.cpp`,
  `postgresql_database.hpp/.cpp`, `sqlite_database.hpp/.cpp` e
  `database_module.cpp`: contrato, adapters e despacho por URI.
- `src/application/cli/jls_cli*`, `terminal.*`, `user_paths.*`: comandos,
  aliases, cache e doctor; `tooling/build/build_manager.cpp` e
  `compiler/compiler.cpp`: verificação e limites de empacotamento.
- `src/network/http/client/http_client.*`: download HTTPS limitado;
  `src/diagnostics/jerror.*`: JL870–JL882.
- `CMakeLists.txt`, testes em `tests_oficioal/integration/packages/`,
  `scripts/Prepare-PostgreSQLRegistry.py` e `registry/index.json`.
- Catálogos em `JLS_AI/data/`, gerador/metadata e testes de
  `vscode-extension/`, `.prettierignore`, README e documentação.

Não foram removidas funcionalidades para compilar. Alterações preexistentes do
checkout foram preservadas; não houve commit, push, tag ou publicação.

## COMANDOS

`install`, `uninstall`, `update`, `list`, `packages`, `search`, `info`, `doctor`.
Disponíveis pela CLI e pelos caminhos correspondentes do JLShell; `lib` é
alias legado. `self-update` continua dedicado à atualização da linguagem.

```powershell
jls install postgresql
jls info postgresql
jls list
jls install postgresql --dry-run
jls uninstall postgresql
```

Execute dentro do seu projeto. Instalação comum pede confirmação; `--yes` a
fornece explicitamente. ENTER cancela remoção. Dry-run/cancelamento não escrevem
projeto ou cache. Sem entrada interativa, é necessário `--yes`.

Compilação final usando o ambiente existente, CMake/Ninja Release e
`C:\msys64\ucrt64\bin\c++.exe`:

```powershell
cmake --build build --parallel 4
.\build\jls.exe --version
```

O último build retornou `ninja: no work to do`, depois das compilações/link já
concluídos; o binário executou `JLScript 3.2.0`.

## INTEGRAÇÕES

`#database` consome o provider instalado. Imports externos, diagnósticos/JLS AI,
IntelliSense, doctor e target Windows usam os mesmos contratos/lock.
O build Windows inclui manifesto, lock e arquivos dos pacotes.

O runtime do build, `D:\JLScripter\bin\jls.exe` e o executável resolvido pelo
PATH têm o mesmo SHA-256:
`6a462ab89218ecee88c1aba69bb09a87aa1ff066ec6d9a28333ef5220c0343d2`.

Executável instalado:
`C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe`.
O catálogo/provider também foi copiado para essa instalação. A extensão
`eohlczin.jlscripter-3.2.0` foi empacotada e instalada; o metadata instalado
tem hash idêntico ao source. Recarregue a janela normal do VS Code para usá-la.

Backup recuperável anterior à sincronização:
`archive/releases/pre-package-manager-runtime-e8bd726c52804a9b97ddf6c615731b06/`.
O VSIX anterior foi preservado em
`archive/releases/pre-package-manager-c01829c71bab42519d4126c67346b8df/`.

## BANCO

SQLite continua embutido, com arquivos, binding, CRUD e transações reais.
PostgreSQL usa o provider `postgresql@1.0.0` (libpq, Windows x64), preparado
de binários upstream. O ZIP local tem 3.735.011 bytes e SHA-256
`f5ce1e6fbe9d81f6c53ca587c40398a0fe9ea8112f82e70efb70ee0669fb23a2`.

`database.conectar/connect`, métodos SQL/transações PT/EN e
`capacidades/capabilities` são funcionais. Use `RETURNING` para IDs PostgreSQL;
`lastId` não é falsificado. Instalar o driver **não cria um servidor PostgreSQL**.
Seu servidor e `DATABASE_URL` continuam sendo configuração do projeto.
Para `.env`, chame `env.carregar/load` explicitamente.

Correções concretas encontradas durante execução:

- Normalização do caminho Windows de `libpq.dll`: a busca de DLLs dependentes
  falhava apesar de a biblioteca principal existir.
- Parâmetros/SQL SQLite validados e falhas encaminhadas a diagnósticos tipados.
- Catálogos JSONL da IA recuperados após formatação incompatível; `.prettierignore`
  protege o formato. Nenhum exemplo foi substituído por resposta fixa.
- Cache/lock/transação e reconciliação do manifesto validados contra corrupção,
  conflitos e interrupção; SemVer ganhou validações de entradas malformadas.
- Download HTTPS instalado usa o caminho de confiança nativo Windows, sem
  depender do bundle CA existente apenas no ambiente de compilação.

## SEGURANÇA

SHA-256/tamanho nos downloads e cache; hashes por arquivo antes do carregamento.
Validação de manifesto, compatibilidade, plataforma, dependências e ciclos.
Extração rejeita traversal, caminhos absolutos, ADS, nomes reservados Windows,
links/arquivos especiais e colisões. Limites de tamanho/entradas evitam extração
sem limite. HTTPS valida certificados e não aceita downgrade para HTTP.

Trava exclusiva, staging, backups, rollback e recuperação confirmada de
transação interrompida. Scripts de instalação de pacotes não são executados.
Falha de disco/energia durante escrita do journal não tem garantia absoluta;
hashes verificam integridade, mas não substituem assinatura/autenticidade do editor.
Escolher um registry continua sendo uma decisão de confiança.

## TESTES

- Regressão ampla: **98/98 CTests selecionados**. Os 10 testes de hardware/UI
  físicos/visuais excluídos não são considerados validados nesta entrega.
- Regressão final: **4/4 CTests** de pacotes/SQLite/PostgreSQL/diagnóstico;
  `package_manager_real` executa **22 casos**.
- JLS AI: **88/88 testes**, validação dos catálogos sem problemas e diagnóstico
  JL881 funcionando pelo executável instalado.
- Extensão: **14 programas de teste Node**; compile verificou 38 JS/JSON e
  56 templates passaram pelo parser real. **20/20 cenários** passaram no
  Extension Host real usando a extensão instalada, VS Code 1.140.0.
- CLI pelo PATH, em projeto fora do repositório: busca/info, dry-run,
  instalação, reinstalação idempotente, list, doctor e execução real `.jls`.
  SQLite persistiu `demonstracao.db`; saída `Lucas`, `sqlite`,
  `INSTALLED_RUNTIME_PASS`.
- PostgreSQL pelo runtime instalado: servidor temporário loopback,
  texto com tentativa de injeção preservado como dado, SQL parametrizado,
  rollback/commit, remoção e aplicação Windows empacotada. Saídas
  `POSTGRESQL_REAL_PASS`, `PACKAGED_PROVIDER_PASS`, `POSTGRESQL E2E PASS`.
  O servidor de teste foi encerrado.
- HTTPS real: resposta upstream recebida; arquivo deliberadamente não JSON
  foi rejeitado como JL872, não como falha TLS/download.

Evidências finais em `artifacts/packages/final-2026-10-12/`:
`build-final.log`, `ctest-packages.log`, `extension-tests.log`,
`extension-host-installed.log`, `installed-cli.log`, `postgresql-installed.log`,
`https-native-ca.log`, `sync-local.log`.
Relatório detalhado do host: `tests_oficioal/editor/artifacts/extension-host.json`.
Execução PostgreSQL instalada:
`artifacts/packages/postgresql/runs/4419fa22aae646e989a423a1fe7d6497/`.

### Correção posterior: confirmação travada no terminal Windows

O usuário reproduziu uma falha real que os testes anteriores com stdin por pipe
não cobriam: `y` + Enter no console não concluía a confirmação. A reprodução
com o executável antigo também falhou em um PowerShell hospedado em ConPTY.
`ConsoleWin32::inicializar()` ativava antecipadamente o modo do editor REPL,
desabilitando `ENABLE_PROCESSED_INPUT`, necessário ao tratamento normal de
CR/LF no console. Referência: [modos de entrada Windows](https://learn.microsoft.com/en-us/windows/console/setconsolemode).

Correção em `src/application/cli/console_win32.hpp/.cpp` e
`src/tooling/package/package.cpp`:

- A inicialização comum deixa o modo REPL somente para seu editor de linha.
- `ConsoleWin32::lerLinha` prepara temporariamente entrada processada, por
  linha e com echo; restaura o modo anterior por RAII.
- Console interativo usa `ReadConsoleW` e conversão UTF-8 explícita, corrigindo
  também `não` com acento. Redirecionamento/CI continua usando `std::getline`.
- A confirmação permanece obrigatória, sem substituição automática por `--yes`.

Novo teste `tests_oficioal/integration/packages/test_confirmation_windows.py`, registrado
como `package_confirmation_conpty_real`: **5/5 cenários** de ConPTY real
passaram no build e novamente no executável instalado. Cobre PowerShell
`y` + Enter, ENTER padrão, cancelamento de remoção, resposta inválida/`não`,
JLShell `sim` com retorno ao editor e Ctrl+C sem instalação.
As **7/7 regressões** selecionadas passaram, incluindo os 22 casos de pacotes,
PostgreSQL real, SQLite, diagnósticos, CLI/REPL e caminho Unicode no cmd.

As fixtures agora declaram seu próprio `jls.project` para nunca herdar/alterar
dependências do checkout que contém os artefatos. Pacotes/cache/transações
gerados ficam fora do controle de versão, mantendo manifestos/lock rastreáveis.

Somente o processo travado `jls install postgresql` foi encerrado antes da cópia
do executável; VS Code e PowerShell não foram encerrados. Binários anteriores
preservados em
`archive/releases/pre-console-confirmation-bf4ddb12c2c2401da7b6c9128fc596a2/`.
A instalação original foi concluída em `D:\JLScripter` pelo executável atualizado,
com confirmação interativa `y` + Enter. `jls list` valida `postgresql@1.0.0`.

Evidências adicionais em `artifacts/packages/final-2026-10-12/`:
`confirmation-old-runtime-reproduction.log` (falha antiga esperada),
`confirmation-conpty.log`, `confirmation-installed-runtime.log`,
`confirmation-regressions.log` e `confirmation-project-isolation.log`.

## PENDÊNCIAS

- Adaptadores/pacotes MySQL, MariaDB, SQL Server e novos providers WebSocket,
  SMTP/SDKs externos; não disponíveis só porque o contrato aceita extensões.
- Pool e parâmetros SQL nomeados.
- Backend C++ standalone com pacotes: atualmente rejeitado explicitamente;
  o target Windows funcional é a alternativa verificada.
- Execução desses pacotes fora de Windows x64; não compilada/testada nesta máquina.
- Registry público, publicação/assinatura dos pacotes e auditoria completa de
  licenças redistribuídas antes de publicar o provider.
- Regeneração/publicação do instalador e ZIP de distribuição. Runtime/VSIX
  locais foram atualizados; artefatos antigos não passam a conter a mudança sozinhos.
