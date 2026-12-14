# Biblioteca oficial `#ui`

`#ui` constrói uma árvore visual própria da JLScript. No Windows, o backend automático agora prefere Microsoft WebView2: apresentação DOM/CSS interna, com callbacks executados pelo interpretador C++. O backend Win32 anterior permanece disponível como fallback de capacidades limitadas.

Consulte [o diagnóstico UI V3](../DIAGNOSTICO_UI_STYLE_V3.md) para capacidades verificadas, segurança, dependências e limites. Os [sete exemplos UI V3](../examples/ui-v3/README.md) usam somente código `.jls`.

Selecione `app.motor("web")` / `app.backend("web")` para exigir WebView2 ou `app.motor("win32")` para o backend anterior. `auto` é o padrão. Eventos podem atualizar a interface com `app.texto(id, texto)`, `app.valor(id, valor)`, `app.atributo(id, nome, valor)` e `app.atualizar()`; `app.fechar()` solicita o fechamento no backend web. Há aliases em inglês.

A sintaxe atual permite `h1(id="titulo") = "JLScript"`, imagens locais e callbacks de funções reais.
Use `app.style({ #titulo { cor = "red" } })` para regras isoladas por janela.
Veja [a evolução, a arquitetura e os exemplos](UI_STYLE_EVOLUTION.md) e [a matriz de capacidades](UI_COMPATIBILITY.md).
Os exemplos com helpers globais abaixo continuam válidos como compatibilidade.

Cada janela agora possui um documento com `body` real (automático ou explícito),
defaults de fundo branco, texto preto, margem de 8 px e padding de 0 px.
Em desenvolvimento, o menu `...` controla viewport, orientação, zoom e guias sem
entrar na árvore da aplicação. Veja [Documento e viewport](UI_VIEWPORT.md) para
presets, precedência, compatibilidade legada e limites de validação visual.

```jls
import [#ui, #style]

va app = ui.window()
app.title("Login")
app.ui({
    main(class="app") {
        section(class="login", id="login") {
            h1("Bem-vindo")
            p("Entre na sua conta")
            form {
                input(type="email", placeholder="Email", required)
                input(type="password", placeholder="Senha", required)
                btn(class="entrar", disabled=false) { text = "Entrar" }
            }
        }
    }
})
app.style({ width: 800px, height: 600px, background("#101010"), color("#ffffff") })
style.class("login", { width: 400px, padding: 24px, background("#181818"), borderRadius: 12px })
style.class("entrar", { width: 100%, height: 48px, background("red") })
app.open()
```

Os aliases PT são `ui.janela()`, `titulo()` e `abrir()`. A sintaxe V1 `div { text = "..." button = "..." }` permanece válida.

Metadados do aplicativo ficam no objeto da janela: `nome()/name()`, `dispositivo()/device()`,
`orientacao()/orientation()`, `icone()/icon()` e `informacoes()/info()`. Exemplo:

```jls
app.nome("Minha Agenda")
app.dispositivo("mobile", sistema="windows", largura=390, altura=844)
app.orientacao("portrait")
mostrar(app.informacoes())
```

O comando `jls preview app.jls --device mobile --platform windows` aplica uma viewport lógica sem editar o fonte.

## Elementos e atributos

- Containers: `html`, `body`, `div`, `section`, `main`, `header`, `footer`, `nav`, `aside`, `article`, `figure`, `fieldset`, `card`, `row`, `column`, `stack`.
- Texto: `h1`–`h6`, `p`, `span`, `label`, `text`, `small`, `strong`, `b`, `em`, `i`, `u`, `mark`, `del`, `ins`, `sub`, `sup`, `blockquote`, `pre`, `code`, `kbd`, `samp`, `link`/`a`.
- Formulários: `form`, `input`, `textarea`, `select`, `option`, `optgroup`, `button`/`btn`, `checkbox`, `radio`, `switch`, `progress`, `meter`, `output`.
- Organização: `ul`, `ol`, `li`, `dl`, `dt`, `dd`, `details`, `summary`, `dialog`, `separator`.
- Tabelas: `table`, `caption`, `colgroup`, `col`, `thead`, `tbody`, `tfoot`, `tr`, `th`, `td`.

`class` e `id` aceitam expressões textuais. `style`/`estilo` aceita um objeto criado por `style({...})`, por exemplo `h1("Título", estilo=style({ color: "white" }))`. Os atributos booleanos são `disabled`, `checked`, `selected`, `readonly`, `required`, `hidden`, `multiple` e `autofocus`; os aliases PT incluem `desabilitado`, `marcado`, `selecionado`, `somenteLeitura`, `obrigatorio`, `oculto`, `multiplo` e `focoAutomatico`. Atributos incompatíveis geram `JL905`.

## Medidas e layout do fallback Win32

Medidas são valores tipados `StyleLength`, não strings. Unidades aplicadas no renderer: `px`, `%`, `vh`, `vw`, `rem`, `em`, `pt`, `vmin`, `vmax` e variantes de viewport `svw/svh/lvw/lvh/dvw/dvh`. Números sem unidade continuam sendo pixels. `%` usa a caixa do pai; `vw`/`vh` usam a viewport lógica; `rem` usa a fonte raiz de 16 px; `em` usa a fonte do elemento. `ch/ex` e ângulos podem ser representados no modelo, mas não são dimensões nativas disponíveis. Unidade desconhecida gera `JL803`.

O renderer executa uma etapa hierárquica de layout com largura, altura, limites mínimos/máximos, margem, padding, gap e posição. `tr` e containers com `flexDirection: "row"` distribuem filhos horizontalmente; os demais usam fluxo vertical. Inputs, botões, checkbox, radio, textarea e select são controles Windows nativos. `disabled` chama o estado desabilitado real do controle.

## Cascata simples

A folha da janela respeita: padrão < elemento < classe < ID < inline. Empates entre classes seguem a ordem das regras da folha, não a ordem do atributo `class`.

No mecanismo legado, a resolução continua sendo:

1. padrão do elemento;
2. `style.type()` / `style.tipo()`;
3. classes em ordem textual, com `style.class()` / `style.classe()`;
4. `style.id()`;
5. `style=style({...})` / `estilo=style({...})` diretamente no elemento.

O nível posterior sobrescreve o anterior. Não existem seletores compostos nem cascata CSS completa.

## Limites atuais

Clique, entrada, foco, teclas e mouse possuem callbacks no loop Win32. Isso não representa DOM, validação HTML nem binding reativo. Grid completo, animações, Canvas/SVG e renderizadores Web/Android continuam ausentes; recursos reconhecidos sem implementação são recusados ao abrir. `app.open()` bloqueia até o X fechar a janela, liberando controles, fontes, pincéis e o loop de eventos. Consulte `UI_COMPATIBILITY.md` para não confundir sintaxe aceita com equivalência total ao navegador.
