# Registro oficial de modulos

`src/runtime/modules/official_modules.cpp` e a unica lista de factories oficiais. O
`ModuleResolver` valida imports e consulta o `ModuleRegistry` do Interpreter;
o Interpreter apenas liga o resultado ao Scope. Imports de fontes `.jls`
continuam no caminho existente, sem misturar modulos nativos com arquivos.

Cada Interpreter tem seu proprio cache. Uma factory e executada na primeira
resolucao bem-sucedida; aliases apontam para a mesma instancia raiz (incluindo
compiler/compilador). Uma factory que falha pode ser tentada novamente. Ciclos,
factories nulas e registros duplicados sao rejeitados. Factories com callbacks
continuam usando o Interpreter correspondente; threads mantem seus isolates.

O registro possui as instancias raiz por unique_ptr e vive mais que o Scope.
Isso nao resolve ownership dos submodulos, listas ou objetos crus legados.
Tempo/time continuam globais, sem adicionar silenciosamente novos imports.

O registro nao e uma API concorrente: callbacks precisam da politica de
dispatch da fase 6 antes de compartilhar um Interpreter entre threads.
Cachear modulos implica compartilhar seu estado entre aliases/imports do
mesmo Interpreter, como esperado de um modulo; isolates nao compartilham cache.

Validacao: unitario cobre cache, aliases, isolamento, duplicatas, ausencia,
prefixo de import, ciclo, retorno nulo e retry. O programa real
`tests_oficioal/e2e/runtime/module_registry.jls` grava/le um arquivo no disco e verifica
identidade dos aliases com a biblioteca oficial #test. A regressao CTest
exercita bibliotecas, timers, threads e servidores existentes.
