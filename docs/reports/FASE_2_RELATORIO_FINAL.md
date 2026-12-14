# Fase 2 — relatório parcial de retomada

**Veredito: FASE 2 PARCIALMENTE CONCLUÍDA.** A Fase 2A não atingiu seu gate e as fases 2B a 2F não foram concluídas. Este relatório não é um certificado de entrega integral.

O ponto inicial e a arquitetura estão documentados em `docs/FASE_2_AUDITORIA.md`, `docs/FASE_2_BACKEND_BASELINE.md` e `docs/FASE_2_IMPLEMENTATION_PLAN.md`. O checkout já continha alterações locais que foram preservadas.

A unidade compartilhada reúne lexer, parser e a vida útil da AST nas rotas C++ e bytecode. A IR integrada ao gerador C++ cobre apenas expressões puras numéricas e booleanas, comparações, sinais e operadores lógicos; inclui lowering, verificador, identidade de fonte e intervalos opcionais. Os demais construtos seguem o caminho anterior. Detalhes, limites e reprodução: `docs/FASE_2_IR.md`.

O catálogo exportado em `docs/FASE_2_COMPATIBILIDADE_CATALOGO.csv` contém 4.603 identidades e 18.412 células. As identidades `component/pagina` e `grammar/conditionalContent` foram acrescidas pela regeneração oficial, sem remover as 4.601 anteriores. As células não são declaradas validadas individualmente. A rastreabilidade inicial está em `docs/FASE_2_RASTREABILIDADE.md`.

Candidato desta rodada: `build-native/release/jls.exe`, JLScript 4.2.0, SHA-256 `AA415C2D3793129C099DE67829FFA1EA45E0B335E6AE40D86B413D864F6A3A50`. Native Build independente estrito: 2 tarefas executadas e 279 em cache, 8.871 ms. Passaram o Architecture Guard, testes diretos de IR 2/2, origem com parser real 1/1, compatibilidade 13/13, núcleo 25/25, diagnósticos 9/9, módulos 12/12, JLB no Extension Host e WASM real no Chromium em repetição isolada. A primeira execução concorrente do WASM apresentou timeout de clique; a repetição isolada passou. Os logs correspondentes estão em `build/diagnostic-v2/fase2-ir-bool-equality-*.log`.

O JLShell real passou. O build sem alterações iniciou recompilações inesperadas e foi interrompido para encerrar a rodada; o build completo final após implementação integral não foi realizado. Resultados de candidatos anteriores são históricos e estão separados em `FASE_2_EVIDENCIAS.md`.

Permanecem pendentes análise semântica compartilhada geral, resolução de símbolos e escopos, IR para efeitos, chamadas, controle de fluxo e módulos, verificador abrangente, integração dos alvos e VM JLSB real, testes diferenciais completos, otimização, release gate e os demais critérios oficiais. Divisão por zero e apresentação booleana no C++ standalone apresentaram divergências reproduzidas no candidato anterior e exigem correção e revalidação. O código e as evidências são Windows; outros sistemas não foram validados.

Para retomar: consultar `FASE_2_CHECKPOINT.json`, `FASE_2_PENDENCIAS.md` e `FASE_2_EVIDENCIAS.md`. Não publicar release nem instalar VSIX como parte desta rodada.
