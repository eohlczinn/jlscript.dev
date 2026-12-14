# Documento e viewport nativos de `#ui`

> Registro histórico do backend Win32. A UI V3 preserva o painel e acrescenta WebView2; consulte [o diagnóstico atual](../DIAGNOSTICO_UI_STYLE_V3.md). No backend web, o documento HTML sempre tem body; a opção de body automático controla seus defaults. Estilos explícitos do programa prevalecem sobre esses defaults.

Evolução incremental do renderer Win32, mantendo a versão JLScript 3.2.0.
Não adiciona navegador, DOM, Electron ou dependências externas.

## Como usar

```powershell
& "D:\JLScripter\bin\jls.exe" run "D:\JLScripter\examples\ui\ui_preview_panel.jls"
```

Entrega local do painel: `bin/jls.exe` e a instalação global contêm a build nova.
A janela que o usuário escolheu manter usa `build/jls.exe` e continuou aberta;
ela não foi encerrada para instalar a atualização. Uma janela já aberta não
muda de renderer por recompilar o projeto.

Na janela de desenvolvimento, abra o botão de três pontos, selecione `Celular`
na seção Viewport e escolha `390 × 844` no seletor de resolução.
A página é apresentada dentro da janela maior, com exterior cinza e ajuste
proporcional inicial. O texto continua alinhado à esquerda dentro da página:
centralizar o documento não centraliza os elementos da aplicação.

`Ctrl+Shift+D` oculta ou mostra o painel e as guias; o botão de três pontos
permanece visível em desenvolvimento para reabrir as ferramentas. Fechar a janela
encerra seu loop nativo e devolve o controle ao programa JLScript.

## Separação de responsabilidades

O host Win32 contém a viewport física; ela apresenta o documento lógico, cujo
`body` contém os elementos da aplicação. O botão de desenvolvimento e suas opções
pertencem ao host, não à árvore de UI, ao AST ou à folha de estilos do usuário.

| Componente | Pasta/arquivo | Classe ou ponto de integração |
|---|---|---|
| Árvore por janela e body real | `src/std/ui/ui_document.*` | `UIDocument::create`, `setAutomaticBody` |
| Defaults de apresentação | `src/std/ui/ui_defaults.*` | `UIDefaultStyles::element`, `contentHeight` |
| Medidas e box model | `src/std/ui/ui_layout.*` | `UILayout::measure`, `length`, `pixels` |
| Viewport lógica e apresentação | `src/std/ui/ui_viewport.*` | `UIViewport::select`, `resizeHost`, `orient`, `reset` |
| Integração do painel e guias | `src/std/ui/ui_preview_win32.*` | `UIPreviewChrome` |
| Painel escuro de desenvolvimento | `src/std/ui/ui_preview_panel_win32.*` | `UIPreviewPanel` |
| Limites, escala e rolagem do painel | `src/std/ui/ui_preview_layout.*` | `UIPreviewPanelLayout` |
| Controles, eventos e posicionamento | `src/std/ui/ui_renderer.*` | `WindowsRenderer::open`, `configurePreview` |
| Configuração da janela | `src/std/ui/ui_module.cpp`, `ui_device.*` | `UIWindowSpec::development`, `UIDevices` |
| Defaults de pacote release/debug | `src/application/cli/jls_cli.cpp` | Leitura do sidecar existente `jls.app` |
| Propriedades de caixa PT/EN | `src/std/style/style_schema.cpp` | `boxSizing` / `modeloCaixa` |

Os modelos de documento, defaults, layout e viewport não dependem de Win32.
O renderer e o chrome usam os modelos compartilhados; não há uma segunda engine
de layout só para testes. Os objetos existentes `UIElement`, `StyleObject`,
`StyleSheet` e `StyleRegistry` continuam sendo reutilizados. O CMake descobre os
novos `.cpp` pelo mecanismo recursivo já existente.

Essa divisão evita que ajustes de zoom ou dispositivo se espalhem pelo parser,
interpretador e controles. Há uma árvore clonada por janela, com custo adicional
proporcional ao número de elementos; isso impede que edição e seleção de uma
janela alterem o fonte ou o estado visual de outra. As funções de eventos mantêm
as capturas normais da linguagem: não são clonadas em ambientes independentes.

## Body e defaults

Sem um `body` explícito, a janela envolve os elementos em um nó real `body`.
Um body explícito mantém classe, ID e filhos. Body duplicado ou aninhado é
recusado; não há correção silenciosa da hierarquia.

Defaults: fundo branco, texto preto, margem de 8 px e padding de 0 px. Eles são
aplicados antes dos estilos escritos pelo programa. Por exemplo:

```jls
import [#ui, #style]
va app = ui.janela()
app.ui({ h1 = "Minha aplicação" })
app.style({
    body { margem = 0px; padding = 24px; fundo = "#fafafa" }
    h1 { cor = "red" }
})
app.abrir()
```

Aliases como `margin`, `background` e `color` passam pela normalização existente,
sem duplicar implementações. Folhas da janela, helpers legados e estilos inline
continuam com sua precedência. O menu só muda defaults: não sobrepõe uma regra
explícita do autor e não reescreve `.jls`.

Na API legada, `app.style({ width: 800px, height: 600px, padding: 20px })` continua
configurando o tamanho inicial da janela e os defaults do body. Padding legado
explícito desativa a margem default adicional, evitando o antigo inset duplicado.
Para código novo, prefira uma regra `body { ... }` na folha da janela.

Desativar body automático remove somente o wrapper gerado. Não remove um body
escrito no código. Alternar essa opção não duplica nós; o renderer preserva texto
digitado e opções selecionadas ao reconstruir os controles.

## Viewport, zoom e centralização

`Desktop / Auto` acompanha a área cliente da janela. Um preset mantém suas
dimensões lógicas ao redimensionar o host; apenas a apresentação muda.

Presets disponíveis:

- Desktop: 1920 × 1080, 1440 × 900, 1366 × 768 e 1280 × 720.
- Tablet: 1024 × 768 e 768 × 1024.
- Celular: 430 × 932, 412 × 915, 390 × 844 e 375 × 667.

Tamanhos personalizados aceitam de 100 a 10000 px em cada eixo. Retrato/paisagem
troca os eixos lógicos. Zoom de 50%, 75%, 100%, 125% ou 150% não altera o valor
lógico usado por `vw`, `vh`, `%` e layout. Ajustar à janela preserva proporção e
reserva 24 px de espaço externo nos presets, sem adicionar padding ao body.

O centro é calculado em relação à área cliente do host:
`origem = arredondar((tamanhoHost - tamanhoFisicoDocumento) / 2)`.
Se o zoom produzir uma página maior que a janela, a origem pode ser negativa:
o recorte é simétrico, não preso ao canto superior esquerdo. O posicionamento
Win32 verifica o resultado de `SetWindowPos` e reporta falha se a operação falhar.

`app.info()` / `app.informacoes()` descreve a configuração da aplicação, não é uma
API de métricas ao vivo do menu. O campo `development` / `desenvolvimento` indica
se a execução habilitou ferramentas de desenvolvimento.

## Painel de desenvolvimento

O antigo menu de sistema foi substituído por um painel flutuante escuro,
inspirado na referência visual fornecida: destaque vermelho, seções separadas,
checkboxes, seletores segmentados, resolução, botão de reset e fechamento.
O botão de abertura usa três pontos pretos sobre um círculo cinza. O círculo é
pintado explicitamente, evitando o antigo fundo quadrado.

Os controles são BUTTON/COMBOBOX nativos com pintura própria: não são uma imagem
nem texto sem comportamento. Checkbox mantém seu estado nativo; o seletor mostra
as dimensões efetivamente aplicadas. O painel é uma tool window pertencente ao
host, sem ícone separado na barra de tarefas e sem modificar o layout da aplicação.
Ele acompanha a posição/tamanho da janela e não altera a viewport para caber.

Tab/Shift+Tab navegam, Espaço aciona botões e checkboxes, setas mudam seleções,
Esc fecha e Ctrl+Shift+D oculta as ferramentas. Em janelas menores, somente o
conteúdo central do painel rola: cabeçalho e reset continuam visíveis. Foco de
teclado revela o controle automaticamente; PageUp/PageDown e roda do mouse rolam.
Em larguras estreitas, os seletores passam de quatro colunas para duas.
As dicas dos controles explicam os defaults e a precedência de estilos.

O exemplo `examples/ui/ui_preview_panel.jls` reproduz o conteúdo central da referência
com código JLScript real. Isso não injeta logo, texto ou botão em outras aplicações.

- Documento: body automático, fundo branco, margem de 8 px, padding 0/8/16/24 px
  ou personalizado de 0 a 1000 px, reset dos defaults tipográficos/espaçamento.
- Viewport: automático, presets e tamanho personalizado.
- Orientação: retrato e paisagem.
- Visualização: moldura, dimensões, área segura genérica e grade.
- Escala: zoom e ajuste proporcional.
- Resetar preview: volta ao estado inicial do modelo, sem apagar estilos do fonte.

Padding, reset de estilos, moldura, área segura e zoom 125%/150% ficam em
`Mais opções`; os recursos anteriores foram preservados, não removidos.
Desktop seleciona inicialmente 1366 × 768, Tablet 768 × 1024 e Celular 390 × 844.
A opção Automático continua disponível no seletor de resolução.

Grade e área segura são guias visuais, não widgets da aplicação. Não recebem
input nem deslocam o layout. A área segura usa insets genéricos de 24 px no topo
e na base; não emula o hardware de um telefone específico. Configurações ficam
em memória por janela; persistência entre sessões não foi adicionada.

`jls run` e `jls preview` habilitam ferramentas de desenvolvimento. O build
nativo do compilador pode usar Release sem desabilitar o menu em `jls run`: o
modo da aplicação é separado do modo de otimização do compilador C++.

O empacotamento existente `jls build --target windows --release` grava
`mode=release` em `jls.app`; ao iniciar seu executável sem argumentos, o runtime
não cria o chrome. `--debug` habilita esse chrome. Essa entrega usa o bundle de
runtime existente, não torna UI compatível com o compilador C++ standalone.

## Box model e limites

Layout distingue margem externa, borda, padding e caixa de conteúdo. `border-box`
é o padrão nativo: width/height incluem padding e borda. `content-box` adiciona
esses insets ao tamanho declarado. Também são aceitos `modeloCaixa`,
`caixa-borda` e `caixa-conteudo`.

Filhos calculam percentuais na caixa de conteúdo do pai; no body, 100% usa o
espaço disponível depois das margens, evitando overflow causado apenas pela
margem padrão. É uma convenção da engine nativa, não uma alegação de paridade
com o algoritmo CSS do navegador. `vw/vh/vmin/vmax` usam a viewport lógica.

Não foram adicionados Flexbox/Grid completos, media queries, scroll, margin
collapse, zoom com motor tipográfico subpixel, emulação touch nem renderers
Android/Web/Linux. Alguns controles continuam com aparência e restrições Win32.
Consultar [UI_COMPATIBILITY.md](UI_COMPATIBILITY.md) antes de usar capacidades
que só existem no modelo de estilo.

## Acabamento e atualização manual da página

O painel usa transições não bloqueantes: abertura 160 ms, fechamento 120 ms,
hover 110 ms e seleção 130 ms. Um timer Win32 atualiza apenas a apresentação e
é desligado ao terminar; não há sleep nem alteração no relógio da aplicação.
O modelo puro `src/std/ui/ui_preview_motion.hpp` permite testar progresso,
reversão e finalização. A preferência de animações de cliente do Windows é lida
(não modificada); quando desativada, os estados são aplicados sem transição.
O painel e seus controles receberam cantos mais arredondados.

`Atualizar página` e `F5` releem o arquivo `.jls` salvo. Salve primeiro no editor:
o preview não lê buffers não salvos do VS Code e não observa arquivos em segundo
plano. O código é reexecutado desde o início; não é somente um redraw ou reset.
Variáveis, campos, timers e servidores do programa anterior são descartados.
Efeitos do código, como gravações ou requisições, podem ocorrer novamente.
Dispositivo, orientação, zoom, opções do preview e geometria da janela são mantidos.

Arquivos responsáveis:

- `ui_preview_panel_win32.*`: botão nativo, transições, hover e arredondamento.
- `ui_preview_win32.*`: F5, despacho do botão e círculo cinza com pontos pretos.
- `ui_preview_layout.cpp`: footer adaptativo com atualizar/resetar.
- `ui_renderer.cpp`: termina o loop atual, guarda somente a apresentação e pede
  a reexecução depois de liberar os recursos Win32.
- `src/runtime/execution/preview_session.hpp`: sessão de arquivo com estado de
  apresentação opaco, sem dependência do runtime sobre tipos Win32/UI.
- `execution_engine.hpp/.cpp`: relê o mesmo caminho e recria o interpretador em
  loop, sem recursão ou outro processo/terminal. Trechos do REPL ficam com o botão
  desabilitado, pois não possuem um arquivo de entrada para atualizar.

Essa separação mantém o efeito visual fora da aplicação e reutiliza parser,
diagnósticos, imports e execução existentes. A reexecução é deliberadamente
manual; não implementa hot reload de estado ou recompilação de fontes C++.

## Validação

- Build/link: `cmake --build build --target jls jls_ui_viewport_unit jls_ui_style_sheet_unit --parallel 4`.
- `ui_viewport_unit`: body/clonagem, defaults/cascata, box model, resize,
  presets, orientação, unidades, zoom, fit, centro e isolamento.
- `ui_document_runtime_real`: cinco testes usando o executável real, incluindo
  geração e execução de pacotes release/debug e erro de body aninhado.
- Regressão: 27 CTests de UI/estilos/retorno/Registry passaram nesta etapa.
- Extensão: catálogo regenerado e verificações de edição/execução, sem mudar a
  separação de execução normal e JLS AI; UI continua em terminal visível.

### Registro da primeira entrega do painel

A primeira build do painel foi entregue em `bin/jls.exe` e
`artifacts/ui-preview-panel-20261018/jls.exe`, com SHA-256 idêntico:
`A05997468A23C90711BF8AD3BE98BBB53C88E81D73A972FBA2A6CFBDE8D08A0B`.
`--version` retornou `JLScript 3.2.0`; hello imprimiu `oi`. Os cinco testes de
documento/pacote e os dez de stylesheet passaram usando explicitamente `bin/jls.exe`.
O executável anterior do checkout foi preservado em
`artifacts/ui-preview-panel-20261018/previous-repository-jls.exe`.

O CMake compilou/linkou o painel com a toolchain UCRT64 existente e warnings como
erros. Uma conversão tipada de `GetProcAddress` foi corrigida para respeitar a ABI
sem desabilitar warnings. Após o ajuste final dos diagnósticos, o linker não pôde
sobrescrever `build/jls.exe`, que estava aberto no teste. A linkedição final usou
o mesmo compilador, flags e response file `build/CMakeFiles/jls.rsp` gerados pelo
Ninja, alterando apenas o destino para o artefato separado. Nenhuma funcionalidade
foi excluída. Depois de fechar o processo de teste, o build CMake normal pode
atualizar novamente `build/jls.exe`.

Na conferência final, somente a janela de teste em `build/jls.exe` permanecia
aberta. A instalação global ficou livre e foi atualizada sem encerrar essa
janela; seu SHA-256 agora é idêntico ao de `bin/jls.exe`. Nenhuma DLL precisou ser
alterada. Backup da instalação anterior:
`backups/ui-preview-panel-20261018-084953`. A execução instalada confirmou
`JLScript 3.2.0` e hello com saída `oi`. O comando global `jls` já pode abrir o
novo exemplo sem fechar a janela existente.

O exemplo anterior de viewport abriu como janela real e registrou callbacks de
clique, texto digitado e fechamento. O novo exemplo do painel abriu e registrou
`PREVIEW_PANEL_CLICK_REAL`. Pelo `computer-use`, a árvore acessível confirmou
checkboxes, botões, resolução e campos do painel; Tab abriu/navegou, Espaço
selecionou Celular, setas trocaram `390 × 844` por `375 × 667`, Paisagem aplicou
`667 × 375`, Esc fechou o painel e o foco retornou à aplicação.

A captura automatizada falhou com `FrameArrived timed out`; a leitura acessível
foi recuperada. Isso comprova interação, não uma inspeção de pixels da aparência.
A centralização final e fidelidade visual à imagem continuam sem captura de
confirmação. Nenhuma janela do usuário foi encerrada, e as tentativas de encerrar
o exemplo foram canceladas pela detecção de interação do usuário. Não anunciar
como validação visual completa ou paridade HTML/CSS.

### Entrega de efeitos e F5

Build CMake/Release/UCRT64 com warnings como erros passou. Os 27 CTests
selecionados e a suíte da extensão passaram novamente. O alvo `ui_viewport_unit`
também verifica transições intermediárias, reversão de hover, término de timers,
movimento reduzido e isolamento/restauração da sessão de arquivo.

Teste real: `artifacts/ui-preview-refresh/app.jls` abriu com `CONTEUDO_ORIGINAL`.
Depois de salvar `CONTEUDO_ATUALIZADO_REAL`, F5 imprimiu `REFRESH_SOURCE_2` no
mesmo processo e a árvore acessível confirmou o conteúdo novo. O painel já
expunha o botão nativo `Atualizar página` (ID 115).

As cópias em `build/jls.exe`, `bin/jls.exe` e na instalação global foram atualizadas
sem encerrar nenhuma janela, com SHA-256 idêntico:
`A69C8769A827C0BD75BF173EF1D194A36A27DDC50E2A5D4591CE4A9B961AE381`.
Backup anterior da instalação e do bin do checkout:
`backups/ui-preview-effects-20261018-230442` na instalação JLScript.

A automação foi interrompida pelo Escape físico do usuário depois do teste de
F5. Nenhuma outra ação de computer-use foi executada. O comportamento de
atualização foi verificado; a aparência dos novos efeitos e do círculo ainda
não tem confirmação de captura visual. Não afirmar validação pixel a pixel.
