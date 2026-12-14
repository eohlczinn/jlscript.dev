# Fase 1 avançada — rastreabilidade

A consolidação amplia o trabalho anterior; não modifica a sintaxe e não inicia a Fase 2. Esta matriz registra testes do checkout, resultados de referência e requisitos ainda em aberto separadamente.

| Requisito do anexo | Implementação ou fonte | Evidência | Estado |
|---|---|---|---|
| 1–3. Catálogo único, identificadores, contratos e contexto | FunctionSpec, ModuleRegistry, schemas nativos, Inspector e snapshots gerados | generate-library-metadata.js; metadata.test.js; architecture-guard.js | Em uso; contratos não descritos continuam possíveis nos padrões não extraídos |
| 4–5. Gramática e operadores | Operadores do lexer, produções do parser e recorte EBNF | PHASE_1_GRAMMAR.md; test_phase1_grammar_contract.py: AST, 7 entradas negativas e 72 expressões com semente | Recorte comprovado no runtime anterior; não é gramática completa |
| 6. Semântica e escopos | Interpreter, Parser, FunctionSpec; core_consistency | Testes de closures, escopos, valores e aliases | Contratos existentes preservados; consolidação semântica abrangente em aberto |
| 7–8. Capacidade e compatibilidade | Matriz versionada com evidências; análise limitada pelo AST/tokens já emitidos pelo Inspector | PHASE_1_COMPATIBILITY.md; PHASE_1_COMPAT_PREFLIGHT.md; 9/9 testes no Inspector real | Cobertura por recurso auditado; não é certificação por API ou ambiente |
| 9–10. UI e Style | Schemas e contratos existentes geram elementos, eventos, propriedades e aliases | Guard de UI/Style, catálogo gerado, smoke de referência | Estrutura auditada; comportamento por renderer não comprovado para cada propriedade |
| 11. CLI e JLShell | CommandRouter serializa as duas listas reais sem aliases privados | Testes de paridade no runtime novo, em andamento; integração anterior comprovada | Sem motor novo; catálogo novo aguarda prova executável |
| 12. Diagnósticos | Caminho compartilhado Runtime/Inspector; publicação da extensão existente | diagnostic_engine_v2.py; Extension Host isolado | Migração parcial; produtores texto-legado e análise local JS não migrados por completo |
| 13–14. Validação e geração | architecture-guard.js, snapshots JSON/C++/TextMate e npm test | architecture-guard.test.js: contratos corrompidos são recusados; validate:contracts | Implementado para regras verificadas; não promete descobrir tudo |
| 15. Editor | Cache por identidade do executável, fallback, providers existentes, Workspace Trust | Runtime-catalog unitário; teste real de troca previsto no validate.ps1 | Sem novo parser ou LSP. Integração do release ainda pendente |
| 16–17. Dependências e arquitetura | Plano Native Build usado para conferir produtores e ciclos; grafo do build continua oficial | Casos de ciclo, produtor duplicado, receita sem -Werror, ferramenta proibida, segunda saída de terminal | Guard offline; invalidação granular de todos os grafos de módulos ainda não comprovada |
| 18. Regressão e conformidade | Fixtures seeded, contraprovas e suites oficiais | Guard, grammar contract, OfficialContracts | Correção de pasta não vazia aguarda confirmação na nova compilação; demais suites em validação |
| 19–20. Documentação e auditoria | generate-contract-reference.js, PHASE_1_REFERENCE.generated.md e validate:contracts | Modo --check; modo --runtime para os comandos do binário | Referência gerada; cobertura editorial integral não demonstrada |
| 21–24. Native Build e release | Receita oficial em clone; 249 receitas C++ auditadas com -Werror no plano importado | native-clean.log: 281 tarefas; baseline-warm: 0 executadas/281 reutilizadas; provas novas em execução | Limpo comprovado para o checkpoint anterior; novo executável, probes e VSIX ainda em validação |
| 25–26. Relatório e continuidade | FASE_1_RELATORIO_FINAL.md e logs de artefatos | Evidências anexadas separadamente por checkpoint | Fase 1 não aprovada, Fase 2 não iniciada |

A saída sintática do lexer não garante precedência/associatividade: a evidência é o parser real. Uma evidência na matriz não garante o mesmo resultado com outra plataforma, dependência ou permissão. Um green do guard não é condição suficiente para liberar o VSIX.
