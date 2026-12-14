# Auditoria corretiva — Collections V2, Native Core, Flow e Calc

## Contexto e estado inicial

Auditoria executada no checkout atual `D:\JLScripter`, e não sobre uma cópia
antiga do ZIP. Foram registradas **847 entradas pendentes** no Git antes das
alterações em `artifacts/src10-audit/git-status-before.txt`. Não foram usados
reset, limpeza de arquivos do usuário ou publicação de fontes privados.

O build oficial Windows UCRT64/Ninja passou antes das correções. A suíte inicial
passou em **163/163 testes CTest** (545,23 s). Isso não encerrou a auditoria:
as regressões novas abaixo reproduziram lacunas não cobertas por essa suíte.
O `npm test` inicial falhou na divergência do snapshot de metadados.

## CONFIRMADO POR TESTE

### Coleções e índices

| Operação | Contrato confirmado |
| --- | --- |
| `adicionar` / `append` | Um ou vários valores, em ordem, retorno null |
| `adicionarInicio` / `prepend` | Preserva a ordem dos argumentos |
| `remover` / `remove` | Primeira ocorrência de cada argumento; retorna booleano |
| `removerEm` / `removeAt` | Índices originais; repetições removidas uma vez |
| `inserir` / `insert` | Vários valores, incluindo inserção em `tamanho()` |
| `substituirEm` / `splice` | Remove/insere; retorna elementos removidos |
| `atualizarEm` / `updateAt` | Valida todos os pares; último par repetido prevalece |
| `removerTodos` / `removeAll` | Remove todas as ocorrências; retorna quantidade |

Foram exercitados lista vazia, ausências, duplicados, tipos distintos, listas e
objetos aninhados, referências compartilhadas, rejeição de ciclos, aliases,
retornos, cópias e objetos congelados. Colchetes, `pegar`, `definir`, remoção,
inserção, fatiamento e atualização usam base zero; índices negativos,
fracionários e fora do intervalo são rejeitados. Não foi feita uma nova migração
global de índices; a regra atual foi preservada e conferida contra o interpretador.
A migração histórica já está em `docs/migration/zero-based-indices.md`.

O teste C++ isolado `runtime_collections_transaction_unit` injeta `std::bad_alloc`
nas alocações dos oito mutadores acima e verifica a preservação da lista e de sua
identidade. A retenção dos resultados e a liberação após a última referência
também são verificadas. Isso cobre alocações C++ desse processo, não falta de
memória do sistema inteiro nem o alocador interno do OpenSSL.

### Flow, extração e matemática

- Pipeline solicitado retorna `50`; o pipeline de listas retorna
  `[10, 15, 20, 25]`.
- Entrada, receptor qualificado e argumentos executam uma vez e em ordem:
  o teste de efeitos registra `IRA` (input, receiver, argument).
- Funções léxicas, métodos de bibliotecas, callbacks, mutações, transformações,
  erros e interrupção da cadeia são exercitados. Valores e callbacks assíncronos
  continuam recusados explicitamente pelo Flow V1.
- Extração de objeto/lista, função-fonte avaliada uma vez, propriedade ausente,
  duplicados, fonte incompatível, índice ausente, escopos e atomicidade mantêm
  os contratos existentes.
- Calc confirma `128`, `5*x`, raízes `2` e `3`, MDC `6`, decimais/racionais exatos,
  inteiro acima de 2^53, aproximações, complexos, derivadas do subconjunto,
  integração numérica, estatística, probabilidade, unidades e juros compostos.
- Domínios inválidos, divisão por zero exata/complexa, singularidade da integral,
  desvio normal zero, finanças inválidas e limites de recursos produzem erros.
- `#math` continua alias de `#calc`, com aviso de depreciação uma vez; matemática
  nativa sem import e aliases antigos continuam cobertos.

### Modos de execução

| Modo | Resultado desta auditoria |
| --- | --- |
| `jls run` / interpretador | Flow, extração, Collections e Calc executados |
| `jls build arquivo.jls` standalone C++ | Flow/extração recusados com orientação para `jls run` |
| `jls compile ... .jlb` | Flow/extração recusados, inclusive em funções |
| `jls verify-bytecode` | Estrutura sem Flow validada; texto `">> <<"` não é confundido com operadores |
| Execução de `.jlb` | Continua indisponível; validação não é execução |
| `jls build arquivo.jls --target windows` | Pacote com runtime real gerado e executado: `50`, `Lucas`, `128` |

O pacote Windows copia o runtime e o programa `.jls`; não implementa geração C++
nem uma VM de Flow. Essa diferença foi testada, sem declarar os outros backends
como implementados.

## CORRIGIDO

1. **Resultados de coleções sem proprietário.** O teste novo falhava com
   `Collection result has no lifetime owner`. Fábricas, cópias, agrupamentos,
   transformações de objetos e ramos novos passaram a usar os mecanismos
   `fromOwnedLista`/`fromOwnedObject` já existentes. Resultados parciais são
   liberados em exceções; referências compartilhadas continuam compartilhadas.
2. **Metadados Calc descartados.** O teste novo falhava com
   `Missing Calc FunctionSpec: avaliar`. Os 45 registros de `calc_functions.def`
   agora fornecem nome, alias, parâmetros, obrigatoriedade, retornos e documentação
   ao `FunctionSpec`. Não foram adicionadas funções matemáticas fictícias.
3. **Sobrecargas opcionais.** Adicionado opt-in para omitir parâmetros finais
   ausentes, preservando a diferença entre um argumento omitido e null explícito.
   Os demais registros mantêm seu preenchimento anterior de defaults. Isso
   preserva `decimal(texto)` e `decimal(min,max)` sem um valor sentinela inventado.
4. **Colisões Calc/NativeMath.** A promoção de callbacks legados para especificações
   é explícita e transacional; colisões com funções já especificadas, callbacks
   nomeados ou membros continuam rejeitadas. Aliases fora do catálogo, como
   `sum(lista)`, `somaLista`, `decimalAleatorio` e `randomDecimal`, são preservados.
   Tipos de entrada permanecem amplos; validações numéricas específicas continuam
   no Calc. Retornos usam tipos reais do `Value`, com o tipo detalhado na documentação.
5. **Métodos qualificados no Flow.** `2 >> lista.adicionar(3)` era rejeitado, apesar
   do alvo ser um método público válido. O despacho reutiliza `Collections::call`,
   com callback e encaminhamento do receptor nos mutadores. Não mudou o retorno
   de `lista.adicionar(3)` fora de um pipeline.
6. **Flow escondido em bytecode.** `func f(){retorne 1 >> somar(2)}` era aceito
   como um marcador estrutural `NODE`. A verificação por tokens tipados rejeita
   Flow em qualquer corpo após a análise sintática; strings/comentários não são
   confundidos com operadores. Não foram criadas instruções fictícias.
7. **Diagnóstico C++ de extração.** A extração como comando tinha mensagem genérica;
   agora utiliza o diagnóstico explícito de backend não suportado, com `jls run`.
8. **IntelliSense divergente.** Snapshot do terminal e catálogo da extensão foram
   regenerados pelo gerador existente. Hover ganhou exemplos e erros dos oito
   mutadores; Signature Help variádico foi validado no provider V4 existente.

O registro transacional prepara uma cópia do mapa de especificações antes do
commit. Isso tem custo de inicialização proporcional ao catálogo, em troca de
não deixar aliases parciais em uma falha de alocação. Não foi introduzida uma
segunda implementação de matemática, coleções ou IntelliSense.

## Arquivos modificados

- Runtime de coleções: `src/runtime/collections/{collection_methods,list_methods,object_methods}.cpp`.
- Flow: `src/runtime/interpreter/flow.cpp`.
- Especificações e registro: `src/runtime/core/{function_spec,module}.{hpp,cpp}`.
- Calc: `src/std/calc/core/calc_services.cpp`; o catálogo de operações foi reutilizado.
- Backends: `src/compiler/{bytecode_compiler,cpp_generator}.cpp`.
- Build: `CMakeLists.txt`, com dois novos executáveis de teste isolados.
- Testes C++: novos `tests/unit/collections_transaction_test.cpp` e
  `tests/unit/calc_metadata_test.cpp`; ampliação de `tests/unit/function_spec_test.cpp`.
- Testes reais: `tests/integration/runtime/test_{collections_v2,native_core_flow,calc_engine}.py`.
- Editor: `vscode-extension/scripts/generate-library-metadata.js`, catálogo gerado,
  snapshot `src/tooling/language/generated/native_completion.hpp` e
  `tests/editor/contextual-language.test.js`.
- Documentação atual: `docs/calc/API.md`, `docs/language/native-collections.md` e este relatório.

Componentes afetados são o runtime interpretado, o registro de funções e os
consumidores de metadados do terminal/editor. Lexer, parser, AST, saída normal
de `mostrar`, algoritmos matemáticos, nomes públicos e dependências foram preservados.

## Testes e instalação

```powershell
cmake --build build --parallel 4
ctest --test-dir build --output-on-failure
npm --prefix vscode-extension run lint
npm --prefix vscode-extension test
npm --prefix vscode-extension run package
```

| Verificação | Resultado |
| --- | --- |
| Build inicial | Aprovado no toolchain configurado |
| CTest inicial | 163/163 aprovados |
| Regressões novas antes das correções | Falhas reproduzidas e registradas |
| Build final C++ + link | Aprovado |
| Suítes focadas | 6/6 aprovadas |
| CTest completo final | **165/165 aprovados, zero falhas (421,03 s)** |
| JavaScript/JSON | 69 arquivos aprovados |
| Testes da extensão | Aprovados, incluindo hover, variádicos e ausência de `fatorar` |
| VSIX | 3.2.0 empacotado, instalado localmente e conferido contra os arquivos |
| Runtime instalado | Flow 20, Calc 14 e Collections 12 testes aprovados; caso adicional de pacote Windows aprovado |
| Testes adicionais instalados | Flow qualificado com efeitos e pacote Windows aprovados |

Os testes da extensão usam os providers reais em fixtures da API VS Code e
validam exemplos com `jls.exe`. Não foi feita uma nova inspeção visual manual
do popup no Extension Host. Recarregar a janela do VS Code ativa os providers
instalados. Nenhum painel novo substituiu o IntelliSense V4.

`build/jls.exe`, `bin/jls.exe` e o instalado em
`%LOCALAPPDATA%/Programs/JLScript/bin/jls.exe` foram sincronizados, com backups dos
anteriores em `artifacts/src10-audit/backups/`. `--version` retorna
`JLScript 3.2.0`; não foi alterada a versão canônica para disfarçar a correção.
Hashes e evidências estão em `artifacts/src10-audit/`.

A suíte final de Flow contém 21 testes (inclui o pacote Windows), Calc 14,
Collections V2 12 e distribuição 18. Além dessas integrações, os novos testes C++
validam retenção/atomicidade e os 45 schemas Calc. O estado completo, comandos,
hashes e referência dos logs estão em `artifacts/src10-audit/delivery.json`.

## NÃO TESTADO

- Execução destas alterações em Linux, Termux, macOS e outras arquiteturas.
- Falhas globais de memória, alocadores internos do OpenSSL, ASan/UBSan/Valgrind.
- Prova matemática universal de simplificação, domínio e convergência numérica.
- Inspeção visual manual de cada popup no VS Code; a instalação e os arquivos
  foram conferidos, e os providers passaram nos testes automatizados.
- Publicação no Marketplace/GitHub ou validação de um download remoto novo.

## PENDENTE

`calc.info().complete` continua false e a versão do engine continua `1.0.0-dev`.
O inventário das chamadas explícitas do prompt anterior está em
`artifacts/src10-audit/calc-requested-inventory.json`: 25 chamadas aparecem no
catálogo atual e **`calc.fatorar()` está ausente**. `fatores()` calcula fatores
primos inteiros e não substitui fatoração simbólica.

Também permanecem os limites já documentados: álgebra multivariada geral,
cancelamento racional com rastreamento de domínio, sistemas lineares próprios,
raízes numéricas por intervalo, decomposição LU/posto adicionais, raízes complexas
multivaloradas, integração simbólica geral, limites descontínuos/no infinito,
quantis e distribuições adicionais, serviços financeiros como VPL/TIR/PRICE/SAC,
congruências e potência modular como APIs próprias. Esses recursos não foram
anunciados como implementados para preencher a auditoria.

Geração C++ de Flow e execução de bytecode continuam pendentes; o interpretador
e o empacotamento Windows que o utiliza foram exercitados. Códigos legados de
índices base um continuam sujeitos à migração já existente. Métodos tradicionais,
aliases suportados, matemática nativa e a saída normal foram preservados.
