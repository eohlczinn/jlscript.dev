# Fase 2A — recorte inicial da IR numérica

A IR implementada em `src/compiler/ir.hpp` representa somente árvores puras formadas por literais numéricos e booleanos, operadores lógicos `!`, `&&` e `||` sobre booleanos, e os operadores binários `+`, `-` e `*`, comparações entre números (`<`, `<=`, `>`, `>=`, `==`, `!=`) e igualdade/desigualdade entre booleanos, além dos nós unários `+` e `-`. O parser atual reconhece o sinal unário `-`; o tratamento de `+` na IR não anuncia sintaxe pública adicional. O lowering percorre os operandos da esquerda para a direita e atribui a cada instrução um ID igual à sua posição no bloco. O resultado referencia uma dessas instruções. Os operadores `&&` e `||` mantêm curto-circuito na emissão; operandos são restritos ao recorte puro. Essas árvores não têm chamadas ou efeitos externos; não são uma representação da linguagem completa.

O verificador rejeita bloco vazio, resultado inexistente, opcode desconhecido, operandos que não apontam para instruções anteriores, intervalos inválidos e uso de booleanos onde se exige número, de números onde se exige booleano ou igualdade com tipos diferentes neste recorte. O gerador C++ executa o lowering para as árvores cobertas, verifica o bloco e o emite por uma pilha explícita, sem guardar uma string completa para cada resultado intermediário. O lowering também usa uma pilha explícita e preserva a ordem dos operandos; a geração é testada com árvores de 10.000 operações construídas diretamente na AST. Isso não estabelece limites do parser nem da compilação do C++ gerado. Expressões fora do recorte seguem o gerador existente: essa compatibilidade incremental não significa que foram migradas para IR. O interpretador, bytecode e WASM ainda não consomem essa IR.

A AST genérica não armazena intervalos em cada nó. O parser agora pode capturar uma tabela lateral de origem para o recorte numérico; o lowering copia os intervalos conhecidos às instruções e mantém os demais desconhecidos. O teste `test_compiler_ir_source_native.py` usa os objetos do Native Build e valida intervalos com parser real, UTF-8, BOM e parênteses. A unidade de compilação transmite ao bloco a identidade do arquivo de entrada; outros construtos e módulos importados ainda não têm origem integrada neste recorte. Também não representa símbolos, tipos dinâmicos gerais, blocos de controle, operações com efeitos, funções, chamadas, módulos ou exceções. Não há otimizador. A unidade ainda não satisfaz o gate da 2A.

## Verificação

```powershell
g++ -std=c++17 -Isrc tests_oficioal/unit/compiler_ir_test.cpp src/frontend/ast/ast.cpp src/compiler/cpp_generator.cpp src/runtime/time/duration.cpp -o build/diagnostic-v2/compiler-ir-test.exe
.\build\diagnostic-v2\compiler-ir-test.exe
python -B tests_oficioal/integration/runtime/test_compiler_ir_slice.py
```

O teste de origem pode ser executado após o Native Build com `python -B tests_oficioal/integration/runtime/test_compiler_ir_source_native.py`. O primeiro teste constrói IR inválida e valida a saída do gerador. O segundo compila o gerador real, gera C++, compila esse C++ e executa o binário resultante. Ambos são complementares ao teste da CLI com um candidato Native Build, que deve ser executado depois do build e identificado pelo seu SHA-256.

O C++ standalone tem uma divergência conhecida de apresentação: `mostrar(1 < 2)` escreve `1`, enquanto o interpretador escreve `true`. A comparação no controle de fluxo é testada, mas esse resultado não comprova paridade completa do tipo booleano.

No recorte atual, as instruções formam um grafo de valores puros; a ordem dos IDs não obriga a avaliação antecipada do operando direito de `And` ou `Or`. Um executor futuro deve preservar curto-circuito. Efeitos e operações que possam falhar não devem ser inseridos nesse modelo sem representação explícita de controle de fluxo.
