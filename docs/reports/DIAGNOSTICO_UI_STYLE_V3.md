# JLScript UI V3 — diagnóstico, arquitetura e validação

Data: 13/11/2026. Checkout: `D:\JLScripter`. Versão da linguagem preservada: **3.2.0**.

## 1. Resultado e limites desta entrega

Foi implementado um backend real Microsoft WebView2 no Windows. A estrutura,
expressões, funções, estado e callbacks continuam sendo JLScript, executados pelo
interpretador C++. DOM, CSS e o pequeno runtime JavaScript de apresentação são
internos ao renderer; o usuário escreve `.jls`.

O backend anterior Win32 foi preservado. Esta entrega não certifica conformidade
integral com HTML/CSS e não fornece backend gráfico para Linux, Android ou macOS.
Os limites abaixo são parte do contrato, não recursos simulados.

Nenhum código-fonte privado foi publicado, enviado a modelos ou hospedado.
O SDK foi obtido do pacote público oficial da Microsoft. O VSIX é um artefato local.

## 2. Auditoria anterior às mudanças

Os **50 arquivos originais** do escopo foram preservados em
`artifacts/ui-style-v3/baseline-source.zip`, com hashes em `baseline-source.json`.
O executável anterior tem SHA-256
`c5b415c273a28f08ddbb3853c09e5cebe3a04af5c0ded7d0221eeda7d84ae4fe`.
Os **31 testes de UI/style/preview existentes passaram antes da alteração**;
evidência em `baseline-tests.log`.

Problemas encontrados e corrigidos:

- O Win32 reconhecia propriedades que seu layout/pintura não implementava.
- A descoberta de estilos omitia o mapa de propriedades CSS adicionais.
- Classes globais dependiam da ordem dos nomes no atributo `class`, em vez da ordem das regras.
- Folha local e registro global competiam como alternativas, em vez de compor a cascata.
- `UIDocument::clone` perdia a apresentação associada ao texto.
- Eventos executavam na thread gráfica; uma exceção podia fechar a aplicação.
- Faltavam atualização de texto/valor/atributo e fechamento pelo objeto da janela.
- O parser não aceitava pseudoestados nas regras de seletores.
- Bordas, sombras e transições em strings CSS eram recusadas pelo modelo.
- Durante a integração foram corrigidos o título inicial da janela, a transferência
  de foco após criação assíncrona do controller, a precedência dos defaults de preview
  e a especificidade das tags próprias.
- A ponte passou a rejeitar mensagens de outra origem/revisão e a sincronizar controles
  com os elementos originais, incluindo seleção múltipla e grupos de radio.

## 3. Arquitetura adotada

```text
.jls -> lexer/parser/AST existentes -> interpretador C++
     -> UIElement / UIDocument + StyleObject / StyleSheet / snapshot do StyleRegistry
     -> UIWeb::Document (árvore/CSS serializados e validados)
     -> thread STA do WebView2 (HWND, DOM, CSS, preview)
     -> fila limitada de dados de eventos
     -> thread original do interpretador -> callback JLScript -> nova publicação
```

A interface `UIRenderer` tem seleção de backend, `open`, `update` e `close`.
A implementação web é separada da implementação Win32. Nenhuma cópia do parser
foi criada, nem o interpretador foi substituído por JavaScript.

O DOM usa chaves estáveis enquanto os vínculos de elementos permanecem iguais.
Uma troca de árvore gera nova revisão da ponte. Atualizações independentes preservam
valor e cursor do input. O registro de estilos é capturado por janela; mudanças
posteriores no registro global não alteram silenciosamente uma janela já aberta.
Use `app.style(...)` para publicar estilos dessa janela.

## 4. Renderer, dependência e compatibilidade

- `app.motor("auto")` / `app.backend("auto")`: preferência por WebView2.
- `app.motor("web")`: exige o Runtime e apresenta erro claro quando indisponível.
- `app.motor("win32")`: seleciona explicitamente o renderer anterior.
- `JLS_UI_RENDERER=web|win32|auto`: preferência do ambiente quando o aplicativo usa `auto`.
- `-DJLS_ENABLE_WEBVIEW2=OFF`: build sem o backend WebView2; mantém o fallback.

O SDK oficial **1.0.4314.35** está em `third_party/webview2`, com URL e hashes
em `sdk-manifest.json`. CMake valida header e loader por arquitetura. O Runtime
Evergreen é uma dependência instalada no Windows, não está embutido no SDK.
Este computador possui Runtime **157.0.4341.46**.

`WebView2Loader.dll` acompanha o executável; `WebView2-LICENSE.txt` acompanha a
redistribuição. Instalador e pacote portátil incluem a licença. Ausência de Runtime
em `auto` anuncia fallback; não transforma o Win32 em um motor CSS completo.

A sintaxe declarativa anterior foi mantida. Os testes antigos de capacidades Win32
selecionam esse backend explicitamente, enquanto os novos testes exigem WebView2.
Mudanças intencionais de apresentação: defaults do navegador no backend web,
cascata por ordem de regras e erro para CSS inválido reconhecido pelo navegador.
Dimensões absolutas `width/height` de `app.style` configuram o tamanho inicial do
host, sem duplicar sua aplicação como content-box do body. Para dimensões do
conteúdo, use uma regra `body`, classe ou estilo direto do elemento.

## 5. Elementos e atributos

O schema atual contém **123 nomes públicos**, mais alias `btn`. O caminho web
habilita **103 nomes**; isso representa suporte no serializer, e não 103 controles
certificados visualmente um a um.

| Grupo | Elementos habilitados principais |
|---|---|
| Estrutura | div, main, section, header, footer, nav, article, aside, form, fieldset, figure |
| Texto | h1–h6, p, text, span, strong/b, em/i, small, code, pre, label, output, legend |
| Controles | button/btn, input, textarea, checkbox, radio, switch, select, option, optgroup, progress, meter |
| Organização | row, column, stack, card, ul, ol, li, dl/dt/dd, table, caption, colgroup, col, thead/tbody/tfoot, tr/td/th |
| Expansão | details/summary, dialog com estado `open` |
| Mídia | img local PNG/JPEG/BMP; picture com img de fallback |
| Documento | body explícito ou gerado; html é um wrapper estrutural |

`row`, `column`, `stack`, `card`, `text`, `link`, escolhas e separadores mapeiam para
elementos HTML reais. O mapeamento fica no schema e também alimenta os seletores;
a especificidade de uma tag própria continua sendo de tipo, abaixo de classe.

Atributos são validados conforme o elemento: id, class, title, placeholder, value,
type, disabled, checked, selected, name, src, alt, dimensões e outros do UISchema.
IDs duplicados são erro. Os aliases PT/EN existentes continuam disponíveis.
Imagens relativas são resolvidas a partir do arquivo `.jls`.

Não habilitados: `datalist`, `source`, `track`, áudio/vídeo/canvas, iframe/embed/object,
template/slot, head/title/script/style/noscript, SVG/MathML, base/meta.
Esses elementos geram diagnóstico ao abrir no backend web, sem desaparecer.
`input(type="file")` também retorna diagnóstico: não há seletor autorizado implementado.
Atributos no wrapper html não são uma API de gerenciamento do documento; use body
ou um container para estilo e eventos de aplicação.

## 6. Estilos, seletores e responsividade

A descoberta reúne **285 nomes/aliases e 161 propriedades canônicas** do schema.
Uma entrada no catálogo não certifica todas as combinações de valores.
Além da validação nativa, o backend verifica declarações com `CSS.supports` antes
de publicar o DOM; valores que o motor rejeita produzem erro explícito.

| Grupo | Caminho implementado |
|---|---|
| Cores | color/background, opacity, border-color, gradientes em strings CSS |
| Dimensões | width/height, mínimos/máximos, auto, %, px/rem/em/vw/vh e unidades tipadas existentes |
| Espaços/bordas | margin/padding e lados, gap, border e radius, box-shadow |
| Tipografia | família instalada, tamanho, peso, estilo, line-height, letter-spacing, alinhamento e decoração |
| Layout | display, Flexbox, Grid, templates, limites, posição, overflow, z-index |
| Efeitos | transform e aliases, filter, transition, animation, keyframes |
| Responsivo | contextos mobile/celular <=600px, tablet 601–1024px, desktop >=1025px e chave `"Npx"` |

Propriedades podem usar PT ou EN (`fundo/background`, `largura/width`, `raio/borderRadius`).
Valores CSS complexos mantêm a gramática CSS, por exemplo `"repeat(3, 1fr)"` e
`"background 160ms ease"`. Nomes de cor PT e valores comuns como centro/center
são traduzidos; não existe tradução arbitrária de todo texto CSS.

Seletores aceitos: tipo, `.classe`, `#id`, com pseudoestado opcional
`:hover`, `:focus`/`:foco`, `:active`/`:ativo`, `:disabled`/`:desabilitado`.
Múltiplas classes são separadas por espaço. Não há seletores compostos,
descendentes, lista por vírgula, atributo, `:nth-child` ou sintaxe CSS livre.
O objeto raiz de propriedades e uma folha de seletores são formas distintas;
use chamadas separadas de `app.style` para configurá-las.

Precedência: defaults < regras de tipo < classe/pseudoestado < ID < estilo direto.
Empates usam a ordem de declaração. O registro global é emitido antes da folha
local. Defaults de preview usam especificidade zero para preservar o estilo do programa.
Não é permitido `!important` fornecido pela aplicação.

## 7. Eventos e alterações de estado

Os dez eventos possuem ponte implementada:
`click`, `input`, `change`, `submit`, `focus`, `blur`, `keydown`, `keyup`,
`mouseenter`, `mouseleave`.

Callbacks executam na thread original do interpretador, com sua closure existente.
O evento entrega dados PT/EN de id, tipo, texto/valor, checked, tecla e código.
Input/change sincronizam o modelo mesmo sem callback. Select multiple entrega lista;
radio respeita grupo/name e formulário. O submit permanece local e não navega.

| Português | Inglês | Uso |
|---|---|---|
| motor | backend | Consultar ou selecionar auto/web/win32 antes de abrir |
| texto | text | Ler/substituir texto por ID; substituição remove descendentes |
| valor | value | Ler/alterar valor por ID; escolhas usam booleano |
| atributo | setAttribute | Alterar atributo permitido; não registra callback por dados |
| obter | get | Obter cópia do estado e atributos por ID |
| atualizar | update | Publicar o modelo atual |
| fechar | close | Solicitar fechamento do backend web |

Uma exceção de callback é diagnosticada sem fechar a janela. O botão continua
utilizável depois do erro. Fechar pelo X cancela cooperativamente callbacks JLScript
ativos por meio do mecanismo de cancelamento já existente. Chamadas nativas
bloqueantes que não consultam cancelamento não podem ser interrompidas à força.
O Win32 anterior conserva suas capacidades; update/close programáticos podem retornar
seu diagnóstico de operação não suportada.

## 8. Preview, animações e ciclo de vida

O painel existente foi reaproveitado: desktop/tablet/celular, dimensões,
orientação, zoom, ajuste, fullscreen (F11), defaults, grade, safe area e recarregar.
Viewport lógica fica separada do tamanho da janela. O teste real verifica
**800×600** e **390×844**, centralização e reflow de três colunas para uma.
Fullscreen e recarregamento têm caminhos implementados; não são certificados por
uma bateria visual para cada combinação de monitor/DPI/zoom.

O documento web sempre possui body; desligar o body automático desativa defaults
sobre o body gerado. Body explícito mantém o controle pelo código. Grade e safe
area são overlays que não substituem o fundo do programa. O motor WebView2 limita
zoom entre 25% e 500%; cenários extremos de ajuste precisam respeitar esse limite.

Transições e keyframes usam o motor CSS; não criam threads C++ por animação.
`prefers-reduced-motion` desliga animações/transições. O exemplo de animação foi
aberto de verdade; não há comparação automatizada de todos os frames de animação.

Janelas sequenciais são verificadas quanto a isolamento e liberação de callbacks.
Janelas simultâneas com loops independentes no mesmo interpretador não são uma
capacidade certificada; abrir uma janela dentro do callback de outra pode suspender
o despacho de eventos da janela pai. Esse caso precisa de um gerenciador de janelas
antes de ser anunciado como suporte completo.

## 9. Segurança

- Origem virtual exclusiva `https://jls-ui.invalid/<sessão>/index.html`, documento em memória.
- CSP bloqueia rede, frames, objetos, fontes remotas e formulários externos.
- Nenhum host object, comando nativo, endpoint DevTools ou execução de JLS por JavaScript é exposto.
- DOM por createElement/textContent/setAttribute; conteúdo não entra por innerHTML.
- Textos JSON escapam markup. CSS bloqueia URLs, escapes, comentários e injeção de declarações.
- Navegação externa, popups e permissões são bloqueados; links só fazem navegação por fragmento local.
- Ponte valida origem exata, token da revisão, formato, tipos, evento, elemento e estado disabled.
- Limites: fila 256; mensagem 64 KiB; valor de evento 8192 bytes; árvore 64 níveis/10000 nós;
  imagem local 16 MiB/16 megapixels; conteúdo do documento 32 MiB; CSS 4 MiB.
- Perfis privados por sessão em TEMP/JLScript-ui-v3; exclusão somente do diretório próprio verificado.
- Quando o Windows/WebView2 ainda mantém um arquivo aberto, o perfil é preservado com aviso.
  Não se força a remoção de arquivos em uso nem se encerra processo de outro aplicativo.

## 10. Arquivos e responsabilidades

| Área | Arquivos principais alterados/criados |
|---|---|
| Parser/AST | src/frontend/parser/ui_style.cpp; src/frontend/ast/ast.hpp |
| Interpretador | src/runtime/interpreter/ui.cpp |
| Modelo UI | src/std/ui/ui_element.hpp; ui_document.cpp; ui_schema.cpp/.hpp; ui_module.cpp |
| Abstração/fallback | src/std/ui/ui_renderer.cpp/.hpp |
| Backend web novo | src/std/ui/ui_web_document.cpp/.hpp; ui_web_runtime.hpp; ui_webview_win32.cpp/.hpp |
| Estilos | src/std/style/style_schema.cpp; style_module.cpp; style_registry.cpp/.hpp; style_sheet.cpp/.hpp; novos style_web.cpp/.hpp |
| Build/dependência | CMakeLists.txt; cmake/ui_web_tests.cmake; third_party/webview2 |
| Distribuição | installer/installer.iss; scripts/Build-Portable.ps1 |
| Editor | scripts/extract-ui-schema.js; language/context/style-context.js; language/providers/completion.js; generated/library-metadata.json, sob vscode-extension |
| Testes | tests/unit/ui_web_document_test.cpp; ui_web_style_test.cpp; ui_webview_integration.cpp; tests/modules/ui/ui_v3_window_model.jls; ui_v3_events.jls; tests/helpers/run_ui_web_events.ps1; tests/editor/contextual-language.test.js |
| Documentação | Este relatório; docs/UI.md, STYLE.md, UI_COMPATIBILITY.md, UI_VIEWPORT.md e UI_STYLE_EVOLUTION.md |

Reutilizados sem duplicação: FileService, JSON, STB/UIBitmap, StyleMetadata, UISchema,
PreviewSession, UIPreviewChrome, filas e mecanismos existentes de tempo/cancelamento.
As bibliotecas fora do escopo não foram reformuladas.

## 11. Testes e evidências

Comandos de build preservam o toolchain UCRT/Ninja configurado:

```powershell
$env:PATH = 'C:\msys64\ucrt64\bin;' + $env:PATH
cmake --build build --parallel 4
ctest --test-dir build --output-on-failure
ctest --test-dir build -R 'ui_|style|preview|parser' --output-on-failure
# Na pasta vscode-extension:
npm run compile
npm test
npm run package
```

- Baseline: 31 testes UI/style/preview, todos passaram.
- Suíte completa após integração: **159/159 passaram**, 345,57 segundos (`full-tests.log`).
- Sete testes novos: documento/ponte; CSS/cascata; modelo .jls;
  WebView2 real; eventos .jls via UI Automation; cancelamento de loop; sete exemplos reais.
- Teste WebView2: geometria Grid, cor, fonte 32px, borda 12px, margem, imagem BMP real,
  Unicode, viewport, preservação de input/cursor, dez eventos na thread correta,
  exceção não fatal, troca de árvore e segunda janela sem estado/estilo residual.
- UI Automation: input Unicode, checkbox, select real, callback lento com HWND responsivo,
  erro seguido de novo clique, fechamento e retorno ao interpretador. Atua somente no HWND do processo criado.
- Segurança: mensagens forjadas, origem/token inválidos, disabled, seleções inválidas,
  ciclos/limites, URL e injeção de CSS, elementos não habilitados.
- Sete exemplos: lint aceito e conteúdo acessível observado no WebView2; todos encerraram com código zero.
- Editor: compile e suíte passaram; testes adicionais verificam métodos PT/EN, pseudoestados,
  novas propriedades e isolamento de nomes locais. VSIX não publicado.
- Referência visual real: `artifacts/ui-style-v3/webview-reference.png`, capturada por CapturePreview
  e inspecionada. Não é mockup; tampouco é comparação pixel a pixel de todas as telas.

Após as últimas correções de especificidade, **41/41 testes de UI, estilo,
preview e parser passaram** em 69,56 segundos (`final-ui-tests.log`). O último
build não tem trabalho pendente (`final-build.log`), e o editor passou novamente
em `final-editor-compile.log` / `final-editor-tests.log`.

Build, `bin/jls.exe` e instalação global têm o mesmo SHA-256:
`7c837a23a327bc77188209db53de438f70fa3b8e5aa027bdaeb2e10212fef7a5`.
O `jls.exe` instalado retornou `JLScript 3.2.0` e executou o cenário de modelo
com `UI_V3_WINDOW_MODEL_OK`. O VSIX local foi instalado e seus três arquivos
principais de contratos/completion conferidos por hash contra o checkout.
A janela do VS Code já aberta precisa ser recarregada para carregar os novos providers.
O executável da instalação global também passou na automação real de eventos
e na abertura/fechamento dos sete exemplos (`installed-events-test.log` e
`installed-examples-test.log`).

Artefatos: `installed-hashes.json`, `installed-extension-check.json`,
`delivery-files.json`, `package.log` e `extension-install.log`. O backup do runtime
anterior está em `installed-backup`. Nenhuma janela do usuário foi encerrada.

## 12. Exemplos e uso

Execute, a partir do projeto:

```powershell
jls run examples/ui-v3/login.jls
jls run examples/ui-v3/dashboard.jls
jls run examples/ui-v3/formulario.jls
jls run examples/ui-v3/menu_lateral.jls
jls run examples/ui-v3/cards_responsivos.jls
jls run examples/ui-v3/animacoes.jls
jls run examples/ui-v3/eventos_estado.jls
```

Login e formulário validam campos localmente; não simulam autenticação nem envio remoto.
O dashboard sinaliza seus números como demonstrativos. Eventos/estado é um contador
interativo com input, checkbox, disabled, reiniciar e fechar.

## 13. Pendências e riscos conhecidos

1. Não há paridade integral HTML/CSS, SVG seguro, mídia web ou seletor de arquivos.
2. Seletores avançados e mistura de propriedades raiz com regras em uma mesma folha não têm gramática.
3. Recursos remotos e navegação de links externos estão deliberadamente bloqueados.
4. HTML wrapper não é uma API completa do documento; prefira body e containers para atributos visuais.
5. Gerenciamento simultâneo de múltiplas janelas e chamadas nativas não cooperativas exigem etapa própria.
6. Perfis temporários podem permanecer após fechamento se outro componente ainda mantiver handles abertos.
7. Não foi executada uma matriz completa de DPI, acessibilidade/leitores de tela ou comparação visual de todas as tags.
8. O SDK/loader é redistribuído com licença; o Runtime Microsoft precisa estar instalado para exigir backend web.
9. O fallback Win32 continua limitado; um programa que depende de CSS avançado deve selecionar web explicitamente.

A alternativa de reimplementar Flexbox, Grid, fontes, composição e animações em Win32
traria mais manutenção e inconsistências. WebView2 mantém essas responsabilidades no
motor visual, ao custo da dependência do Runtime e da ponte assíncrona com validação.
