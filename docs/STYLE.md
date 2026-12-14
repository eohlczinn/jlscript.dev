# Biblioteca oficial `#style`

`#style` é o modelo de apresentação da JLScript. Ele guarda metadata imutável junto ao valor lógico, sem inserir ANSI na String nem converter o valor em CSS. O renderer escolhido decide como apresentar o valor; a janela nativa `#ui` continua usando o mesmo schema e a mesma metadata.

Na [UI V3](../DIAGNOSTICO_UI_STYLE_V3.md), `StyleWeb` converte esse modelo em CSS seguro para WebView2. Valores e callbacks continuam JLScript/C++; o terminal mantém seu renderer próprio. A descoberta de propriedades adicionais agora vem do mesmo schema usado pelo runtime e pelo editor. Seletores simples admitem `:hover`, `:focus`/`:foco`, `:active`/`:ativo` e `:disabled`/`:desabilitado`. Valores CSS complexos continuam usando a gramática CSS em strings, por exemplo `"repeat(3, 1fr)"`.

## Style V3: estilo aplicado a valores

O método `.style` é nativo para valores numéricos, texto, booleanos, cores, listas e objetos; ele não exige `import #style`. A factory genérica `style(...)` exige o módulo `#style`.

```jls
import #style

va conectado = true
va status = "API online"
status.style {
    se (conectado) {
        cor: #50fa7b
    } senao {
        color: #ff5555
    }
    terminal {
        negrito: true
    }
}

mostrar(status)
```

O valor continua sendo uma String: `status == "API online"`, `status.toString()` e `json.stringify(status)` usam somente o conteúdo lógico. ANSI só é criado durante `mostrar()` pelo `TerminalStyleRenderer`; `jls --no-color`, `NO_COLOR` e `JLS_NO_COLOR` suprimem as sequências. Uma lista estilizada recebe metadata na lista, não em seus elementos.

As três formas usam o mesmo modelo:

```jls
mensagem.style { cor: #50fa7b, negrito: true }
mensagem.style(cor: #50fa7b, bold: true)
style(mensagem) { cor: #50fa7b }
```

`style(estiloBase) { ... }` compõe um estilo reutilizável, e `.style(estilo)` o aplica a outro valor. Propriedades explícitas posteriores vencem as anteriores. `.limparStyle()` remove a metadata do valor e `.temStyle()` retorna `Bool`. `.styleInfo()` devolve um objeto JLScript de debug com propriedades, contextos e metadata de efeitos, sem expor objetos C++.

Os blocos usam `IfNode`, expressões, variáveis locais e funções JLScript. As chamadas de estilo passam por uma verificação conservadora de pureza: atribuições, incrementos e chamadas de módulos/objetos nativos que possam acessar recursos externos são recusados antes da avaliação. Propriedade desconhecida, tipo literal inválido e propriedade incompatível com contexto geram diagnóstico; a validação de expressões que dependem de valores em runtime ocorre durante a execução.

### Cores e aliases

Hexadecimal de 3, 4, 6 e 8 dígitos produz `ColorValue`; `#fff` representa exatamente branco RGB, e não uma cor de tema. `branco`/`white`, `preto`/`black`, `vermelho`/`red`, `verde`/`green` e `azul`/`blue` também resolvem para `ColorValue`. Aliases de propriedades apontam para a mesma definição canônica: `cor`/`color`, `fundo`/`background`, `negrito`/`bold`, `italico`/`italic`, `sublinhado`/`underline` e `opacidade`/`opacity`.

O contexto raiz contém propriedades compartilháveis. `terminal {}` e `jlshell {}` aceitam somente as propriedades de terminal suportadas (cores, negrito, itálico e sublinhado); `ui {}`, `hover {}`, `focus {}` e `active {}` permanecem metadata de UI e são adaptados ao `StyleObject` usado por `#ui`. A matriz de capacidades nativas ainda se aplica; reconhecer uma propriedade não promete que o renderer Win32 execute todos os recursos do modelo.

### Efeitos declarativos

`StyleEffectRegistry` registra nomes, aliases, contextos, argumentos e renderers previstos para `fade`, `digitar`/`typing` e `piscar`/`blink`. Nesta fase o runtime apenas valida e conserva essa metadata para inspeção e evolução futura. Os renderers atuais não executam animações e retornam erro explícito se uma metadata de efeito chegar à apresentação; `TEGS` ainda não é uma API de usuário.

### Editor, formatter e linter

O IntelliSense sugere propriedades do núcleo em blocos Style V3 e restringe as sugestões dentro de `terminal {}` e `ui {}`. `jls fmt` converte blocos simples, sem sub-blocos, como `mensagem.style{cor:#fff;negrito:true}` para uma declaração multilinha; a formatação geral ainda remove espaços finais e preserva o restante. `jls lint` usa o parser/schema para identificar propriedade desconhecida e tipos literais inválidos em blocos V3, sem executar o programa. A análise de pureza e validações dependentes de valores ainda são verificadas em runtime.

As cópias de `Value` compartilham `StyleMetadata` imutável; uma nova aplicação ou composição cria metadata mesclada (copy-on-write conceitual). A ordem de resolução em UI segue defaults < tipo < classe(s), na ordem da folha < ID < estilo inline; os valores de contexto são aplicados sobre as propriedades raiz do mesmo valor.

## Compatibilidade com Style V2

`style({...})`, `style.juntar`, `style.tema`, `style.class/type/id`, objetos livres de tema e `app.style({...})` continuam disponíveis. `style.tema` preserva tokens arbitrários como `primaria`; eles não são propriedades de estilo validadas. Consulte [UI_COMPATIBILITY.md](UI_COMPATIBILITY.md) para capacidades do renderer Win32.

```jls
import #style

va card = style({
    largura: 320,
    altura: "50vh",
    fundo: "#18181b",
    opacidade: 0.95,
    padding: [8, 16],
    layout: "flex",
    hover: { escala: 1.02 },
    transicao: { duracao: 200 ms, easing: "ease-out" }
})
```

Números em propriedades dimensionais representam pixels conceituais. Também são aceitas strings com `px`, `%`, `vw`, `vh`, `rem`, `em` e `pt`, além de `auto`. Espaçamentos aceitam um valor ou listas de um a quatro valores e são normalizados para os quatro lados.

No código novo, prefira medidas tipadas sem aspas: `800px`, `100%`, `100vh`, `2rem` ou `1.5em`. `background("#101010")`, `color("white")`, `fundo("#101010")` e `cor("white")` são formas contextuais equivalentes à sintaxe com `:`.

As propriedades possuem nomes em português e aliases em inglês, como `largura`/`width`, `fundo`/`background` e `opacidade`/`opacity`. Aliases resolvem para a mesma propriedade canônica, sem duplicar lógica.

Esta biblioteca descreve e valida o modelo visual. Aceitar `transition`, grid ou sombras em `style({...})` não significa que o renderer nativo os execute: ao abrir uma janela, capacidades não implementadas são recusadas explicitamente, inclusive dentro de `hover` e outros estados. Consulte [UI_COMPATIBILITY.md](UI_COMPATIBILITY.md).

## Propriedades disponíveis

- Dimensões: `largura`, `altura`, `minLargura`, `maxLargura`, `minAltura`, `maxAltura`.
- Caixa: `boxSizing` / `modeloCaixa` aceita `border-box` / `caixa-borda` (padrão nativo) ou `content-box` / `caixa-conteudo`. Consulte [o box model do documento](UI_VIEWPORT.md).
- Cores: `cor`, `fundo`, `opacidade` (de 0 a 1). Hexadecimal aceita `#RGB`, `#RGBA`, `#RRGGBB` e `#RRGGBBAA`; nomes e funções de cor são armazenados como texto para o renderer.
- Espaçamento: `margem`, `padding` e os quatro lados com sufixos `Topo`, `Direita`, `Baixo` e `Esquerda`. Uma lista segue a ordem topo/direita/baixo/esquerda, como em `[8, 16]`.
- Bordas e texto: `borda`, `bordaCor`, `bordaLargura`, `bordaEstilo`, `raio`, `fonte`, `tamanhoFonte`, `pesoFonte`, `estiloFonte`, `alinhamento`, `decoracao`, `alturaLinha` e `espacamentoLetras`.
- Layout: `layout` aceita `flex`, `grid`, `bloco`/`block`, `inline` e `nenhum`/`none`; `direcao`, `alinhar`, `justificar`, `gap`, `colunas` e `linhas` descrevem as opções.
- Posição: `posicao` aceita estática, relativa, absoluta, fixa ou `sticky`; `topo`, `direita`, `baixo`, `esquerda` e `zIndex` refinam a posição.
- Transformação: `escala`, `rotacao` (número em graus ou texto com `deg`/`rad`), `moverX` e `moverY`.

Os estados `hover`, `foco`, `ativo` e `desabilitado` recebem outro objeto de estilo, validado recursivamente. `sombra` e `sombraTexto` aceitam `{ x, y, blur, spread, cor }`.

```jls
va painel = style({
    layout: "grid",
    colunas: 2,
    gap: 12,
    posicao: "relativa",
    sombra: { x: 0, y: 4, blur: 20, cor: "#00000055" },
    responsivo: {
        celular: { colunas: 1, largura: "100%" },
        desktop: { largura: 1200 }
    }
})
```

`responsivo` permite nomes de breakpoint livres; a interpretação de tamanhos e aplicação de estados pertence ao futuro renderer. Em `transicao`, `duracao` e `delay` recebem número de milissegundos ou uma duração nativa como `200 ms`; `easing` e `propriedade` recebem texto.

O schema é independente do backend. No renderer Win32, `fontStyle`/`estiloFonte`,
`textDecoration`/`decoracao`, `lineHeight`/`alturaLinha`, cores `rgb(...)`, os
quatro lados de padding e `gap` horizontal possuem efeito nativo verificado.
Propriedades que ainda são apenas representadas pelo modelo estão marcadas como
`PARTIAL` ou `UNSUPPORTED` em [UI_COMPATIBILITY.md](UI_COMPATIBILITY.md); sua
presença em um `StyleObject` não deve ser confundida com efeito visual.

## Composição e temas

```jls
va tema = style.tema({ primaria: "#7c3aed", espaco: 8 })
va base = style({ largura: 200, cor: "black" })
va final = style.juntar(base, { largura: 320, raio: "8px" })
```

`style.juntar` não altera os estilos recebidos; propriedades posteriores substituem as anteriores. Temas preservam tokens livres para que renderizadores e componentes decidam como consumi-los.

`style.type("button", {...})`, `style.class("principal", {...})` e `style.id("confirmar", {...})` registram estilos reutilizáveis para a árvore `#ui`. Os aliases PT são `style.tipo` e `style.classe`.

Estilos oferecem `tem(nome)`/`has(name)`, `obter(nome)`/`get(name)` e `objeto()`/`toObject()`. `json.stringify(estilo)` também serializa o modelo normalizado. `app.style({...})` aplica estilos à janela `#ui`; `style=style({...})` ou `estilo=style({...})` aplica estilo direto a um elemento e tem prioridade sobre tipo, classe e ID. Seleção automática de temas ainda não existe.

## Diagnósticos

- `JL801`: propriedade desconhecida, com sugestão quando houver nome próximo.
- `JL802`: valor incompatível, incluindo unidades e intervalos como opacidade de 0 a 1.

O contrato C++ `StyleRenderer` fica separado do modelo. Isso impede acoplamento prematuro com CSS e permite acrescentar renderizadores sem modificar parser, AST ou sintaxe da linguagem.

## Folhas de estilo por janela

Além dos objetos e helpers legados, `app.style({ button { cor = "white" } .primario { fundo = "red" } })`
configura regras locais da janela. Propriedades usam `=` e a cascata respeita tipo < classe < ID < inline.
A ordem das regras resolve empates entre classes, independentemente da ordem no atributo.
Veja [a evolução e a matriz de limites](UI_STYLE_EVOLUTION.md).
