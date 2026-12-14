# Fase 2 — plano de implementação

Complemento à auditoria, não certificado de implementação. Segue a ordem 2A a 2F do pedido original.

| Marco | Implementação e reuso | Gate de saída |
|---|---|---|
| 2A | Encerrar bloqueios arquiteturais; formalizar semântica observada; reusar Lexer, Parser, AST, contratos Value e diagnósticos. Introduzir unidade e contexto no fluxo de compilação existente. IR inicial com IDs estáveis, blocos explícitos, origem e efeitos. Avaliar SSA só se houver necessidade. | Lowering do primeiro recorte validado pelo IR Verifier; testes positivos e negativos pelo fluxo oficial; nenhuma alteração de sintaxe ou regressão do interpretador. |
| 2B | Migrar o gerador C++ existente por construção, sem reinterpretação de fonte. | Diferenciais compilados verificam tipos, saída, ordem, identidade, efeitos e exceções conforme contratos. |
| 2C | Versionar JLSB, conferir formato antes do carregamento, validar instruções e executar no C++ nativo; preservar ou rejeitar explicitamente legados. | VM executa instruções reais; limites e permissões default restritivos; diferenciais e verificação de formato. |
| 2D | Integrar IR ao backend WASM preservando Web Engine. Separar módulo binário, host JS, DOM e bridge. | Navegador real comprova execução WASM e aplicação com UI/Style; nenhuma fronteira de permissão enfraquecida. |
| 2E | Otimizar IR validada respeitando efeitos, ordem e precisão; medir tempo/memória e documentar divergências. | Testes O0/O1/O2 quando disponíveis, conformance entre Interpretador, C++, VM e WASM, benchmarks reproduzíveis. |
| 2F | Release gate obrigatório, Native Build, rotas pelo JLShell original e extensão. | Candidato identificado por hash; suites obrigatórias, projetos de referência, perfis isolados, documentação e relatório único. |

Prioridade imediata: completar o baseline por alvo, localizar o percurso oficial de release e integrar nele **o guard existente**, sem CMake/Ninja. Não tratar capacidade desconhecida como suporte nem recusar programas válidos por ausência de evidência. Não publicar, instalar nem substituir binários em uso sem autorização.
