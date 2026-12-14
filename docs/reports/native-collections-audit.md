# Auditoria de listas e objetos nativos — JLScript 3.2.0

Data: 30/10/2026. Escopo: fonte local D:/JLScripter, runtime C++17, metodos nativos, atribuicao e ferramentas de linguagem. Sem publicacao de fonte ou VSIX em repositorio/Marketplace nesta tarefa.

## Antes da implementacao

A leitura cobriu List, Object, Value, NativeMethods, Interpreter, Parser, AST, Builtins, compiladores, CMake, biblioteca padrao, catalogo da extensao, REPL e testes existentes. A estrutura de AST ja continha BinaryNode, MemberNode e IndexNode; nao foi necessario criar uma AST paralela.

### Listas

- ✓ Literais `[1, 2]`, leitura com indices historicos a partir de 1.
- ◐ Cinco metodos acessiveis pelo JLScript: tamanho, adicionar, inserir, removerEm e limpar. O programa `artifacts/collections/baseline.jls` confirmou os caminhos reais. Os contratos de validacao ainda eram incompletos: tamanho/limpar aceitavam argumentos extras, indices eram convertidos sem validar o tipo.
- ◐ contem, indiceDe, inverter, ordenar e a remocao do ultimo elemento existiam em C++ mas nao estavam expostos com os contratos solicitados. A ordenacao comparava o campo numero sem validar tipos.
- ○ Demais metodos publicos e aliases EN solicitados.

### Objetos

- ✓ Literal, propriedades em ordem de insercao e leitura por ponto.
- ◐ Helpers internos de leitura/escrita/remoção/tamanho e serializacao em Value; nenhum dos 37 metodos pedidos estava exposto como obj.metodo().
- ○ Atribuicao por ponto/colchetes, callbacks, clones, merge, congelamento e paths publicos.

## Quantidades e status final

| Receptor | Metodos publicos antes (contratos incompletos) | Novos | Existentes corrigidos | Total atual | Aliases EN adicionados |
|---|---:|---:|---:|---:|---:|
| Listas | 5 | 48 | 5 | 53 | 53 |
| Objetos | 0 | 37 | 0 | 37 | 37 |
| Total | 5 | 85 | 5 | 90 | 90 |

Os cinco anteriores foram endurecidos e os metodos internos reutilizados onde aplicavel. Todos os 90 metodos abaixo compilaram, foram executados em JLScript real, tiveram os dois nomes testados e passaram. Sao 180 nomes publicos; 175 nomes novos em relacao aos cinco que estavam expostos.

### LISTAS

| Status | PT-BR | English |
|---|---|---|
| ✓ implementado e verificado | `tamanho` | `length` |
| ✓ implementado e verificado | `vazia` | `empty` |
| ✓ implementado e verificado | `adicionar` | `append` |
| ✓ implementado e verificado | `adicionarInicio` | `prepend` |
| ✓ implementado e verificado | `estender` | `extend` |
| ✓ implementado e verificado | `inserir` | `insert` |
| ✓ implementado e verificado | `remover` | `remove` |
| ✓ implementado e verificado | `removerEm` | `removeAt` |
| ✓ implementado e verificado | `retirar` | `pop` |
| ✓ implementado e verificado | `retirarInicio` | `shift` |
| ✓ implementado e verificado | `limpar` | `clear` |
| ✓ implementado e verificado | `contem` | `contains` |
| ✓ implementado e verificado | `indiceDe` | `indexOf` |
| ✓ implementado e verificado | `ultimoIndiceDe` | `lastIndexOf` |
| ✓ implementado e verificado | `contar` | `count` |
| ✓ implementado e verificado | `primeiro` | `first` |
| ✓ implementado e verificado | `ultimo` | `last` |
| ✓ implementado e verificado | `pegar` | `get` |
| ✓ implementado e verificado | `definir` | `set` |
| ✓ implementado e verificado | `fatiar` | `slice` |
| ✓ implementado e verificado | `copiar` | `copy` |
| ✓ implementado e verificado | `inverter` | `reverse` |
| ✓ implementado e verificado | `ordenar` | `sort` |
| ✓ implementado e verificado | `ordenarPor` | `sortBy` |
| ✓ implementado e verificado | `embaralhar` | `shuffle` |
| ✓ implementado e verificado | `juntar` | `join` |
| ✓ implementado e verificado | `mapear` | `map` |
| ✓ implementado e verificado | `filtrar` | `filter` |
| ✓ implementado e verificado | `reduzir` | `reduce` |
| ✓ implementado e verificado | `encontrar` | `find` |
| ✓ implementado e verificado | `encontrarIndice` | `findIndex` |
| ✓ implementado e verificado | `algum` | `some` |
| ✓ implementado e verificado | `todos` | `every` |
| ✓ implementado e verificado | `paraCada` | `forEach` |
| ✓ implementado e verificado | `unicos` | `unique` |
| ✓ implementado e verificado | `duplicados` | `duplicates` |
| ✓ implementado e verificado | `achatar` | `flatten` |
| ✓ implementado e verificado | `compactar` | `compact` |
| ✓ implementado e verificado | `agruparPor` | `groupBy` |
| ✓ implementado e verificado | `particionar` | `chunk` |
| ✓ implementado e verificado | `intersecao` | `intersection` |
| ✓ implementado e verificado | `uniao` | `union` |
| ✓ implementado e verificado | `diferenca` | `difference` |
| ✓ implementado e verificado | `soma` | `sum` |
| ✓ implementado e verificado | `media` | `average` |
| ✓ implementado e verificado | `minimo` | `min` |
| ✓ implementado e verificado | `maximo` | `max` |
| ✓ implementado e verificado | `aleatorio` | `random` |
| ✓ implementado e verificado | `trocar` | `swap` |
| ✓ implementado e verificado | `preencher` | `fill` |
| ✓ implementado e verificado | `igual` | `equals` |
| ✓ implementado e verificado | `paraObjeto` | `toObject` |
| ✓ implementado e verificado | `paraTexto` | `toString` |

### OBJETOS

| Status | PT-BR | English |
|---|---|---|
| ✓ implementado e verificado | `tamanho` | `size` |
| ✓ implementado e verificado | `vazio` | `empty` |
| ✓ implementado e verificado | `tem` | `has` |
| ✓ implementado e verificado | `obter` | `get` |
| ✓ implementado e verificado | `definir` | `set` |
| ✓ implementado e verificado | `remover` | `remove` |
| ✓ implementado e verificado | `limpar` | `clear` |
| ✓ implementado e verificado | `chaves` | `keys` |
| ✓ implementado e verificado | `valores` | `values` |
| ✓ implementado e verificado | `itens` | `items` |
| ✓ implementado e verificado | `entradas` | `entries` |
| ✓ implementado e verificado | `copiar` | `copy` |
| ✓ implementado e verificado | `clonar` | `clone` |
| ✓ implementado e verificado | `mesclar` | `merge` |
| ✓ implementado e verificado | `atualizar` | `update` |
| ✓ implementado e verificado | `contemValor` | `containsValue` |
| ✓ implementado e verificado | `encontrarChave` | `findKey` |
| ✓ implementado e verificado | `selecionar` | `pick` |
| ✓ implementado e verificado | `omitir` | `omit` |
| ✓ implementado e verificado | `renomear` | `rename` |
| ✓ implementado e verificado | `mapear` | `map` |
| ✓ implementado e verificado | `mapearValores` | `mapValues` |
| ✓ implementado e verificado | `mapearChaves` | `mapKeys` |
| ✓ implementado e verificado | `filtrar` | `filter` |
| ✓ implementado e verificado | `paraLista` | `toList` |
| ✓ implementado e verificado | `paraJson` | `toJson` |
| ✓ implementado e verificado | `igual` | `equals` |
| ✓ implementado e verificado | `congelar` | `freeze` |
| ✓ implementado e verificado | `congelado` | `isFrozen` |
| ✓ implementado e verificado | `somenteLeitura` | `readOnly` |
| ✓ implementado e verificado | `temTodos` | `hasAll` |
| ✓ implementado e verificado | `temAlgum` | `hasAny` |
| ✓ implementado e verificado | `obterCaminho` | `getPath` |
| ✓ implementado e verificado | `definirCaminho` | `setPath` |
| ✓ implementado e verificado | `removerCaminho` | `removePath` |
| ✓ implementado e verificado | `mesclarProfundo` | `deepMerge` |
| ✓ implementado e verificado | `clonarProfundo` | `deepClone` |

## Correcoes e arquitetura

- Um contrato central em collection_methods.def registra nomes, aliases, aridade, mutabilidade, retorno e documentacao. PT e EN selecionam a mesma operacao C++.
- Operacoes ficam em runtime/collections; Object mantem a protecao central de escrita. NativeMethods apenas encaminha e conecta os callbacks reais ao Interpreter existente.
- Atribuicao reutiliza BinaryNode + MemberNode/IndexNode e avalia receptor/indice uma vez, antes do valor. O parser rejeita destinos invalidos.
- Numeros e indices deixam de ser coercoes silenciosas; erros usam JL004/JL013 e categorias ListIndexError, ListTypeError, ObjectKeyError, CallbackError e FrozenObjectError.
- Ordenacao valida previamente numeros finitos/textos homogeneos. sortBy calcula chaves antes de ordenar; nenhum comparador com contrato invalido e passado a std::stable_sort.
- Callbacks iteram snapshots, preservam closures, return/retorne e restauracao de escopo mesmo em erro.
- Object preserva ordem ao renomear e fiscaliza congelamento em definir, atribuir, remover, limpar e substituir. Atribuicao por ponto/indice passa pela mesma protecao.
- Clone profundo isola descendentes List/Object; merge profundo faz commit de uma estrutura preparada e clona os grafos de entrada.
- Escritas que produziriam ciclos sao recusadas; recursao de clone/merge/igualdade/path/formatacao e limitada.
- Value::toJson agora escapa os bytes de controle. Objetos verificam tipos nao serializaveis em paraJson.
- A mesma tabela gera VS Code/hover e catalogo nativo; o REPL tambem consulta os nomes diretamente. Tipos de retorno list/object passam a preservar seus metodos no modelo da extensao.
- CMake registra os novos .cpp pelo GLOB existente e acompanha o arquivo .def como dependencia de metadata. Nao foi adicionada dependencia externa.

## Builds, testes e execucao

Comandos principais, executados em D:/JLScripter com a toolchain MinGW/Ninja ja configurada:

```powershell
C:/msys64/ucrt64/bin/cmake.exe --build build --target jls -j 4
C:/msys64/ucrt64/bin/cmake.exe --build build -j 3
C:/msys64/ucrt64/bin/ctest.exe --test-dir build --output-on-failure --timeout 90 -j 1
python -X utf8 tests/integration/runtime/test_collections.py
```

Resultados:

- Compilacao, link e execucao do jls.exe: sucesso; versao `JLScript 3.2.0`.
- Suite completa CTest: **132/132 aprovados, 0 falhas** (301,66 s). Incluiu runtime, parser, tipos/Value, modulos, API HTTP, UI/style, CLI, REPL, SQLite/PostgreSQL, audio/imagem, seguranca, funcoes e closures.
- Verificacao final apos a ultima compilacao: **4/4 CTest aprovados** (colecoes, autocomplete ConPTY, FunctionSpec e lifetime de closures).
- Todos os 53 metodos de lista e 37 de objeto, PT+EN: **180 casos reais aprovados**.
- Erros capturados no .jls: **357 cenarios aprovados**, incluindo aridade de todos os aliases.
- Runner tambem valida seis categorias de erro nao capturado em processos independentes, com retorno de falha e codigo JL; nenhum crash C++.
- Testes semanticos: atribuicao aninhada, receptor avaliado uma vez, copias, clone profundo, merge, estabilidade da ordenacao, callbacks que mutam a origem, escopo apos excecao, ciclos, intervalos, JSON, vazios e congelamento.
- JLShell/ConPTY: **3 testes aprovados**, incluindo Tab real para adicionarInicio, tamanho, getPath e temTodos.
- Extensao: npm run compile e npm test aprovados; contratos e inferencia List/Object validados. Empacotamento gerou VSIX e instalacao local concluiu.
- Artefato VSIX conferido: 106 nomes de metodos de lista e 74 de objeto, resolver atualizado, sem .cpp/.hpp/.env/.gguf no pacote.
- Executavel instalado recebeu a mesma build; hashes em artifacts/collections/installed-hashes.json. A suite de colecoes e os quatro arquivos .jls foram repetidos no executavel instalado e passaram.

Exemplo real: examples/collections/native_collections.jls.

Saida no executavel instalado:

```text
Scanner, Parser
CLI em JLScript
JLScript
Meu CLI
10
```

Logs completos em artifacts/collections/: ctest-full.log, ctest-final-targeted.log, runtime-final.log, repl-completion.log, extension-tests-final.log e installed-*.log.

## Entrega local

- Build: D:/JLScripter/build/jls.exe.
- Copia de desenvolvimento: D:/JLScripter/bin/jls.exe.
- Instalado: C:/Users/WIN 10 PRO/AppData/Local/Programs/JLScript/bin/jls.exe.
- Pacote: D:/JLScripter/vscode-extension/dist/jlscripter-3.2.0.vsix.
- Uma sessao REPL antiga foi mantida aberta, sem encerrar o processo. O executavel anterior foi preservado com nome jls.pre-collections-*.exe e o novo entrou no caminho jls.exe. Abra uma nova sessao para carregar a nova build; recarregue o VS Code para carregar o novo catalogo.

## Limites e decisoes explicitas

- Compatibilidade: os indices historicos continuam em base 1; **0 e um alias do primeiro elemento**. Nao foi feita uma migracao silenciosa para base 0, que deslocaria os programas existentes. Consulte native-collections.md para intervalos e indices de callbacks.
- Congelamento e somente leitura sao superficiais. copy/clone sao superficiais; deepClone separa descendentes de listas/objetos, mantendo a semantica existente dos demais tipos de Value.
- O modelo legado de alocacao de List/Object com ponteiros foi preservado; nao foi implementado GC. Isso permanece uma limitacao para sessoes de longa duracao com muitas alocacoes.
- O backend C++ de build nativo nao recebeu suporte novo a colecoes dinamicas. Os recursos desta tarefa funcionam no runtime interpretado; isso nao conclui o self-hosting.
- Paths usam apenas propriedades de objetos, com ponto como separador; nomes contendo ponto literal continuam acessiveis por colchetes.
- Nao houve publicacao externa. Durante a primeira regressao, um teste legado da ponte de IA acionou o provedor configurado com uma fixture minima de erro de sintaxe. Nenhum arquivo C++ foi enviado. O teste foi corrigido para usar .env temporario com chave ficticia e upstream HTTP loopback; foi repetido e aprovado. Este incidente nao deve ser descrito como ausencia total de acesso externo durante os testes.

## Arquivos modificados nesta tarefa

- `CMakeLists.txt`
- `src/runtime/core/list.cpp`
- `src/runtime/core/object.hpp`
- `src/runtime/core/object.cpp`
- `src/runtime/core/value.cpp`
- `src/runtime/interpreter/expressions.cpp`
- `src/runtime/interpreter/native_methods.cpp`
- `src/runtime/interpreter/completion.cpp`
- `src/frontend/parser/expressions.cpp`
- `vscode-extension/scripts/generate-library-metadata.js`
- `vscode-extension/generated/library-metadata.json`
- `src/tooling/language/generated/native_completion.hpp`
- `vscode-extension/language/model/resolution.js`
- `vscode-extension/tests/model.test.js`
- `vscode-extension/tests/metadata.test.js`
- `vscode-extension/tests/jlsai-bridge.integration.test.js`
- `tests/integration/runtime/test_completion_windows.py`

## Arquivos criados nesta tarefa

- `src/runtime/collections/collection_methods.hpp`
- `src/runtime/collections/collection_methods.def`
- `src/runtime/collections/collection_methods.cpp`
- `src/runtime/collections/collection_internal.hpp`
- `src/runtime/collections/list_methods.cpp`
- `src/runtime/collections/object_methods.cpp`
- `tests/e2e/runtime/collections/lists.jls`
- `tests/e2e/runtime/collections/objects.jls`
- `tests/e2e/runtime/collections/semantics.jls`
- `tests/e2e/runtime/collections/errors.jls`
- `tests/integration/runtime/test_collections.py`
- `examples/collections/native_collections.jls`
- `docs/language/native-collections.md`
- `docs/reports/native-collections-audit.md`

Arquivos anteriores de outras tarefas foram preservados; esta relacao nao representa todo o status Git do checkout. Nenhum commit/push foi executado.
