# Fase 1 — Matriz de compatibilidade do JLScript

A fonte estruturada é [phase-1-backend-capabilities.json](phase-1-backend-capabilities.json). Esta página apresenta as mesmas classificações; não registra símbolos nem substitui FunctionSpec, ModuleRegistry, Inspector ou os schemas de UI/Style.

Escopo: JLScript 4.2.0, Windows x64, executável de validação SHA-256 `44B2E64E95CBA0C4702B89F7A756D9F42550D46DF7B94ADF585C46107F122FDD`. Classificações por recurso delimitado; não certificam paridade global, o Native Build limpo subsequente ou aprovação integral da Fase 1.

- **Implementado:** comportamento delimitado pela linha, com teste ou contrato de implementação indicado.
- **Parcial:** existe um caminho real, mas restrito a um subconjunto, à geração ou a um renderer.
- **Experimental:** sinalizado assim no projeto; não garante paridade.
- **Indisponível:** rejeitado ou fora da responsabilidade do alvo.
- **Não verificado:** sem prova suficiente nesta rodada; não equivale a ausente.

| Recurso | Interpretador | C++ | Bytecode | WASM | DIST estático | UI nativa | DISC |
|---|---|---|---|---|---|---|---|
| Execução da aplicação no alvo | Implementado | Implementado | Indisponível | Implementado | Indisponível | Parcial | Implementado |
| Sintaxe básica, aritmética e funções com retorno | Implementado | Implementado | Parcial | Parcial | Parcial | Não verificado | Implementado |
| Pipeline e extração (>> e <<) | Implementado | Indisponível | Indisponível | Indisponível | Parcial | Não verificado | Não verificado |
| Async/await, exceções e recuperação | Implementado | Não verificado | Indisponível | Parcial | Indisponível | Não verificado | Não verificado |
| Bibliotecas nativas, aliases e métodos de coleção | Implementado | Parcial | Parcial | Parcial | Parcial | Parcial | Parcial |
| JLB textual (entradas e imports locais) | Implementado | Não verificado | Não verificado | Implementado | Parcial | Não verificado | Parcial |
| JLS Module com namespace e dependências | Implementado | Não verificado | Não verificado | Indisponível | Não verificado | Não verificado | Implementado |
| Árvore declarativa de UI e CSS básico | Implementado | Não verificado | Indisponível | Implementado | Parcial | Parcial | Parcial |
| Eventos e atualização de estado de UI | Implementado | Não verificado | Indisponível | Implementado | Indisponível | Parcial | Parcial |
| CSS avançado, responsividade, calc e animações | Parcial | Não verificado | Indisponível | Parcial | Parcial | Parcial | Parcial |
| Emissão e validação do bytecode binário JLSB | Indisponível | Indisponível | Implementado | Indisponível | Indisponível | Indisponível | Indisponível |
| Artefato de distribuição do alvo | Indisponível | Implementado | Não verificado | Implementado | Implementado | Indisponível | Implementado |
| LDK de linguagens personalizadas, Stage 1 | Experimental | Não verificado | Não verificado | Não verificado | Não verificado | Não verificado | Não verificado |

## Alcance das evidências

- **Execução da aplicação no alvo:** Standalone C++ requer EXE; WASM requer host; DIST estático é exportação. UI nativa renderiza por meio do runtime. _Evidências: smoke, disc, ui._
- **Sintaxe básica, aritmética e funções com retorno:** C++ verificado em duas fixtures. Bytecode valida a emissão, não prova execução; WASM e exportador têm subconjuntos diferentes. _Evidências: smoke, core, disc._
- **Pipeline e extração (>> e <<):** Pipeline executado no interpretador; C++, JLSB e WASM o rejeitaram. Sem execução dinâmica em DIST estático. _Evidências: smoke, cpp, bytecode, wasm._
- **Async/await, exceções e recuperação:** JLSB rejeita async/try/throw nesta via. WASM tem callbacks assíncronos em APIs específicas, não garantia de paridade da linguagem. _Evidências: core, bytecode, wasm._
- **Bibliotecas nativas, aliases e métodos de coleção:** Presença no catálogo não garante disponibilidade no alvo. C++ e WASM têm seleção própria; JLSB não tem executor público. _Evidências: core, cpp, bytecode, wasm, disc._
- **JLB textual (entradas e imports locais):** JLB vinculado retornou 50 no interpretador; server.jlb alimentou WASM/PWA. DISC passa pelos recursos, sem paridade de todos os campos comprovada. _Evidências: smoke, wasm, disc._
- **JLS Module com namespace e dependências:** Módulos transitivos verificados no runtime e em execução DISC. O mecanismo local de imports WASM não resolve esses namespaces. _Evidências: mod, wasm, disc._
- **Árvore declarativa de UI e CSS básico:** Win32 tem layout próprio. WebView2 e WASM usam navegador. DIST estático gera HTML/CSS e recusa capacidades que exigem runtime. _Evidências: style, ui, dist, wasm._
- **Eventos e atualização de estado de UI:** WASM executou callbacks oficiais com DOM simulado. DIST estático recusa callbacks da aplicação; desktop depende das capacidades do renderer. _Evidências: ui, dist, smoke._
- **CSS avançado, responsividade, calc e animações:** Validar valores, exportar CSS e renderizar são etapas distintas. Win32 não equivale a HTML/CSS; limites detalhados em docs/UI_COMPATIBILITY.md. _Evidências: ui, style, wasm._
- **Emissão e validação do bytecode binário JLSB:** JLSB foi gerado e validado nos dois exemplos. jls run não o aceita como manifesto. _Evidências: smoke, bytecode._
- **Artefato de distribuição do alvo:** C++ gera EXE standalone; WASM/PWA gera .wasm/loader/manifesto; DIST estático gera HTML/CSS; DISC leva runtime e dependências. _Evidências: smoke, dist, disc._
- **LDK de linguagens personalizadas, Stage 1:** Uso experimental documentado, sem garantia de compilação entre alvos. _Evidências: ldk._

C++ significa `jls build` sem target de empacotamento; Bytecode significa `compile` e `verify-bytecode`, **não** execução do JLSB. UI nativa significa o renderer desktop do interpretador (Win32/WebView2). DISC é empacotamento Windows do runtime existente. Não se verificaram IA ao vivo, Android/iOS/Linux/macOS, Electron, cada operador/método em todos os alvos nem paridade visual de cada componente.

## Referências verificáveis

- **smoke** — artifacts/fase1-20261211-214244/phase-1-compatibility-smoke.json: fixtures C++, JLSB, JLB, WASM/PWA e pipeline.
- **core** — artifacts/fase1-20261211-214244/new-core_consistency.log: 25 regressões, incluindo async, try/catch, aliases, coleções e escopos.
- **mod** — artifacts/fase1-20261211-214244/new-modules.log: 12 testes; imports com namespace, grafo transitivo, restauração offline e execução DISC.
- **dist** — artifacts/fase1-20261211-214244/new-phase1-with-cache.log, complements-static.log e complements-wasm.log: CSS estático, cache DISC, recusa de callbacks estáticos e build WASM do Complements AI.
- **ui** — artifacts/fase1-20261211-214244/vscode-jlshell.log e new-diagnostic_engine_v2.log: UI aberta e encerrada em sessão real; exemplo Web Engine; limite de CSS de Win32.
- **style** — artifacts/fase1-20261211-214244/new-style_v3.log, src/std/style/style_schema.cpp e src/std/ui/ui_renderer.cpp: valores tipados e limites por renderer.
- **bytecode** — src/compiler/bytecode_compiler.cpp e src/application/cli/jls_cli_build.cpp: JLSB tem emissão/validação e não tem execução pública; JLB textual é outro formato.
- **cpp** — src/compiler/cpp_generator.cpp: geração standalone e rejeições explícitas, fora do empacotador DISC.
- **wasm** — src/application/cli/wasm_dist.hpp, wasm_ui_generator.hpp e docs/WASM-WEB-ENGINE-V2.md: subconjuntos de UI, coleções, importação local e CSS; loader testado com WebAssembly real e DOM simulado.
- **disc** — src/tooling/build/build_manager.cpp: pré-verificação do Inspector e pacote do runtime, recursos e dependências para Windows x64.
- **ldk** — docs/COMPILER_LDK.md: Stage 1 explicitamente experimental.

