# Evolução incremental de `#ui` e `#style`

> Registro da etapa Win32 anterior. A modernização posterior com WebView2, seus testes e limitações estão em [DIAGNOSTICO_UI_STYLE_V3.md](../DIAGNOSTICO_UI_STYLE_V3.md).

Este documento acompanha o pedido de 17/10/2026. **Não representa um navegador nem implementação completa do padrão HTML/CSS.** Nenhum código é publicado ou enviado a serviços externos.

A etapa posterior de body, defaults, viewport e menu de desenvolvimento está em
[UI_VIEWPORT.md](UI_VIEWPORT.md). Os resultados abaixo registram a etapa original;
o novo documento distingue validação do modelo e conferência visual pendente.

## Organização e plano

1. `src/std/ui/ui_schema.*`: nomes canônicos, categorias, aliases contextuais, atributos e hierarquia em uma fonte compartilhada. Parser e interpretador deixam de manter listas independentes.
2. `src/frontend/parser/ui_style.cpp` e `src/frontend/ast/ast.hpp`: gramática contextual, atribuição de conteúdo e `StyleSheetNode`, preservando os nós antigos de objeto/elemento.
3. `src/std/style/style_sheet.*`: regras imutáveis por janela. Reutiliza `StyleObject`, normalização de `StyleModule`, `StyleSchema` e composição de `StyleRegistry`.
4. `src/runtime/interpreter/ui.cpp`: avaliação das propriedades, validação dos IDs e retenção de funções reais para eventos. Construir a árvore não executa handlers.
5. `src/std/ui/ui_renderer.cpp`: adaptação Win32 existente, imagem usando o decoder interno `UIBitmap`, eventos, estados e dimensões. Não adiciona Chromium/Electron.
6. Testes de gramática/runtime e cascata; verificação da janela real; atualização dos exemplos e da matriz de capacidades.

Os estilos de `app.style({ seletor { ... } })` ficam em `UIWindowSpec::sheet`, não no registro global. Os helpers legados `style.class/type/id` continuam disponíveis para compatibilidade; seu escopo histórico continua global/thread-local. Para isolamento entre aplicações, use a folha da própria janela.

## Sintaxe

```jls
import [#ui, #style]
va app = ui.janela()
func salvar(evento) { mostrar(evento.id) }
app.ui({
    main(classe = "pagina") {
        h1(id = "titulo") = "Minha aplicação"
        button(id = "salvar", class = "botao primario", click = salvar) = "Salvar"
    }
})
app.style({
    main { padding = 24px }
    button { cor = "white" }
    .botao { cor = "yellow" }
    .primario {
        fundo = "#202020"
        hover { fundo = "#303030"; escala = 1.02 }
        active { escala = 0.98 }
    }
    #salvar { cor = "red" }
})
app.abrir()
```

Regras de mesma especificidade seguem a ordem da folha, **não a ordem das classes no atributo**. Precedência: componente < elemento < classe < ID < inline. IDs repetidos na mesma árvore geram `UIIdError`; IDs iguais em árvores de janelas distintas são permitidos.

Propriedades podem ser separadas por linha, vírgula ou ponto e vírgula. As formas antigas `cor: "red"`, `cor("red")`, `text("texto")`, `text = "texto"`, `btn { text = "texto" }`, `style({...})`, `style.tema/theme({...})` continuam disponíveis.

O exemplo executável está em `examples/ui/ui_stylesheet.jls`. Ele usa uma imagem PNG real, um campo de entrada e um botão cujo handler altera a variável da sessão. Fechar a janela devolve o programa ao runtime.

## Capacidades e limites desta etapa

| Recurso | Estado |
|---|---|
| Elementos do catálogo do pedido | Schema central; elementos sem renderer geram erro explícito ao abrir |
| Conteúdo com `=` e atributos antes do conteúdo | Parser e runtime, sem caso especial só para text/button |
| Tipo/classe/ID, múltiplas classes e inline | Cascata por janela |
| Imagem local PNG/JPEG/BMP | Decoder interno `UIBitmap`, transparência composta e tamanho visual/natural separados |
| `hover/focus/active/disabled/checked` | Máquina de estados de controles Win32; conferência visual ainda pendente. Selected e opções têm os limites descritos na matriz |
| Click, entrada/change, foco, teclas, mouse e submit | Callbacks JLScript no loop Win32; não são código em strings |
| `px`, `%`, `vw/vh`, `rem/em`, `pt`, `vmin/vmax` | Valores tipados; pt usa 96 DPI lógicos |
| `svw/svh/lvw/lvh/dvw/dvh` | Mapeados à viewport nativa, que não possui barras de navegador |
| `ch/ex`, ângulos | Valores tipados; aplicação que não existe no Win32 deve ser recusada, não simulada |
| `s/ms` | Durações existentes; não implicam motor de animação |
| Áudio/vídeo/canvas/iframe/embed/object | Estrutura reconhecida; renderer nativo especializado ainda ausente, abertura retorna `UIRendererError` |
| Picture | Fallback img; seleção responsiva por media ainda recusada |
| Datalist, input date/time/file/range/color | Schema preparado; comportamento especializado ainda não entregue |
| CSS adicional (grid avançado, filtros, animações, scroll etc.) | Modelo separado da capacidade nativa; propriedades novas sem implementação são recusadas ao abrir |
| Gradientes, seletores compostos, descendentes, atributos e media queries | Ainda não implementados |
| Hot reload, renderer Web/Android/Linux/macOS | Ainda não implementados |

Eventos entregam objeto com `type`, `id`, `value`, `checked`, `keyCode` quando aplicável. Select entrega o valor da opção (lista no modo múltiplo). Form submit é um evento local: não efetua uma requisição HTTP nem implementa validação de formulário de navegador. O campo de e-mail é um editor de texto; a validação do endereço continua responsabilidade do código.

O decoder interno `UIBitmap` preserva PNG/JPEG/BMP para `img`, sem importar bibliotecas públicas de imagem. Não há dependência nova de navegador. As regras ficam em `StyleSheet`, mas controles Win32 e estilos legados continuam com suas limitações: migrar para a folha local melhora o isolamento; não fornece paridade automática com CSS.

O modelo aceita mais recursos que o renderer. Consulte `UI_COMPATIBILITY.md`: reconhecer uma propriedade ou tag **não** certifica equivalência com HTML/CSS. Não anunciar esta fase como “todo HTML e CSS funcionando”.

## Arquivos afetados e dependências

| Camada | Arquivos desta evolução |
|---|---|
| Parser/AST | `src/frontend/parser/ui_style.cpp` (novo), `calls.cpp`, `expressions.cpp`, `parser.hpp`; `src/frontend/ast/ast.hpp` |
| Runtime e compilador | `src/runtime/core/style_length.hpp`; `src/runtime/interpreter/ui.cpp`, `interpreter.cpp`, `interpreter.hpp`; `src/compiler/bytecode_compiler.cpp` |
| Schema e árvore | `src/std/ui/ui_schema.hpp/.cpp` (novos), `ui_element.hpp` |
| Janela/renderer | `src/std/ui/ui_module.cpp`, `ui_renderer.hpp/.cpp`; acesso const ao bitmap em `src/std/ui/ui_bitmap.hpp` |
| Estilos | `src/std/style/style_sheet.hpp/.cpp` (novos), `style_schema.hpp/.cpp`, `style_registry.cpp`, `style_module.cpp` |
| Diagnósticos/build | `src/diagnostics/jerror.cpp`, `CMakeLists.txt` (integração dos alvos e testes) |
| Extensão | `vscode-extension/scripts/generate-library-metadata.js`, `generated/library-metadata.json`, `tests/metadata.test.js` |
| Testes novos | `tests_oficioal/integration/runtime/test_ui_stylesheet.py`, `tests_oficioal/unit/ui_style_sheet_test.cpp` |
| Exemplo/documentação | `examples/ui/ui_stylesheet.jls`, este documento, `docs/UI.md`, `docs/STYLE.md`, `docs/UI_COMPATIBILITY.md` |

A extensão continua enviando programas de UI para terminal visível, separado do modo JLS AI. O catálogo é gerado na compilação da extensão, não lido do checkout em produção. Não foi publicada nova versão no Marketplace.

O schema não depende de Win32; o interpretador depende do schema e dos objetos de estilo; somente o renderer depende dos controles Windows e do bitmap do módulo de imagem. O principal limite de manutenção permanece o renderer concentrado em um arquivo: as próximas capacidades de mídia/layout devem ganhar implementações especializadas, não novos blocos de HTML simulados.

Para testar o exemplo no checkout, execute `build/jls.exe run examples/ui/ui_stylesheet.jls`. A instalação atualizada também pode executar `jls run examples/ui/ui_stylesheet.jls` a partir da raiz do projeto.

## Validação e entrega local

- Build/link: `cmake --build build --target jls jls_ui_style_sheet_unit jls_exception_parser_unit jls_return_alias_parser_unit --parallel 4`.
- CTest selecionado: 24/24 passaram, incluindo compatibilidade de estilos/UI, aliases de retorno, parser e integração do JLShell Registry.
- Suíte nova do runtime: 10 métodos de teste com múltiplos casos reais, sem mock do executável. A composição/cascata também é exercitada pelo alvo C++ `jls_ui_style_sheet_unit`.
- Extensão: `npm run compile` e `npm test` passaram; metadados regenerados e validados novamente após as últimas alterações.
- Exemplo validado por lint; geração `.jlb` e `verify-bytecode` passaram. A CLI atual ainda não executa `.jlb`: executar a UI continua sendo `jls run arquivo.jls`.
- Cópias atualizadas em `build/jls.exe`, `bin/jls.exe` e na instalação local em `%LOCALAPPDATA%/Programs/JLScript/bin/jls.exe`; versão preservada em 3.2.0. Backup dos executáveis anteriores na subpasta `backups/ui-stylesheet-20261017-210849` da instalação.
- Não houve publicação, push ou envio de código a serviços externos. A conferência visual descrita na matriz continua pendente.
