# JLScript Module Infrastructure V1

## Usar um registro local

Compile o runtime local com Native Build e use o binário da raiz do projeto. O exemplo cria o índice junto do ZIP, pois o caminho do artefato no índice é relativo.

```powershell
$jls = (Resolve-Path .\build\jls.exe).Path
New-Item -ItemType Directory -Force .\artifacts\local-registry | Out-Null
& $jls module pack libs/official/core artifacts/local-registry/core.zip |
    Set-Content -Encoding utf8 artifacts/local-registry/index.json
```

No projeto consumidor, rode `jls install @jls/core --registry <caminho-do-index.json> --yes` com o mesmo executável. A CLI verifica o SHA-256 e instala em `jls_module/@jls/core`. Depois, rode este arquivo com `jls run app.jls`.

```jls
import "@jls/core" como core;

mostrar(core.entre(5, 1, 10));
mostrar(core.preferir(null, "padrão"));
```

Para um índice com vários pacotes, reúna as entradas retornadas por cada `module pack` no array `packages` de um único índice com `schemaVersion: 1`. O caso automatizado `test_official_components_modify_a_real_window_model` executa esse fluxo para `@jls/core`, `@jls/style` e `@jls/components`.

## Contrato

- `package.json` do módulo descreve nome, versão, compatibilidade de runtime, entrada, dependências e subcaminhos públicos. As chaves `main` e `engines.jlscript` são normalizadas para o contrato usado pelo registro e pelo lockfile.
- `exports` relaciona `.` e `./nome` às fontes publicadas. Use alias em imports com namespace, por exemplo `import "@local/modulo/efeitos" as fx;`. Cada fonte inicializa uma vez por contexto. Identificadores que começam com `_` são privados no carregador atual.
- No consumidor, o `jls.json` existente tem prioridade. O gerenciador também lê `dependencies` de um `package.json` reconhecido como projeto JLScript por `engines.jlscript` ou por sua seção `jlscript`.
- `jls.lock` registra versões resolvidas, dependências, SHA-256 do pacote e hashes individuais dos arquivos. `.jlb` mantém o contrato atual para bindings de bibliotecas nativas.
- Novos pacotes com namespace ficam em `jls_module/`. Pacotes legados, incluindo drivers, continuam em `.jls/packages/`. Ambos usam o mesmo lockfile e a mesma transação. O gerenciador preserva um diretório `jls_module/` existente sem marcador de propriedade.
- `module pack` trabalha com módulo puro, valida o manifesto e analisa as fontes JLScript sem executá-las. O destino do ZIP fica fora da árvore do módulo. A instalação verifica caminhos, integridade e formatos, e não roda scripts de instalação.
- Um import executa a fonte JLScript do pacote no runtime. O namespace separa declarações e não isola código de terceiros das permissões concedidas ao processo.

## Comandos e biblioteca

| Comando | Uso |
| --- | --- |
| `jls add` e `jls remove` | Aliases de `install` e `uninstall`. Os aliases em português são `adicionar` e `remover`. |
| `jls init MeuModulo --module` | Cria `@local/meumodulo` em `MeuModulo/`. |
| `jls module create <@escopo/nome> [diretorio]` | Gera manifesto, fonte e README de módulo puro. |
| `jls module install/remove/update/list/info/search` | Acessa o gerenciador de pacotes. `module update` atualiza dependências do projeto. |
| `jls module validate/resolve/verify/graph/doctor` | Valida fontes, resolve entradas instaladas ou mostra o estado do projeto. |
| `jls module pack <diretorio> <arquivo.zip>` | Gera o pacote e imprime um índice JSON com a entrada local. |
| `jls module cache` | Mostra localização, número de arquivos e bytes do cache. |
| `jls module test` | Usa o runner de `jls test` no diretório atual. |

`modulo` é o alias de `module`. A ajuda detalha as formas de cada comando.

`#module` oferece `criar/create`, `listar/list`, `existe/exists`, `resolver/resolve`, `validar/validate`, `verificar/verify` e `empacotar/pack`. A CLI e a biblioteca usam os mesmos leitores, validadores, empacotador e resolvedor. O catálogo do VS Code é gerado a partir de `src/tooling/package/module_methods.def`, a tabela usada nas assinaturas do runtime.

## Arquivos e migração

| Área | Alteração |
| --- | --- |
| `src/tooling/package/` | Manifestações, paths, validação, cache, transação, CLI e contratos de `#module`. |
| `src/runtime/modules/` e `src/runtime/interpreter/imports.cpp` | Consulta ao lockfile, subcaminhos públicos, namespace e cache de inicialização. |
| `src/application/cli/` e `src/std/test/` | Comandos, descoberta da suíte oficial, relatórios JSON e Markdown, `caso/case`, `aproximado/approximate` e `lancaErro`. |
| `src/tooling/build/`, `src/compiler/` e gerador WASM | Cópia de dependências verificadas para Windows e diagnósticos dos alvos que ainda não incorporam pacotes. |
| `vscode-extension/language/` | Leitura do lockfile, sugestão de módulos e exportações, diagnósticos e navegação para a fonte. |
| `tests_oficioal/` | Fontes de teste migradas de `tests/` mantendo os caminhos internos. Scripts, workflows e listas de testes passaram a apontar para a nova raiz. A coleção manual `testes/`, os relatórios em `validation/` e os artefatos locais foram preservados. |
| `libs/official/` | Três módulos iniciais testados, com manifestos, implementação e exemplos nos READMEs. |

## Compatibilidade e cobertura

O interpretador e o DISC nativo Windows usam a resolução por lockfile. O VS Code oferece análise estática e sugestões para as fontes instaladas. A compilação C++ standalone, o bytecode e o DIST WASM ainda não incorporam pacotes com namespace. O teste do DIST já existente usa WASM real e um ambiente de navegador simulado por Node.

Permanecem pendentes o carregamento de extensões híbridas com ABI versionada, a sintaxe explícita `export func`, a integração de módulos ao Electron, o carregamento de pacotes no compilador web, os demais módulos oficiais e as APIs conceituais adicionais de UI, Style, IA e compilador. A compatibilidade Linux não foi executada nesta máquina.

## Validação local

| Verificação | Resultado |
| --- | --- |
| Linha de base | 22 regressões de pacotes, 25 do núcleo e 14 casos do runner JLScript aprovados antes das alterações. |
| Migração | 422 de 422 arquivos versionados localizados na nova raiz. Seis arquivos locais da suíte também foram preservados na migração. |
| Native Build Windows | `-r build --strict --fast-cache --parallel 2` validou 289 tarefas. A rodada final reaproveitou 284 tarefas e executou zero em 2,52 s. |
| Infraestrutura nova | 9 testes aprovados. Cobrem criação, empacotamento, fixação de versão, imports e subcaminhos, dependências transitivas, reinstalação offline, conteúdo proibido, rollback, uso da UI e execução do DISC nativo. |
| Regressões | 22 testes de pacotes e 25 do núcleo aprovados após a migração. Os 14 casos descobertos por `jls test --all --json` foram aprovados. |
| Editor | As suítes de `vscode-extension` e `vscode-extension-tools` passaram. A validação estática conferiu 78 arquivos JavaScript. |
| Exemplos | 61 exemplos passaram pelo lint real. Quatro já falhavam antes da migração por usarem `#` como comentário e foram corrigidos. |
| Style e WebAssembly | Regressão de Style V3 e teste de integração do DIST/WASM com fragmentos locais aprovados. |

No cenário com três dependências pequenas, uma execução mediu **0,183 s** para instalar, **0,170 s** para recuperar pelo cache sem o registro e **0,078 s** para carregar e executar o programa. Os tempos incluem a inicialização da CLI no Windows.

A suíte completa de binários C++ e as execuções em Linux, Electron e navegador real ficaram fora desta validação. O build local está em `build/jls.exe`.
