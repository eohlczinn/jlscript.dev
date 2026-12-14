# Organização do código-fonte JLScript

## Objetivo e limite

Esta organização separa as áreas do produto e torna seus caminhos previsíveis.
Ela não modifica a sintaxe PT/EN, as APIs das bibliotecas, as classes do runtime
nem os formatos de arquivos compilados. Mover uma classe não é eliminar uma
dependência: os acoplamentos existentes continuam explícitos e foram testados.

```text
src/
├── main.cpp
├── README.md
├── application/
│   ├── cli/                  CLI, REPL, configuração, console e temas
│   ├── ai/                   integração, descoberta e saída da JLS AI
│   ├── dev/                  build/watch/sincronização do runtime local
│   └── update/               atualização e notificações
├── frontend/
│   ├── lexer/                scanner, tokens, literais, palavras e operadores
│   ├── parser/               declarações, chamadas, expressões e statements
│   └── ast/                  representação e ownership dos nós da linguagem
├── runtime/
│   ├── core/                 Value, Scope, Function, Module, bytes e contratos
│   ├── interpreter/          interpretação e visitors da mesma classe
│   ├── execution/            orquestração da execução de arquivos
│   ├── modules/              resolução, registro e factories oficiais
│   ├── files/                serviço de arquivos compartilhado
│   ├── security/             política de origem e limites do workspace
│   ├── time/                 duração, agendamento e lifecycle dos timers
│   └── concurrency/          componentes de fila/dispatcher existentes
├── compiler/                 bytecode e backend C++ da JLScript
├── std/                      bibliotecas, uma pasta por domínio
│   ├── console/              funções nativas de console
│   ├── time/                 adaptador público tempo/time
│   ├── common/               validação compartilhada dos módulos
│   └── ...                   api, database, fs, UI, style, JSON etc.
├── network/http/
│   ├── client/               cliente HTTP compartilhado
│   └── server/               servidor, protocolo, multipart, request/response
├── platform/                 integração de processos com o sistema
├── tooling/
│   ├── build/                ProjectManifest, ToolchainManager e BuildManager
│   ├── package/              manifesto e gerenciador de pacotes
│   └── language/             LanguageKit e sua linguagem/VM próprias
├── diagnostics/              JLError e erros tipados do runtime
└── selfhost/tools/           source_info.jls
```

## Mapa de movimentação

| Local anterior | Local atual |
| --- | --- |
| `src/cli`, `src/ai`, `src/dev`, `src/update` | `src/application/<área>` |
| `src/lexer` e parser sem AST | `src/frontend/lexer` e `src/frontend/parser` |
| `src/parser/ast.cpp`, `ast.hpp` | `src/frontend/ast/` |
| arquivos diretos de `src/runtime` | `src/runtime/core/` |
| `src/interpreter`, `src/execution`, `src/modules` | `src/runtime/<área>/` |
| `src/std/time/duration.*`, `time_runtime.*` | `src/runtime/time/` |
| `src/std/console.*` | `src/std/console/` |
| `src/api` | `src/network/http/server/` |
| `src/http` | `src/network/http/client/` |
| `src/build`, `src/package`, `src/language` | `src/tooling/<área>/` |
| `src/errors` | `src/diagnostics/` |
| `src/jls/tools` | `src/selfhost/tools/` |

`compiler/`, `platform/`, `runtime/concurrency/` e os domínios já organizados
de `std/` foram mantidos. A pasta vazia `src/tools/`, juntamente com os
contêineres antigos que ficaram vazios, foi preservada em
`archive/scratch/src-layout-original-folders/`.

## Componentes e dependências

- `main.cpp` inicializa o console e delega ao `JlsCli`. A aplicação consome
  frontend, execução, compilador e ferramentas; não há um segundo router CLI.
- `Lexer` produz tokens; `Parser` produz o AST compartilhado. O interpretador
  e os compiladores consomem os mesmos nós em `frontend/ast/`.
- `ExecutionEngine` usa o frontend e o `Interpreter`; os valores, escopos e
  contratos continuam em `runtime/core/`. Os nomes das classes não mudaram.
- `ModuleRegistry` possui os módulos; `official_modules.cpp` é a lista única
  de factories/aliases. Ele consome os adaptadores da biblioteca padrão.
- `runtime/security/PermissionBroker` concentra a autorização por origem e a
  validação de caminhos do workspace. O JLShell e o runtime usam
  `runtime/files/FileService` nas operações de leitura que compartilham.
- `Duration` e `TimeRuntime` são infraestrutura do runtime, usada também pelo
  parser e backend C++. `std/time/` permanece o adaptador público `tempo/time`.
- `HttpClient` e `HttpServer` atendem os consumidores existentes. O servidor
  conserva seus callbacks e a integração com o interpretador; a mudança de
  pasta não anuncia isolamento de HTTP que o código ainda não possua.
- `LanguageKit` tem lexer/parser/VM para linguagens criadas pelo LDK. Isso não
  é duplicação do frontend JLScript a apagar.
- `RuntimeDispatcher` e `TaskQueue` foram preservados. Esta limpeza não afirma
  integração nova deles com todo o runtime principal.

## Includes, build e consumidores

Includes internos são relativos à raiz de fontes:

```cpp
#include "frontend/ast/ast.hpp"
#include "runtime/core/value.hpp"
#include "runtime/time/duration.hpp"
```

O CMake mantém a descoberta recursiva de `.cpp` com `CONFIGURE_DEPENDS`.
O template da versão agora está em `application/cli/jls_version.hpp.in`, e
as fontes explícitas dos cinco executáveis unitários acompanham o layout.
Todos esses targets recebem `src/` no include path. O teste standalone de
concorrência precisa igualmente de `-Isrc`.

Os consumidores atualizados incluem os testes C++, o catálogo e a auditoria
da JLS AI, seu gerador de exemplos, a extração de metadados da extensão e as
referências de documentação. A CLI e o programa `source_info.jls` apontam para
o local novo do self-hosting. Os formatos de imports em programas `.jls`
permanecem inalterados.

## Decomposição e manutenção

O CLI e o interpretador concentram grupos distintos de implementações. Sua
separação mantém as mesmas classes e declarações: cada método pertence a uma
única unidade de compilação, sem duplicar helpers com estado ou criar outra
rota de execução.

A ordem de ownership/destruição no `Interpreter` deve ser preservada:
AST retido, registro de módulos e escopos possuem dependências de lifetime.
Parada de servidores e cancelamento de timers continuam antes do encerramento
do scope. A organização não troca esses contratos.

`ui_renderer.cpp` e `language_kit.cpp` não foram repartidos arbitrariamente.
No renderer, estado, layout e eventos estão acoplados; uma divisão correta
exigiria outra refatoração com testes específicos de UI. No LDK, a implementação
é um subsistema próprio. Fazer arquivos menores sem resolver esses contratos
não seria uma melhoria segura nesta tarefa.

Antes de adicionar fontes novas, reutilize o domínio existente. Não crie outra
árvore `src` de teste, não copie implementações de bibliotecas e não introduza
uma segunda lista de factories. Alterações nos nomes/caminhos de headers
privados requerem atualização de consumidores C++ e de metadados.

## Preservação

Antes dos movimentos, as 252 fontes atuais foram copiadas e verificadas por
SHA256 em `archive/sources/pre-src-layout-20261004-212209/`.
O primeiro lote moveu 136 arquivos, normalizou 546 includes e corrigiu duas
referências ao caminho do self-hosting. A verificação preservou o conteúdo
fora desses includes/caminhos em todas as 252 fontes.

Manifesto: `artifacts/organization/src/source-relocation.json`. A decomposição
posterior do CLI/interpretador tem evidência separada; o manifesto inicial não
é usado para afirmar que arquivos divididos mantêm o mesmo hash integral.
Nenhum reset, clean, staging ou remoção de funcionalidade faz parte desta
organização. Os caminhos C++ antigos são privados e mudaram; scripts pessoais
que os referenciem precisam acompanhar o mapa acima.

## Validação final e continuidade

A organização inicial compilou/linkou todas as fontes e executou os 88 testes
de regressão selecionados. A CLI foi separada em comandos, suporte e núcleo;
o interpretador em expressões, chamadas, controle de fluxo, imports, UI e núcleo.
Os manifestos `cli-split.json` e `interpreter-split.json` em
`artifacts/organization/src/` comprovam a preservação dos corpos nessa etapa.

Em 07/10/2026, a continuidade autorizou correções funcionais na biblioteca
padrão e no lexer. Esses arquivos agora têm mudanças semânticas intencionais;
o hash da reorganização não é usado para alegar que continuam byte a byte iguais.
O build atual, a CLI instalada, os aliases e a composição binária foram novamente
verificados. Consulte `STDLIB_INTEGRATION_2026-10-07.md` para o relatório atual,
testes, dependências e limites, separados da reorganização inicial.
