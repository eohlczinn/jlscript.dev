# Listas e objetos nativos

Disponiveis no runtime JLScript 3.2.0 sem imports. Literais, callbacks e atribuicoes usam o Parser/AST/Interpreter existentes.

## Compatibilidade de indices

A indexacao oficial e **base zero**: `lista[0]` e o primeiro elemento, `lista[1]` e o segundo. Colchetes, metodos de posicao, resultados de busca e indices recebidos por callbacks usam a mesma regra. Esta correcao substitui o comportamento antigo no qual 0 e 1 indicavam a primeira posicao. Programas que dependiam da base um precisam da [migracao explicita](../migration/zero-based-indices.md).

`fatiar(inicio, fim)` / `slice` e `preencher(valor, inicio, fim)` / `fill` usam inicio incluso e fim exclusivo. `tamanho` e permitido como limite final ou posicao de insercao; nao e uma posicao valida para leitura/escrita. Indices negativos, fracionarios, nao numericos e acima do intervalo geram `JL013 / ListIndexError`.

```jls
va valores = [10, 20, 30]
valores[0] = 100
mostrar(valores[0]) // 100
mostrar(valores[1]) // 20: segunda posicao

va usuario = {nome: "Lucas", idade: 19}
usuario.nome = "Pedro"
usuario["nome"] = "Lucas"
```

## Callbacks reais

```jls
va numeros = [1, 2, 3, 4]
va dobros = numeros.mapear(func(n) { retorne n * 2 })
va pares = numeros.filter(func(n) { return n % 2 == 0 })
va soma = numeros.reduzir(func(total, n) { retorne total + n }, 0)
mostrar(dobros)
mostrar(pares)
mostrar(soma)
```

Listas oferecem `(valor, indice, lista)`; reduce oferece `(acumulador, valor, indice, lista)`. O callback pode declarar apenas os primeiros parametros que utilizar. Parametros obrigatorios adicionais sem valor continuam gerando erro. Objetos usam `(valor, chave)`; `mapearChaves` usa `(chave, valor)`. A iteracao usa um snapshot da estrutura para que adicionar/remover elementos dentro de callbacks nao invalide iteradores C++.

`ordenarPor(func)` e um seletor de chave, nao um comparador de dois argumentos. A chave e calculada uma vez por elemento; a ordenacao e estavel. Ordenacao aceita somente numeros finitos ou textos de um mesmo tipo. Operacoes numericas rejeitam strings, booleanos e resultados nao finitos.

## Mutacao, copias e congelamento

- `mapear`, `filtrar`, `fatiar`, `unicos`, `duplicados`, operacoes de conjuntos, `selecionar` e `omitir` criam novas estruturas.
- `copiar` / `copy` e `clonar` / `clone` sao superficiais: listas e objetos internos permanecem compartilhados intencionalmente.
- `clonarProfundo` / `deepClone` copia recursivamente listas e objetos internos. Outros valores, incluindo funcoes e recursos nativos, mantem a semantica existente de Value; nao representam clones de dispositivos, conexoes ou closures.
- `mesclar` / `merge` e `atualizar` / `update` alteram a instancia; as propriedades recebidas prevalecem. `mesclarProfundo` combina objetos recursivamente; listas sao substituidas, e ambos os grafos de colecoes sao copiados antes do commit.
- `congelar` / `freeze` e `somenteLeitura` / `readOnly` congelam **a mesma instancia**, superficialmente. Metodos, atribuicao por ponto e colchetes respeitam o congelamento. Descendentes permanecem mutaveis. Copias retornam objetos mutaveis.
- Escritas que criariam ciclos de listas/objetos sao recusadas. Clone/merge/JSON tem limite de 128 niveis. Formatacao tambem e limitada para proteger contra ciclos recebidos de modulos nativos.
- O modelo legado de alocacao de List/Object com ponteiros do runtime foi mantido. Esta tarefa nao introduz um coletor de lixo; sessoes prolongadas com muitas alocacoes ainda precisam dessa evolucao de ownership.

`remover(valor)` remove a primeira ocorrencia e retorna booleano. `removerEm(indice)` retorna null; `retirar([indice])` e `retirarInicio()` retornam o valor removido. Consultas `encontrar` e `encontrarChave` retornam null quando nada e encontrado; consultas de indice retornam -1. `primeiro`, `ultimo`, `retirar`, `retirarInicio`, `aleatorio`, `media`, `minimo` e `maximo` geram erro em listas vazias. A soma vazia e 0; every/todos vazio e true; some/algum vazio e false.

`achatar()` remove um nivel; `achatar(0)` copia superficialmente. `compactar` remove null, sem retorno, false, numero zero e texto vazio. `paraObjeto` exige pares `[chaveDeTexto, valor]`; chaves repetidas usam o ultimo valor. `paraTexto()` usa virgula por padrao. `igual` faz comparacao estrutural; o operador `==` mantem a semantica anterior de identidade para colecoes.

Objetos preservam ordem de insercao. `renomear` preserva a posicao e rejeita colisao com outra chave. `obter` sem padrao gera ObjectKeyError se a chave estiver ausente. `mapear` e `mapearValores` transformam valores; `mapearChaves` transforma nomes e usa a ultima ocorrencia em colisoes. `paraLista`, `itens` e `entradas` retornam pares de chave e valor.

Caminhos sao propriedades separadas por ponto, sem segmentos vazios, com ate 4096 bytes e 128 segmentos. `definirCaminho` cria objetos ausentes e rejeita intermediarios escalares; `removerCaminho` retorna false se o caminho nao existir. Para nomes contendo ponto literal, use colchetes diretamente. Caminhos nao indexam listas.

`paraJson` gera JSON com escape correto de caracteres de controle e rejeita ciclos, funcoes, modulos, valores nao finitos e recursos nativos sem contrato de serializacao. Erros estruturados usam JL004 (tipo/callback/congelamento) e JL013 (argumentos/indices/chaves/caminhos).

## Contratos e aliases

A fonte unica e `src/runtime/collections/collection_methods.def`. Cada linha define receptor, operacao, nome PT, alias EN, aridade, mutabilidade, retorno, parametros e documentacao. A dispatch C++ usa essa tabela; VS Code/hover e snapshot do REPL sao gerados dela. Nao ha implementacoes PT/EN separadas.

### Listas

| PT-BR | English | Argumentos | Altera instancia | Retorno |
|---|---|---|---|---|
| `tamanho` | `length` | 0..0 | nao | number |
| `vazia` | `empty` | 0..0 | nao | boolean |
| `adicionar` | `append` | 1..1 | sim | null |
| `adicionarInicio` | `prepend` | 1..1 | sim | null |
| `estender` | `extend` | 1..1 | sim | null |
| `inserir` | `insert` | 2..2 | sim | null |
| `remover` | `remove` | 1..1 | sim | boolean |
| `removerEm` | `removeAt` | 1..1 | sim | null |
| `retirar` | `pop` | 0..1 | sim | any |
| `retirarInicio` | `shift` | 0..0 | sim | any |
| `limpar` | `clear` | 0..0 | sim | null |
| `contem` | `contains` | 1..1 | nao | boolean |
| `indiceDe` | `indexOf` | 1..1 | nao | number |
| `ultimoIndiceDe` | `lastIndexOf` | 1..1 | nao | number |
| `contar` | `count` | 1..1 | nao | number |
| `primeiro` | `first` | 0..0 | nao | any |
| `ultimo` | `last` | 0..0 | nao | any |
| `pegar` | `get` | 1..1 | nao | any |
| `definir` | `set` | 2..2 | sim | any |
| `fatiar` | `slice` | 2..2 | nao | list |
| `copiar` | `copy` | 0..0 | nao | list |
| `inverter` | `reverse` | 0..0 | sim | null |
| `ordenar` | `sort` | 0..0 | sim | null |
| `ordenarPor` | `sortBy` | 1..1 | sim | null |
| `embaralhar` | `shuffle` | 0..0 | sim | null |
| `juntar` | `join` | 1..1 | nao | string |
| `mapear` | `map` | 1..1 | nao | list |
| `filtrar` | `filter` | 1..1 | nao | list |
| `reduzir` | `reduce` | 1..2 | nao | any |
| `encontrar` | `find` | 1..1 | nao | any |
| `encontrarIndice` | `findIndex` | 1..1 | nao | number |
| `algum` | `some` | 1..1 | nao | boolean |
| `todos` | `every` | 1..1 | nao | boolean |
| `paraCada` | `forEach` | 1..1 | nao | null |
| `unicos` | `unique` | 0..0 | nao | list |
| `duplicados` | `duplicates` | 0..0 | nao | list |
| `achatar` | `flatten` | 0..1 | nao | list |
| `compactar` | `compact` | 0..0 | nao | list |
| `agruparPor` | `groupBy` | 1..1 | nao | object |
| `particionar` | `chunk` | 1..1 | nao | list |
| `intersecao` | `intersection` | 1..1 | nao | list |
| `uniao` | `union` | 1..1 | nao | list |
| `diferenca` | `difference` | 1..1 | nao | list |
| `soma` | `sum` | 0..0 | nao | number |
| `media` | `average` | 0..0 | nao | number |
| `minimo` | `min` | 0..0 | nao | number |
| `maximo` | `max` | 0..0 | nao | number |
| `aleatorio` | `random` | 0..0 | nao | any |
| `trocar` | `swap` | 2..2 | sim | null |
| `preencher` | `fill` | 1..3 | sim | null |
| `igual` | `equals` | 1..1 | nao | boolean |
| `paraObjeto` | `toObject` | 0..0 | nao | object |
| `paraTexto` | `toString` | 0..1 | nao | string |

### Objetos

| PT-BR | English | Argumentos | Altera instancia | Retorno |
|---|---|---|---|---|
| `tamanho` | `size` | 0..0 | nao | number |
| `vazio` | `empty` | 0..0 | nao | boolean |
| `tem` | `has` | 1..1 | nao | boolean |
| `obter` | `get` | 1..2 | nao | any |
| `definir` | `set` | 2..2 | sim | any |
| `remover` | `remove` | 1..1 | sim | boolean |
| `limpar` | `clear` | 0..0 | sim | null |
| `chaves` | `keys` | 0..0 | nao | list |
| `valores` | `values` | 0..0 | nao | list |
| `itens` | `items` | 0..0 | nao | list |
| `entradas` | `entries` | 0..0 | nao | list |
| `copiar` | `copy` | 0..0 | nao | object |
| `clonar` | `clone` | 0..0 | nao | object |
| `mesclar` | `merge` | 1..1 | sim | object |
| `atualizar` | `update` | 1..1 | sim | object |
| `contemValor` | `containsValue` | 1..1 | nao | boolean |
| `encontrarChave` | `findKey` | 1..1 | nao | any |
| `selecionar` | `pick` | 1..1 | nao | object |
| `omitir` | `omit` | 1..1 | nao | object |
| `renomear` | `rename` | 2..2 | sim | object |
| `mapear` | `map` | 1..1 | nao | object |
| `mapearValores` | `mapValues` | 1..1 | nao | object |
| `mapearChaves` | `mapKeys` | 1..1 | nao | object |
| `filtrar` | `filter` | 1..1 | nao | object |
| `paraLista` | `toList` | 0..0 | nao | list |
| `paraJson` | `toJson` | 0..0 | nao | string |
| `igual` | `equals` | 1..1 | nao | boolean |
| `congelar` | `freeze` | 0..0 | sim | object |
| `congelado` | `isFrozen` | 0..0 | nao | boolean |
| `somenteLeitura` | `readOnly` | 0..0 | sim | object |
| `temTodos` | `hasAll` | 1..1 | nao | boolean |
| `temAlgum` | `hasAny` | 1..1 | nao | boolean |
| `obterCaminho` | `getPath` | 1..1 | nao | any |
| `definirCaminho` | `setPath` | 2..2 | sim | any |
| `removerCaminho` | `removePath` | 1..1 | sim | boolean |
| `mesclarProfundo` | `deepMerge` | 1..1 | sim | object |
| `clonarProfundo` | `deepClone` | 0..0 | nao | object |

## Validacao e escopo

As colecoes produzidas por copia, transformacao e agrupamento retêm seu
proprietario no `Value`; aliases mantêm os dados vivos até a última referência.
Operacoes em lote preparam os dados antes de modificar o receptor. O teste
`runtime_collections_transaction_unit` injeta falhas de alocacao C++ em cada
etapa dos oito mutadores auditados e verifica que a lista original permanece
inalterada. Ele nao simula falta de memoria global nem falhas internas do OpenSSL.

Flow reutiliza os mesmos metodos, inclusive com receptor qualificado:

```jls
va destino = [1]
va resultado = 2 >> destino.adicionar(3)
mostrar(resultado) // [1, 2, 3]
mostrar(0 >> destino.fatiar(2)) // [1, 2]
```

Na chamada qualificada, a entrada e o primeiro argumento do metodo. Metodos
modificadores encaminham o receptor; transformacoes encaminham seu resultado.
Chamadas tradicionais mantem seus retornos: `destino.adicionar(4)` retorna null.
Flow V1 exige funcoes sincronas; valores/callbacks assincronos exigem tratamento
explicito antes do pipeline.

Execute `python tests_oficioal/integration/runtime/test_collections.py` ou `ctest --test-dir build -R runtime_collections_integration --output-on-failure`.

Os casos .jls cobrem todos os 53 metodos de lista e 37 de objeto nos dois idiomas (180 casos), mais semantica de copias, callbacks e atribuicoes, e 357 erros tratados. O runner tambem executa erros nao capturados em processos reais e verifica retorno de falha, codigo JL e categoria.

O backend C++ de `jls build` ja nao suportava colecoes dinamicas e continua recusando expressoes nao suportadas; esta expansao pertence ao runtime interpretado, nao e uma promessa de self-hosting completo ou de executavel nativo dessas operacoes. Nenhum recurso do backend foi removido.
