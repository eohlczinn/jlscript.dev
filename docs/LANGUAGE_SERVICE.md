# JLScript Language Service — extensão 3.2.0

Atualização validada em 08/10/2026: pacote `3.2.0` instalado e 20 cenários reais
do Extension Host aprovados. Veja [a release local](RELEASE_3_2_0.md).

A versão oficial da extensão acompanha `installer/version.json`. Os campos
de versão do projeto em `vscode-extension/package.json` e `package-lock.json`
estão sincronizados em 3.2.0; compile/lint recusam divergências antes do VSIX.
O catálogo mantém sua versão de schema independente da versão de release.
O manifesto central é lido apenas na validação do checkout, nunca pelo
Extension Host instalado.

## Auditoria

Problemas confirmados: completion resolvia nomes direto no catalogo universal
sem consultar imports; hover anunciava async/promess/await e require sem suporte
no lexer atual; grammar/snippets tinham returne/quebra/classes/for-in/do-while;
profundidade de chaves nao distinguia escopos irmaos; listeners de diagnosticos
nao eram descartados. O runtime em src permanece somente leitura nesta tarefa.

Referencias arquiteturais consultadas: CPython Grammar/python.gram e
InternalDocs/parser.md; VS Code extensions/python package, configuracao e
MagicPython; Pyright completion, autoImporter, definition, hover, signatures,
documentSymbolCollector e symbolIndexer. Usadas para separar responsabilidades,
nao para copiar sintaxe ou implementacao.

## Arvore atual da camada de linguagem

```text
vscode-extension/
  extension.js                 coordenacao de execucao e activation
  language-configuration.json  comportamento visual de pares/comentarios
  syntaxes/jls.tmLanguage.json  cores TextMate
  snippets/jls.json             templates; bibliotecas com prefixo jls-
  language/
    service.js                 registro e descarte dos providers/listeners
    model/
      tokenizer.js             tokens com offsets originais
      parser.js                cache URI/version, escopos, imports e simbolos
      expressions.js           modelo tolerante de expressões e retornos
      imports.js               imports oficiais/listas/aliases e arquivos .jls
      source-index.js          índice incremental de arquivos do workspace
      resolution.js            resolucao compartilhada de simbolos/membros
    context/
      completion-context.js    declaração, expressão e estruturas permitidas
      member-context.js        receivers tokenizados, incluindo chamadas/índices
      call-context.js          contexto de chamada e argumento ativo
    providers/
      completion.js            membros condicionados a import/alias/escopo
      hover.js                 simbolos locais e membros resolvidos
      local-providers.js       assinatura/definicao/simbolos/referencias/rename
      diagnostics.js           modulos desconhecidos e membros catalogados
      semantic.js              tokens semânticos conforme o tema
      presentation.js          assinaturas e prévias Markdown com código jls
    registry/
      library-registry.js      registro único de metadata público imutável
      api-tree.js              facade de compatibilidade, sem catálogo paralelo
  generated/library-metadata.json
  scripts/generate-library-metadata.js
  scripts/check.js
  dist/                        pacotes VSIX gerados por npm run package
  tests/
    contextual-language.test.js
    metadata.test.js
    model.test.js
    visual.test.js
    host/index.js              testes na API real do VS Code
    host/workspace/            fixtures próprias, sem editar o projeto do usuário
    run-extension-host.ps1
```

Os providers usam o modelo e os contextos compartilhados, e o registro consome
apenas o snapshot público gerado. A reorganização preserva os 18 arquivos da
camada de linguagem e suas interfaces; `service.js` continua sendo o ponto de
ativação. Não há catálogo duplicado, nem novo parser no runtime.

O cache usa URI, versão, texto e epoch do índice. Open/change/save/close,
watchers e mudanças de pastas invalidam os modelos relevantes. Diagnósticos têm
debounce de 120 ms; completion lê o estado atual, sem esperar esse debounce.
Não há parse do workspace inteiro por tecla, leitura de src em runtime ou spawn
do jls por completion. O índice ignora build/dist/node_modules/.git/.jls-cache/archive/artifacts,
com limites de arquivos/tamanho; documentos abertos prevalecem sobre disco.

Alias substitui o nome original. Shadowing vale entre variáveis, funções e
imports, e a resolução usa identidade da declaração, não replace textual.
Escopos seguem o runtime: função/catch criam Scope; if/while/for/blocos não
criam uma Scope separada. Imports de arquivos executam no escopo atual no core;
o editor projeta seus símbolos sem executar o arquivo.

## Estado e limites

Implementado: imports oficiais/listas/aliases, imports locais .jls, completion
contextual, escopos/símbolos, hover e assinatura, definition/document/workspace
symbols, referências, rename conservador, inferência de literais/objetos/listas,
retornos de funções do usuário e interfaces nativas conhecidas, parâmetros de
callbacks nativos conhecidos, semantic tokens, configurações e logs opcionais.
O ID oficial é jls; os providers ainda aceitam o ID jlscript legado.

Apresentação: `va` mostra template e exemplo em bloco Markdown `jls`. Após
`va ` / `let name`, não oferece comandos no lugar de um novo nome. Após `=`,
filtra estruturas de statement. `api.` não mostra globals nem templates.
Keywords respeitam o prefixo e os templates PT/EN não misturam estruturas.
Os 56 templates ficam em snippets/jls.json e são emitidos pelo provider; não há
um segundo provider global do VS Code contribuindo os mesmos snippets. Templates
de bibliotecas só aparecem mediante prefixo explícito `jls-`.

Limites honestos: parser do editor é tolerante/parcial, não substitui o parser
oficial. Não há análise de fluxo/tipos completa nem um subprocesso LSP; este é
um language service em processo no Extension Host. Tipos dinâmicos e assinaturas
sem prova no source ficam desconhecidos (`…`), sem inventar parâmetros ou erros.
Rename recusa APIs/imports e colisões; named labels, propriedades e strings não
são referências da variável homônima. Não há descoberta automática de pacotes
externos, nem promessa de paridade integral com Pyright.

## Manutencao

O gerador lê official_modules.cpp, lexer/keywords.cpp, runtime/builtin.cpp e
interfaces registradas em src/std, produzindo nomes/aliases, parâmetros conhecidos,
tipos de retorno/propriedades, documentação pública e localização de origem.
O snapshot contém 28 imports, 42 keywords, 24 builtins e 25 interfaces de objetos.
time/tempo/system são globals reais, não imports inventados. Não contém corpos
C++ nem código interno. Production só carrega generated/library-metadata.json;
scripts/tests/src/node_modules não são distribuídos no VSIX.

Biblioteca nova: confirme o registro oficial/interface no core, execute
`npm run generate:metadata`, confira o diff público e adicione regressão em
metadata.test.js/model.test.js. Helpers não extraíveis precisam de anotação
pública explícita no gerador, sustentada pelo source, sem catálogo paralelo.
`node scripts/generate-library-metadata.js --check` detecta snapshot desatualizado.

Keyword nova: confirme lexer/parser; o gerador atualiza o registro. Atualize
grammar e snippet só quando a estrutura for real; adicione regressão PT/EN e
validação `jls lint`. Grammar é apenas lexical/visual, não a fonte da semântica.
Snippets são templates; apresentação/filtragem fica nos providers/contextos.

O service registra os providers uma vez, descarta listeners/watchers/timers e
respeita cancelamento. Configurações: jls.intellisense.enabled,
jls.diagnostics.enabled, jls.semanticHighlighting.enabled, jls.trace.server
(off/verbose). Output `JLScript Language Server` é silencioso normalmente;
verbose registra parsing, invalidação e requisições. Erros de provider são logs,
não mensagens genéricas repetidas no editor. Execução normal/JLS AI não mudou.

## Validacao

Comandos:

```powershell
npm install --ignore-scripts --no-audit --no-fund
npm run compile
npm run lint
npm test
powershell -NoProfile -ExecutionPolicy Bypass -File tests/run-extension-host.ps1
npm run package
code --install-extension .\dist\jlscripter-3.2.0.vsix --force
```

Nesta atualização, `npm test` em 07/10/2026 passou nos 14 grupos, incluindo
56 templates expandidos/verificados pelo parser real. Isso não certifica novos
recursos do prompt mestre nem substitui teste do VSIX instalado; evidências
anteriores abaixo conservam suas datas e versões originais.

Validação histórica em 04/10/2026, extensão 2.4.0: compile/lint PASS (38 JS e JSON); npm test PASS,
14 grupos, incluindo 53 snippets expandidos/verificados pelo parser real
build/jls.exe lint; Extension Host real do VS Code 1.140.0 PASS, 17 cenários,
incluindo namespaces separados, troca/remoção de imports, alias, declaração e
prévia formatada, SQLite, hover/signature/definition/references/rename, imports
locais, workspace symbols, diagnósticos/semantic tokens e configurações.
Relatório: tests_oficioal/editor/artifacts/extension-host.json.

O runner usa perfil isolado, normaliza CRLF nos assertions e aguarda a atualização
TextDocument via RPC. MarkdownString deve ser verificado por `.value`, não por
JSON.stringify (getters não enumeráveis). Falhas do launcher/teste têm relatório
exclusivo por execução; não aceita um PASS antigo. Os testes não executam o
código do usuário. A ponte JLS AI foi testada contra o runtime instalado em
AppData e não afirma atualização desse runtime.

Validação visual manual ainda não confirmada: o helper Computer Use retornou
`FrameArrived timed out` / `window capture timed out` em duas tentativas. Não
houve digitação, descarte nem sobrescrita do server.jls não salvo do usuário.
Teste no Extension Host valida a API integrada, não substitui inspeção visual.

Pacote histórico 2.4.0: dist/jlscripter-2.4.0.vsix, 37 entradas, sem C++/src/scripts/tests/node_modules.
35 arquivos de extensão conferidos por SHA256 contra o checkout; instalado em
`C:\Users\WIN 10 PRO\.vscode\extensions\eohlczin.jlscripter-2.4.0`, com 34
arquivos idênticos por SHA256. O package.json instalado mantém o manifesto do
pacote e recebe somente `__metadata` acrescentado pelo VS Code. Os cinco VSIXs
anteriores ficam em `vscode-extension/dist/archive`, com nomes e hashes
preservados. O pacote ativo contém os 18 módulos da nova organização e não
contém cópias nos caminhos antigos. A janela
do usuário precisa de `Developer: Reload Window` para trocar o Extension Host
já carregado. Não foi recarregada automaticamente por haver documento não salvo
e falha na captura visual. Para validar o pacote instalado no host isolado,
o runner aceita `-DevelopmentPath` apontando para essa pasta instalada.
Os mesmos 17 cenários também passaram carregando diretamente a pasta instalada,
sem depender do código-fonte da extensão para fornecer os providers. O relatório
final registra esse extensionPath instalado.

Aviso de empacotamento remanescente: falta LICENSE dedicado na extensão;
manifest legado diz MIT, enquanto LICENSE na raiz é Apache-2.0. Não foi alterada
essa decisão de licenciamento como parte da refatoração de IntelliSense.
