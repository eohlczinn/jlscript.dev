# Compatibilidade de `#ui` e `#style`

O backend web UI V3 foi adicionado em 13/11/2026. Consulte [DIAGNOSTICO_UI_STYLE_V3.md](../DIAGNOSTICO_UI_STYLE_V3.md) para a matriz atual do WebView2 e os resultados reais. `auto` prefere WebView2 quando o Runtime está disponível; `win32` conserva o renderer anterior. Uma dependência ausente tem diagnóstico explícito e fallback anunciado.

**As matrizes abaixo documentam o fallback Win32 de 18/10/2026.** Limitações como ausência de DOM, Grid, transições e tipografia de navegador referem-se a esse backend. O backend web usa CSS real, mas mantém os limites de sintaxe e segurança registrados no diagnóstico V3; não implica suporte integral a HTML/CSS.

Nesta matriz, **implementado** descreve o caminho existente no código; **parcial** identifica diferenças e limites; **modelo** significa representação/validação sem renderer. Verificação visual e testes são registrados separadamente, sem confundir compilação com validação de aparência.

## Sintaxe, árvore e cascata

| Recurso | Estado e limites |
|---|---|
| `elemento(atributos) = "conteúdo"` e containers com filhos | Parser e AST contextual; preserva conteúdo posicional e sintaxe antiga |
| Catálogo central de elementos/atributos | Compartilhado pelo parser e runtime; metadados públicos gerados para a extensão |
| IDs únicos | Validados por árvore; árvores de janelas diferentes podem repetir IDs |
| Body automático/explicito | Nó real por janela, sem aninhar ou duplicar; estilos explícitos vencem os defaults |
| `class="a b"` | Classes separadas; regras da folha vencem pela ordem de declaração |
| Tipo < classe < ID < inline | Implementado em `StyleSheet`, com composição de objetos existentes |
| `app.style({ seletor {...} })` | Isolado na instância da janela; não altera outra folha |
| `style.class/type/id` | Compatibilidade global/thread-local; não oferece o isolamento das folhas novas |
| Seletores compostos, descendentes, atributos e media queries | Não implementados; não equivalem à sintaxe inicial tipo/classe/ID |

## Elementos e atributos nativos

| Elementos | Estado e limites |
|---|---|
| Containers semânticos, listas, tabelas | Layout próprio vertical/horizontal; não é layout HTML |
| Títulos, texto, strong/b, em/i, u/ins, del/s e código | Controles STATIC e fontes Win32; tipografia HTML parcial |
| Texto ou botão com filhos visuais complexos | Não implementado; erro explícito, em vez de filhos invisíveis |
| Button, textarea, checkbox, radio e switch | Controles Windows, disabled/checked/readonly conforme o controle |
| Input text/password/email/search/tel/url/number | Editores nativos; email não valida endereço, number não é um spinbox HTML |
| Input hidden | Não gera controle visível |
| Input date/time/datetime/file/range/color | Modelo; abertura recusa o tipo sem implementação |
| Select simples/múltiplo | ComboBox/ListBox; opções e seleção inicial reais; change entrega value ou lista de values |
| Option/optgroup | Agrupamento achatado; disabled ou estilo visual individual ainda é recusado |
| Progress/meter | Faixa e valor via Common Controls |
| Details/dialog | Estado inicial aberto/fechado; sem interação automática de navegador |
| Img local | Decoder interno `UIBitmap`, desenho do bitmap com transparência composta; src relativo ao arquivo `.jls` |
| Picture | Fallback img; seleção por source/media ainda é recusada |
| Áudio/vídeo/canvas/iframe/embed/object/datalist/SVG | Modelo; abertura retorna diagnóstico de renderer não suportado |
| Link/a | Apresentação de texto; não navega automaticamente |
| Badge/tooltip/loading | Apresentação estática; sem serviços especializados |
| Role/ariaDescription/title | Metadados da árvore; não implica implementação completa de acessibilidade/tooltip |

## Estilos e eventos

| Recurso | Estado e limites |
|---|---|
| Width/height, limites, margem/padding e lados, gap | Engine de caixas própria; não é Flexbox completo |
| Box sizing | border-box padrão; content-box e aliases PT implementados na engine nativa |
| px, %, vw/vh, rem/em, pt, vmin/vmax | Valores tipados, resolvidos pela viewport lógica |
| svw/svh/lvw/lvh/dvw/dvh | Mesma viewport nativa; não há barras de navegador |
| ch/ex, ângulos, s/ms | Tipados no modelo; não certificam motor tipográfico/transformações/animações |
| Font family/size/weight/style, cor/fundo, decoração | Aplicação nativa; nomes básicos/hex/rgb; sem equivalência completa de cores CSS |
| Border width/color/radius | Button owner-draw; outros controles possuem suporte parcial |
| Display none, visibility hidden, row e alignItems | Layout/visibilidade próprios; não são todos os modos CSS |
| Scale/translateX/translateY | Transformação básica de caixa do controle; escala não altera o avanço do fluxo. Não é compositor CSS e não transforma subárvores completas |
| Opacity | Raiz usa alpha Win32; controles usam mistura de cores com fundo, não alpha de subárvore/imagem |
| Hover/focus/active/disabled/checked | Estados de controles; propriedades nativas resolvidas novamente, sem pseudo-classes completas de navegador |
| Selected em option | Seleção inicial nativa; estilo individual de option não implementado |
| Click/input/change/focus/blur/keydown/keyup/mouseenter/mouseleave | Funções JLScript reais, chamadas no loop Win32; sem execução durante construção |
| Submit | Callback local de botão type=submit; sem validação HTML nem envio HTTP automático |
| Grid, justifyContent, flex avançado, letterSpacing, sombras, rotação, transições, responsivo/tema automático | Modelo; renderer recusa, inclusive quando aninhado em estado |
| Filtros, fundos avançados, scroll, animações e propriedades adicionais | Modelo; renderer recusa recursos sem implementação |
| Gradientes e outros renderizadores | Não implementados |

## Documento e preview de desenvolvimento

| Recurso | Estado e limites |
|---|---|
| Host / viewport / body / elementos | Camadas separadas; chrome não entra no AST, estilos ou eventos do programa |
| Viewport fixa e Auto | Auto acompanha host; presets mantêm dimensões lógicas; zoom só muda apresentação |
| Centro da página | Modelo corrigido, inclusive no recorte; confirmação visual final ainda pendente após relato do usuário |
| Painel escuro e Ctrl+Shift+D | Controles nativos com pintura própria; navegação por teclado e seleção real de dispositivo/resolução/orientação verificadas; captura visual ainda pendente |
| Moldura, tamanho, grade, área segura | Guias de desenvolvimento; área segura genérica, sem emulação de hardware |
| Release/debug | Flag e pacotes reais executados; release não instancia chrome, debug habilita |
| Persistência, touch, media queries, scroll | Não adicionados nesta etapa |

## Evidências desta etapa

- Build e link do runtime Windows.
- Testes de parser/runtime, cascata, isolamento dos objetos StyleSheet e compatibilidade legada.
- 27 CTests selecionados passaram, incluindo viewport e geração/execução de pacotes release/debug.
- `examples/ui/ui_viewport.jls` abriu como janela real e registrou clique, entrada de texto e fechamento; última correção de centro validada no modelo, ainda sem captura visual final.
- Suíte da extensão e exemplos verificados com o executável real.
- Exemplo `examples/ui/ui_stylesheet.jls` aberto como janela nativa: processo registrou `UI_CLICK_REAL`, `entrar`, `1` e `UI_STYLESHEET_CLOSED`.
- Captura visual automatizada indisponível nesta sessão: `FrameArrived timed out` / `window capture timed out`. Layout, hover e entrada ainda precisam da conferência visual; não estão certificados pela passagem dos testes de modelo.

Não anunciar esta etapa como “todo HTML/CSS funcionando”. Recursos de modelo só passam a ter suporte visual quando existe implementação e verificação correspondente no renderer.
