# Diagnóstico das bibliotecas — partes 7 e 8

Auditoria em `D:\JLScripter`, Windows x64, JLScript 3.2.0. Escopo: `#connector`,
`#thread`, `#database`, `#log`, `#test`, `#email`, `#mobile` e `#compiler`.

## Evidências e escopo

Foram examinados os 45 arquivos originais C++/headers das oito bibliotecas e do
LanguageKit, além dos componentes compartilhados de módulos, valores, funções,
interpretador, tempo, diagnósticos, filesystem, providers, CLI e metadados.
`artifacts/libraries-part7-8/baseline-source.json` registra os 45 caminhos e hashes;
o ZIP adjacente conserva as versões anteriores às correções.

Inventário verificado: **87 entradas públicas** nas oito raízes/namespaces e
**131 membros** nos oito tipos de retorno examinados (métodos, propriedades e
aliases contabilizados separadamente). O total é **218 entradas de catálogo**,
não 218 cenários independentes de execução. O inventário e a comparação anterior
estão em `artifacts/libraries-part7-8/public-inventory.json`: nenhum nome anterior
nas raízes/namespaces examinados desapareceu.

Dos 45 arquivos originais, 24 foram modificados; a lista exata está em
`modified-audited-files.json`. Os demais foram mantidos. A tabela abaixo contém
18 grupos de achados: uma hipótese de colisão não confirmada e 17 grupos de
correções/fortalecimentos, incluindo melhorias que não eram bugs. Os resultados
finais de regressão estão na seção de testes.

Não foi feita uma reescrita do parser, de `Value` ou do sistema de módulos.
Scanner/lexer/parser/AST continuam responsáveis pela sintaxe existente. O runtime
ganhou pontos de cancelamento cooperativo e uma transferência controlada de dados
entre interpretadores. Biblioteca padrão, CLI/JLShell e catálogo da extensão
continuam compartilhando contratos. Não foram adicionados provedores externos,
dependências pagas ou envio real de mensagens a terceiros.

## Achados, correções e compatibilidade

| Biblioteca / classificação | Evidência e causa | Correção / arquivos principais | Verificação e compatibilidade |
|---|---|---|---|
| connector — hipótese não confirmada | `Module::definir` e registros nativos usam mapas distintos; não foi confirmado que o namespace apagava a função | Mantida a chamada antiga e acrescentado namespace chamável; `connector_module.cpp`, `runtime/core/module.*` | Chamadas diretas, por variável e por namespace. Submódulos pertencem ao módulo pai por RAII, sem mudar a propriedade geral de `Value` |
| connector — inconsistência confirmada | Estados ADB e capacidades podiam continuar incoerentes após autorizar o dispositivo | `adb_adapter.cpp`, `connection.*`, `connector_module.cpp`: interpretar stderr e status do processo, capacidades condicionadas ao estado atual, erro limpo após recuperação | Fixture compilada ADB: unauthorized → connected, offline, ausente e timeout; não exige aparelho |
| connector — bug confirmado | Desconectar um handle fechado voltava a estado desconectado | `Connection::desconectar` preserva CLOSED; sincronização das transições | close/disconnect/state/error/capabilities em sequência |
| connector — risco de segurança | Código numérico de pareamento grande podia exceder o tipo inteiro antes da conversão | Validar intervalo antes do cast, identificadores e opções | Número enorme e argumentos inválidos rejeitados; TCP continua separado de ADB |
| thread — inconsistência confirmada | `false` era tanto resultado válido quanto indicação de timeout | `thread_task.*`: novo `esperarResultado/waitResult`, sem alterar o retorno legado de `esperar/wait` | Resultado falso, null, erro, timeout e cancelamento distintos |
| thread — risco de segurança | Resultado podia carregar módulos/callbacks/handles presos ao interpretador de worker já destruído | `thread_transfer.*`, `interpreter/functions.cpp`, `native_object.hpp`: cópia recursiva limitada e opt-in de valores nativos imutáveis | Retorno de módulo, função ou conexão rejeitado; listas/objetos e SqlInteger transferidos |
| thread — bug e risco de disponibilidade | Destrutor aguardava callbacks sem cancelamento; criação de threads não tinha teto | `thread_executor.*`, `runtime/concurrency/cancellation.hpp`, `interpreter.cpp`, `time_runtime.cpp`: pool e cancelamento cooperativo | Concorrência limitada, fila cheia, tarefas aninhadas, vários waiters e descarte de tarefa em loop JLS |
| database — bug confirmado | SQLite converteu 9223372036854775807 em 9223372036854775808 na reprodução anterior | `sql_integer.*`, `sqlite_database.cpp`, `postgresql_database.cpp`, `database_module.cpp`: int64 nativo imutável, bind/leitura exatos | Limites int32, 2^53 e int64, comparação e persistência; não é conversão silenciosa para STRING |
| database — risco de divulgação | Mensagens SQL de drivers podiam incluir valores sensíveis | Mensagem neutra SQLite e SQLSTATE PostgreSQL, sem detalhes de linha/URI com credenciais | Parâmetros preservados, erro tipado e sem credenciais; diagnóstico menos detalhado é troca intencional por minimização |
| database — inconsistência confirmada | Transação explícita podia continuar aberta após comando falhar | `database_connection.*`: rollback após consulta/comando/commit falhar, fechar se rollback falhar | SQLite e PostgreSQL temporários; transações por begin/iniciar, não SQL manual BEGIN |
| log — bug e risco de segurança confirmados | Reprodução gravou password/token do contexto sem minimização; configuração e escrita acessavam estado compartilhado | `log_safety.*`, `log_module.cpp`: contexto limitado, redaction de campos conhecidos, mutex de configuração e mutex por caminho | Contexto aninhado, credenciais em URL, cabeçalho Authorization, escrita concorrente e mudança de nível |
| log — melhoria recomendada | Arquivos cresciam sem retenção configurável e horário sem fuso explícito | `configurar/configure`, rotação opcional com índice de propriedade, UTC ISO8601 Z e I/O verificado | Retenção, Unicode, JSON válido, destino inválido sem perder configuração anterior; mantém chaves JSON antigas |
| test — melhoria recomendada | `erro/throws` só validava que alguma exceção ocorria | `test_module.*`: filtro opcional por código/categoria/tipo/mensagem | Filtro correto passa; código errado realmente falha. Uso antigo com um argumento continua válido |
| test — bug e inconsistência confirmados | Contadores globais e comparação superficial limitavam isolamento e diagnósticos | Sessões com mutex, comparação estrutural, relatório, duração, arquivo e filtros CLI; `jls_cli_source.cpp` | Async, timeout, diferença de objetos/listas, grupos, filtros, JSON e exit status de testes incorretos |
| email — riscos de validação e compatibilidade | Envelope/cabeçalhos/MIME precisavam validação e tratamento uniforme de recursos | `smtp_client.*`, `email_module.cpp`: RAII curl/MIME, endereços ASCII, proteção CRLF/NUL, UTF-8, CC/BCC e limites | Servidor SMTP exclusivamente local, mensagens MIME decodificadas, anexos vazio/binário, rejeição de autenticação e TLS indisponível |
| mobile — bugs e otimização confirmados | Conversão de números Android não limitada, temperatura negativa e consultas repetidas | `android_device.*`, `mobile_module.cpp`: parsing limitado, validação de métricas, cache e refresh | Fixture ADB com temperatura negativa, memória inválida e overflow; aliases usado/usada/used conservados |
| compiler — risco de segurança confirmado | Reprodução anterior construiu `../outside` fora da pasta de linguagens | `compiler_module.cpp`, `language_kit.*`: validar nomes/extensões, diretório e links, gravação temporária e sobrescrita explícita | Traversal, caminho absoluto e nomes reservados rejeitados; falha preserva artefato anterior |
| compiler — bugs confirmados | Precedência 1.5 era truncada; alterar versão mantinha estado BUILT | Validar inteiro/faixa/aliases/keywords e invalidar estado após mutação; capacidades explícitas | Precedência/associatividade inválida, colisão de alias e build após alteração; gerar definição não anuncia executável nativo |

As reproduções anteriores estão em `baseline-reproductions.json` e
`baseline-supplement.json`. Mudanças sem falha reproduzida foram classificadas
como melhorias ou riscos por inspeção, sem inventar uma execução anterior.

## Organização e dependências

- Cancelamento fica em `src/runtime/concurrency/`; não usa um sinal global de
  parada para cancelar tarefas independentes.
- Pool e transferência ficam em `src/std/thread/`; o interpretador usa a mesma
  transferência ao finalizar callbacks isolados. Retornos cíclicos ou maiores que
  os limites geram erro. A inicialização dos builtins usa `std::call_once`.
- `SqlInteger` pertence a `src/std/database/`, evitando alterar tipos numéricos,
  lexer, bytecode ou aritmética de toda a linguagem. JSON usa representação marcada.
- Minimização de logs fica em `src/std/log/log_safety.*`, reutilizada pelo logger;
  não há segundo sistema de diagnósticos ou serializador próprio de linguagem.
- SMTP reutiliza libcurl e FileService; bancos reutilizam SQLite embarcado e o
  carregador libpq do provider. As mesmas dependências externas foram mantidas.
- `#test` compartilha cancelamento cooperativo com threads; a CLI agrega sessões
  explicitamente e descarta o coletor ao terminar a execução.
- Módulos ADB compartilham Connection/AdbAdapter. Os namespaces do connector são
  donos de seus submódulos; não há disputa entre uma função e um namespace.
- O gerador em `vscode-extension/scripts/` reconhece factories RAII e aliases de
  `__call`; o catálogo resultante alimenta VS Code e JLShell. A checagem de
  evidências compara tokens, aceitando formatação C++ equivalente.
- Testes novos estão em `tests/integration/runtime/test_libraries_part7_8.py`,
  `tests/unit/libraries_part7_8_test.cpp` e `tests/helpers/adb_fixture.cpp`.
  CMake registra os executáveis e testes; o runtime usa o inventário C++ existente.

Foram encontrados bloqueios adicionais de compilação em código já formatado:
`src/compiler/bytecode_compiler.cpp` continha `| =` e
`src/std/math/math_module.cpp` tinha loop com indentação ambígua. As correções
foram restritas ao operador e às chaves, mantendo `-Werror` ativo.

## Pendências delimitadas

As validações Windows e locais não substituem homologação Linux, sanitizers,
aparelho Android físico, SMTP TLS com provedor externo ou drivers SQL ainda sem
adaptador. Esses limites estão registrados, sem fingir disponibilidade.
A linha de origem dos casos de teste continua null quando ausente no AST.
A liberação de recursos foi exercitada em reabertura, falhas, cancelamento e
shutdown; sem sanitizers isso não prova ausência de todo vazamento ou data race.
Sincronização de logs é interna e por caminho normalizado; outros processos e
aliases de filesystem exigem coordenação própria.

## Contratos públicos e migrações

- Nenhum alias PT/EN existente das oito raízes foi removido do catálogo.
- `connector.ip(...)` e `connector.ip.connect(...)` são TCP; Android usa `adb`
  explícito. Pareamento usa a porta de pareamento; conexão usa a porta ADB.
- Bluetooth Android não implementado continua não suportado; descoberta de
  dispositivos não implica capacidade de controlar um aparelho.
- `wait` continua retornando false em timeout. Para distinguir esse caso de
  resultado false, use `waitResult`. Timeout não significa cancelamento.
- Cancelamento é cooperativo. Não há detach de worker que ainda utiliza o AST.
  Workers e fila têm limites configuráveis, documentados em `docs/modules.md`.
- SQL grande usa `database.int64("decimal")`; equals/compare comparam valores,
  não identidade de handles. JSON tem a forma `{"$int64":"decimal"}`.
  `toNumber` rejeita arredondamento. Operações BigInt genéricas não foram criadas.
- `NUMERIC` PostgreSQL não virou decimal arbitrário; datas continuam texto e
  binários continuam BYTES. Providers sem adaptador real retornam indisponibilidade.
- `#test` mantém assertions antigas. Timeout padrão por teste é 5000 ms; pode
  ser configurado até 120000 ms. A linha é null quando não consta no AST.
- Rotação de log desativada por padrão. `maxFiles` significa backups além do
  ativo. Arquivos de terceiros não são removidos para cumprir retenção.
- SMTP aceita endereços ASCII simples; não aceita display-name ou EAI. Conteúdo
  textual e nomes de anexos suportam Unicode. TLS não é relaxado em servidor remoto.
- Definições existentes de linguagem podem ser lidas; nomes/caminhos inválidos
  antes tolerados passam a ser rejeitados. Sobrescrever definição diferente exige
  opção explícita. APIs históricas criar/create/linguagem/language permanecem.

## Segurança e limitações conhecidas

Não há promessa de segurança absoluta. Redaction usa campos/padrões conhecidos e
pode deixar passar segredos sem identificação. Não coloque credenciais em logs.
Os testes usam valores sintéticos, SMTP loopback e ADB fixture; nenhum email,
contato WhatsApp ou dispositivo pessoal é utilizado.

Cancelamento e timeout de testes não interrompem à força uma chamada C++/driver
bloqueante. Operações não cooperativas podem atrasar o encerramento; não é seguro
destruir seu AST enquanto executam. O descarte dá 1 segundo para a tarefa
concluir normalmente; depois solicita cancelamento. Após mais 1 segundo sem
conclusão, informa que aguarda uma operação não cooperativa. Timeouts de SQL dependem do mecanismo do
driver/servidor, não de matar uma thread.

Gravações de linguagem e rotação de log rejeitam traversal, links e arquivos
inesperados. Não foi implementado um filesystem transacional resistente a toda
corrida de outro processo com os mesmos privilégios, nem garantia contra perda
de energia entre rename e atualização do índice. Backups órfãos podem exigir
inspeção manual; arquivos desconhecidos são preservados.

Consulta/controle de hardware real, SMTP TLS com provedor externo e drivers
MySQL/MariaDB/SQL Server não foram declarados validados. Uma fixture ADB valida
o protocolo e parsing, não substitui uma certificação de aparelhos Android.

## Testes e entrega

- Build e link Windows Release: **aprovados**, `build-12.log`.
- Regressões novas: **41 cenários de integração Python aprovados**, incluindo
  transferência entre workers, cancelamento, isolamento de testes, commit
  recusado e rollback. CTest focado: 4/4 alvos aprovados (`shutdown-regression.log`), incluindo os
  testes anteriores de duração de vida e a tarefa curta concluída no shutdown.
- C++ nativo: **227 verificações aprovadas**, incluindo concorrência de tarefas,
  vários waiters, limite do pool e escrita concorrente de 120 logs completos.
- PostgreSQL/libpq real: **aprovado**, `postgresql-real.log`, execução
  `artifacts/packages/postgresql/runs/6a6e82c8e2f94c39b46eaf3741caf3ae`.
  Verificados int64, parâmetros hostis, NULL/BYTEA vazio e binário, transações,
  falha de commit, timeout SQLSTATE 57014 e aplicação empacotada com provider.
  O servidor temporário foi encerrado normalmente no finally.
- VS Code: `npm run compile`, `npm test` e testes do provider contextual novos
  **aprovados** (`editor-compile-final.log`, `editor-tests-final.log`, `editor-part78.log`).
- VSIX 3.2.0: **empacotado**, `vscode-extension/dist/jlscripter-3.2.0.vsix`.
- Primeira suíte geral: 151/152 aprovados. O teste anterior de shutdown mostrou
  que cancelar imediatamente no destrutor descartava uma tarefa válida de 50 ms.
  Corrigido com prazo de conclusão normal antes de cancelar e avisos para bloqueio
  não cooperativo; o teste anterior e uma regressão nova passaram, sem relaxar
  asserções nem mudar o resultado esperado. Segunda suíte geral: **151/152 aprovados**,
  `ctest-final.log`. A falha restante foi uma corrida no helper visual: ele
  encontrou a janela antes de seus controles terminarem de montar. O helper
  `tests/helpers/run_ui_window.ps1` agora aguarda até 4 s pelos mesmos controles,
  sem remover asserções de texto, tamanho, cor, minimizar, maximizar ou fechar.
  O alvo `ui_native_window` passou **10/10 repetições** depois da correção
  (`ui-readiness-regression.log`, 19,47 s).
- Cobertura final consolidada: **152 alvos com aprovação registrada**, sem falha
  funcional conhecida restante nesse conjunto. Isso é a rodada completa mais a
  revalidação do alvo corrigido; **não** foi apresentada como uma terceira rodada
  integral sem falhas. O inventário por alvo está em `verification-summary.json`.
- Build final: **aprovado e sem trabalho pendente**, `build-final.log`.
- Instalação local: **atualizada e verificada**; `installed-hashes.json` confirma
  o mesmo SHA-256 no build, no `bin` do projeto e no runtime instalado:
  `c5b415c273a28f08ddbb3853c09e5cebe3a04af5c0ded7d0221eeda7d84ae4fe`.
- `jls --version`: **JLScript 3.2.0**, `installed-version.log`.
- Runtime instalado: **41/41 cenários aprovados**, `installed-integration.log`.
- Arquivo `.jls` real: **aprovado**, `installed-smoke.jls` / `installed-smoke.log`;
  retorno de função 15, int64 9223372036854775807, resultado de tarefa false
  distinguido de timeout e JSON marcado preservando o inteiro.
- VSIX: **instalado localmente**, `vsix-install.log`; hash do catálogo instalado
  igual ao catálogo do projeto. Nenhum pacote foi publicado no Marketplace nesta auditoria.
- Backup do executável anterior: `pre-part7-8-installed-jls.exe`.

Executável utilizado pela CLI:
`C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe`.
A cópia de build é `D:\JLScripter\build\jls.exe`.
A versão continua 3.2.0, conforme o projeto; a auditoria não mudou o número da versão.

As tentativas intermediárias com falha foram corrigidas: chamada inexistente no
novo teste (`fs.writeText`, corrigida para `fs.write`), alias privado SMTP em
conflito com List, metadados de submódulos/aliases chamáveis e os dois bloqueios
C++ citados acima. Nenhuma opção de aviso foi removida para o build passar.

Comando de build no toolchain Windows existente:

```powershell
$env:PATH = 'C:\msys64\ucrt64\bin;' + $env:PATH
cmake --build build --parallel 4
ctest --test-dir build --output-on-failure
```

Os logs de cada tentativa são mantidos em `artifacts/libraries-part7-8/`.
A suíte PostgreSQL usa initdb/pg_ctl da instalação local, uma porta loopback e
diretório temporário próprios; encerra somente seu servidor no bloco finally.
O teste também verifica empacotamento e carregamento do provider libpq.

ASan/UBSan e TSan **não executados**: os probes deste MinGW falharam no linker
por ausência de `-lasan`, `-lubsan` e `-ltsan`, respectivamente. Evidências em
`sanitizer-asan-ubsan.log` e `sanitizer-tsan.log`. Não há cppcheck/clang-tidy
configurado neste ambiente. Foram mantidos `-Wall -Wextra -Wpedantic -Werror`.
Linux **não executado**: não há ambiente Linux de build configurado; chamar
`wsl --list --quiet` não forneceu uma distribuição utilizável nesta máquina.
A validação Windows não foi apresentada como validação Linux.

Referências de contrato: [SQLite int64](https://www.sqlite.org/c3ref/int64.html),
[SQLite tipos de coluna](https://www.sqlite.org/c3ref/column_blob.html),
[libcurl timeout](https://curl.se/libcurl/c/CURLOPT_TIMEOUT.html) e
[API libpq](https://doxygen.postgresql.org/libpq-fe_8h.html).
