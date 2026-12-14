# JLScript Collections V2 — diagnóstico e contrato

Estado: operações implementadas e exercitadas pelo interpretador C++ real. Versão do runtime preservada em 3.2.0.

## Auditoria e compatibilidade

A implementação existente estava em `src/runtime/collections/`, com despacho em `collection_methods.cpp`, algoritmos em `list_methods.cpp` e `object_methods.cpp`, catálogo em `collection_methods.def`, referências em `runtime/core/value.*` e proteção em `runtime/core/object.*`. Lexer, parser e AST já suportavam as listas de pares e não precisaram de uma nova gramática para Collections V2. O Flow reutiliza `Collections::find/call`.

Listas já tinham adicionar, estender, inserir, remover, remoção por índice, pop/shift, concatenação por operações de conjunto, slice, map/filter/reduce/find, ordenação, flatten e cópias. Objetos já tinham atualizar, mesclar, mesclarProfundo, definir, remover, cópias e congelamento superficial.

**Nesta árvore, `mesclar/merge` e `mesclarProfundo/deepMerge` já alteravam a instância.** Isso foi confirmado no código e nos testes anteriores. Esse contrato foi preservado; `copiar/copy`, `clonar/clone`, `clonarProfundo/deepClone`, map/filter e seleção continuam devolvendo estruturas novas. `concat` agora é a concatenação explícita de listas, distinta da união sem duplicatas.

## Métodos modificados e adicionados

| Método PT / EN | Argumentos | Retorno tradicional | Mutação |
|---|---|---|---|
| adicionar / append | valor, ...valores | null | Sim |
| adicionarInicio / prepend | valor, ...valores | null | Sim |
| inserir / insert | índice, valor, ...valores | null | Sim |
| remover / remove (lista) | valor, ...valores | boolean: removeu algum | Sim |
| removerEm / removeAt | índice, ...índices | null | Sim |
| substituirEm / splice | início, quantidade, ...valores | lista dos removidos | Sim |
| atualizarEm / updateAt | lista de pares [índice, valor] | null | Sim |
| removerTodos / removeAll | valor | quantidade removida | Sim |
| concatenar / concat | lista, ...listas | nova lista | Não |
| mapearAchatar / flatMap | callback | nova lista | Não |
| remover / remove (objeto) | chave, ...chaves | boolean: alguma existia | Sim |
| atualizar / update (objeto) | objeto | mesma instância | Sim; preservado |

`removerUltimo` e `removerPrimeiro` são aliases dos métodos existentes `retirar/pop` e `retirarInicio/shift`. Também foram registrados `at` para `pegar/get` e `includes` para `contem/contains`. Nenhum algoritmo de alias foi duplicado.

## Regras e limites

- Índices base zero, inteiros de 0 a 2147483647. Negativos, frações, strings e posições fora da lista são rejeitados.
- Inserção e splice aceitam início igual ao tamanho. A quantidade do splice é não negativa e limitada ao trecho restante. Pode inserir sem remover e remover sem inserir.
- Remover por valor usa a igualdade estrutural oficial e retira uma primeira ocorrência por argumento, em ordem.
- `removerEm` usa as posições originais e deduplica índices antes da remoção em ordem decrescente.
- `atualizarEm` recebe uma lista de pares, não um objeto com chaves numéricas. Pares repetidos: o último valor vence. Todo o lote, inclusive os pares sobrescritos, é validado.
- Métodos variádicos aceitam até 65536 argumentos; atualizarEm até 65536 pares.
- Adicionar uma lista não a expande; use estender/extend para isso.
- Valores internos preservam referências. Atualizações e remoções em lote validam antes do commit e rejeitam ciclos. Objetos congelados continuam protegidos.
- O congelamento atual é superficial e pertence a objetos; não foi inventado congelamento de listas ou proteção individual de propriedades.

## Flow e custo de transação

Chamadas tradicionais mantêm seus retornos. Somente o adaptador de métodos modificadores em `>>` encaminha a **mesma instância**. Assim, o pipeline de splice encaminha a lista modificada, enquanto `lista.splice(...)` devolve os removidos.

Há buffers internos temporários para garantir atomicidade sob validação/alocação; eles não substituem a identidade do receptor nem clonam seus elementos. Isso custa memória O(n) nas operações em lote. Métodos não modificadores, como concat/filter, devolvem novas listas explicitamente. Cada argumento, etapa e callback é avaliado uma vez conforme seu contrato.

## Diagnósticos

Preservados os códigos públicos existentes: JL013 para argumentos/índices inválidos, JL004 para tipos, ciclos e objetos congelados. Mensagens distinguem ListIndexError, CollectionSpliceError, CollectionUpdateError, ObjectKeyError e FrozenObjectError; o erro informa método e índice/tamanho quando aplicável. Não foi introduzido um renderizador paralelo nem alterada a saída de mostrar(). Duplicatas válidas seguem as políticas acima, sem erro artificial.

## Arquivos e integração

- `src/runtime/collections/collection_methods.def`: assinaturas e contratos.
- `collection_aliases.def`: novos aliases centralizados.
- `collection_methods.cpp`: resolução compartilhada de aliases.
- `list_methods.cpp`: transações e novos métodos, reutilizando igualdade e flatten.
- `object_methods.cpp`: remoção em lote preservando inclusive normalização de chaves.
- `src/runtime/interpreter/flow.cpp`: adaptador compartilhado, sem algoritmo novo de coleções.
- `vscode-extension/scripts/generate-library-metadata.js`: contratos, argumentos variáveis, aliases, exemplos e erros derivados do registro real.
- `vscode-extension/language/providers/presentation.js`: hover e documentação das assinaturas.
- `vscode-extension/snippets/jls.json`, metadados gerados e gramática: atualizados; testes reais de completion/hover/signature.
- `tests/integration/runtime/test_collections_v2.py`: dez cenários com subprocessos reais, incluindo os seis critérios obrigatórios.
- `tests/e2e/runtime/collections/{lists,errors}.jls`: contratos antigos atualizados para as novas aridades, mantendo validações de erro.
- `tests/editor/{metadata,contextual-language}.test.js`: cobertura do editor.
- `CMakeLists.txt`: suite registrada no CTest.

## Validação

Build completo com GCC/UCRT existente, link e execução de jls.exe. A suíte Collections V2 passou 10/10; Calc passou 12/12 e Flow 16/16 na validação focal. Autocomplete, hover, signature help e 67 snippets validados com o interpretador real na suíte da extensão. Resultado global final e hashes em `artifacts/native-core-flow-v1/`.

Comandos:

```powershell
cmake --build build -j 4
ctest --test-dir build --output-on-failure
python -X utf8 -B tests/integration/runtime/test_collections_v2.py
# na pasta vscode-extension:
npm run compile
npm run lint
npm test
npm run package
```

Exemplo funcional: `examples/collections-v2/operacoes.jls`.

Pendências de Collections V2: nenhuma nos contratos descritos. O Calc Engine completo tem pendências próprias, detalhadas em DIAGNOSTICO_CALC_ENGINE_V1.md. Nenhum código foi publicado.

## Resultado final desta execução

- Build e link completos: `cmake --build build -j 4`, toolchain Windows existente.
- CTest final: **162/162 passaram**, zero falhas (298,74 s).
- Extensão: compile, lint e suíte completa passaram; 69 arquivos JS/JSON e 67 snippets verificados.
- Runtime instalado: JLScript 3.2.0, mesmo SHA-256 do build; as suítes Flow (16), Calc (12) e Collections V2 (10) passaram novamente usando o executável instalado.
- VSIX 3.2.0 instalado localmente; catálogo, providers e snippets instalados conferidos contra o pacote.
- Backup do executável anterior em `backups/collections-v2-20261114-010851`, dentro da instalação do usuário.
- Recarregue a janela do VS Code para ativar os providers atualizados. Nenhuma publicação externa foi realizada.
- Evidência e hashes: `artifacts/native-core-flow-v1/delivery.json`.

## Correção da cópia local em bin/ — 14/11/2026

Foi reproduzido o erro de adicionar vários elementos em `D:/JLScripter/bin/jls.exe`:
a cópia antiga exigia 1..1 argumentos, enquanto build/ e a instalação já aceitavam
vários. O executável anterior foi preservado em artifacts/; bin/jls.exe e suas
DLLs foram sincronizados com o build validado. As três cópias agora têm o mesmo
SHA-256, conferido também pelo `jls dev status`. A suíte Collections V2 passou
10/10 novamente usando especificamente bin/jls.exe. Não houve alteração de
algoritmos de listas nem duplicação do mecanismo DevBuild existente. O fluxo
oficial continua sendo `jls dev build`; CMake direto produz apenas o build.
Evidências: `artifacts/native-core-flow-v1/runtime-copies-verified.json` e
`artifacts/native-core-flow-v1/bin-collections-v2-verified.log`.
