# Native Core + Flow V1 — diagnóstico

## Auditoria e arquitetura

Baseline guardada localmente em `artifacts/native-core-flow-v1/baseline-source.zip`, inventário matemático e logs de regressão antes da implementação. A árvore tinha tokens SHIFT para `>>`/`<<`, mas não tinha execução de deslocamento binário no parser/interpreter; nenhum operador funcional de bitshift foi removido.

Lexer e AST receberam nós próprios. Pipeline tem precedência inferior à lógica/aritmética e superior à atribuição; encadeamento plano, da esquerda para a direita, até 4096 etapas. Entrada e argumentos explícitos são avaliados uma vez. Funções locais e shadowing são respeitados. São aceitos callbacks, funções anônimas, funções em objetos/índices e métodos/módulos qualificados. Funções assíncronas são rejeitadas explicitamente nesta versão, sem resultado silencioso.

Extração `va/let/ins {nomes} << objeto` e `[nomes] << lista` valida todos os campos/índices antes de `Scope::definirLote`; RHS é avaliado uma vez. Índices base zero; padrões simples, sem aliases/defaults/padrões profundos. Duplicatas no padrão são inválidas. Redeclaração segue o Scope existente. Uma falha não deixa bindings parciais.

## Matemática nativa e Calc

Algoritmos da antiga fachada #math foram movidos para `src/runtime/math/native_math.*`. `Builtin` e `#calc` usam esse serviço único; o Core não depende do Calc. As 90 entradas anteriores (incluindo PI/E) têm contrato de migração em `tests/fixtures/math-legacy-surface.json`. Acrescentados dividir, resto, potencia e aliases explícitos de sorteio. Os nomes públicos nativos são resolvidos pelo mesmo mecanismo de chamadas.

`src/std/calc/` substitui a pasta antiga std/math. `#math` permanece alias depreciado, com aviso único por contexto de imports; #calc é o nome principal. PI/E também são constantes globais. `calc.info()` descreve recursos reais. O Calc evoluiu depois da fundação 0.1 para o subconjunto 1.0.0-dev descrito no relatório próprio.

## Coleções e editor

O Flow não duplica algoritmos de coleções. Adaptadores consultam Collections::find/call e encaminham o receptor em métodos modificadores. Métodos tradicionais preservam seus retornos. O alias limparEspacos usa o método aparar existente. Multiargumentos e Collections V2 estão no diagnóstico próprio.

IntelliSense usa o modelo V4 existente: parser/resolution/context e providers foram ampliados para inferência de pipeline e extração, sugestões por tipo, shadowing, assinatura com primeiro argumento implícito, hover, tokens semânticos e diagnóstico de tipo conhecido. A migração de #math tem Quick Fix que preserva o nome local (`import #calc como math`). O catálogo é extraído de registros C++, inclusive aliases e valores variádicos.

## Diagnósticos e compatibilidade

JL-FLOW-001: tipo incompatível. JL-FLOW-002: etapa inválida. JL-FLOW-003: extração inválida. Erros específicos de chamadas mantêm seu código; a mensagem incorpora etapa, tipo de entrada e localização. O renderizador oficial permanece único.

O interpretador/REPL executa Flow. **Backends de bytecode e geração C++ ainda não compilam os novos nós**: agora rejeitam explicitamente, em vez de emitir código incompleto. Essa é uma limitação registrada, não um backend marcado como implementado.

## Arquivos afetados

`src/frontend/{lexer,ast,parser}/`, `src/runtime/interpreter/{flow,functions,native_methods,interpreter,imports}.*`, `src/runtime/core/{scope,builtin,object}.*`, `src/runtime/math/native_math.*`, `src/runtime/modules/official_modules.cpp`, `src/std/calc/`, `src/diagnostics/`, guards de `src/compiler/`, modelo/context/providers da extensão, geradores de metadados/gramática, snippets e testes em `tests/integration/runtime/test_native_core_flow.py` e `tests/editor/`.

Erros preexistentes que impediam build/regressão: raw strings C++ quebradas por formatação no estilo, getters de Object sem const e regressões de seletores/valores/isolamento de efeitos no StyleWeb. Foram corrigidos com testes existentes. Exemplos UI com `90 %` foram restaurados para `90%`. Não foi reescrita a UI.

## Testes

16 testes de integração Flow passaram, incluindo os cinco critérios obrigatórios, ordenação/avaliação única, tipos, callbacks, Unicode, extração atômica, precedência e compatibilidade da matemática anterior. Os testes antigos que rejeitavam novas aridades foram atualizados com validações positivas e mantidas as falhas reais. Logs de build, CTest e extensão em `artifacts/native-core-flow-v1/`. Nenhum código-fonte privado foi publicado.

## Resultado final desta execução

- Build e link completos: `cmake --build build -j 4`, toolchain Windows existente.
- CTest final: **162/162 passaram**, zero falhas (298,74 s).
- Extensão: compile, lint e suíte completa passaram; 69 arquivos JS/JSON e 67 snippets verificados.
- Runtime instalado: JLScript 3.2.0, mesmo SHA-256 do build; as suítes Flow (16), Calc (12) e Collections V2 (10) passaram novamente usando o executável instalado.
- VSIX 3.2.0 instalado localmente; catálogo, providers e snippets instalados conferidos contra o pacote.
- Backup do executável anterior em `backups/collections-v2-20261114-010851`, dentro da instalação do usuário.
- Recarregue a janela do VS Code para ativar os providers atualizados. Nenhuma publicação externa foi realizada.
- Evidência e hashes: `artifacts/native-core-flow-v1/delivery.json`.
