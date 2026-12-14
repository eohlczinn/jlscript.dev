# JLScript Web Engine V2 — atualização incremental

Escopo: backend `jls dist ... --target wasm`, mantendo o código do aplicativo em JLScript. Esta atualização não substitui o motor Native Build, o interpretador completo, as bibliotecas de IA ou os arquivos de terceiros. Base: `JLScript-SRC-Evolucao-Completo.zip` (06/12/2026).

## 1. Gradientes, glassmorphism, animações e responsividade

```jls
app.style({
    .painel {
        fundo = "linear-gradient(135deg, #09090b, #221037, #0c2833)"
        backdropFilter = "blur(16px)"
        border = "1px solid rgba(255,255,255,0.15)"
        animation = "suave 400ms ease-out"
        responsivo {
            mobile { padding = 12px; }
            tablet { padding = 18px; }
            desktop { padding = 24px; }
            "800px" { raio = 12px; }
        }
        keyframes {
            suave {
                from { opacity = 0; transform = "translateY(8px)"; }
                "50%" { opacity = 0.5; }
                to { opacity = 1; transform = "translateY(0px)"; }
            }
        }
    }
});
```

- `fundo`, `background`, `backgroundImage`/`imagemFundo`: gradientes lineares, radiais, cônicos e repetidos; `rgb`, `rgba`, `hsl`, `hsla`.
- `backdropFilter`, `filter`, `transform`, `transformOrigin`, `animation`/`animacao`, `animationName`, `animationDuration`, `animationDelay`, `animationIterationCount`, `animationTimingFunction`, `animationFillMode`, `animationDirection`, `animationPlayState`.
- `whiteSpace`, `overflowWrap`, `overflowX/Y`, `flex`, `flexShrink`, `flexBasis`, `scrollBehavior`, `resize`, `textOverflow`, `borderColor`, `borderWidth`, `borderStyle`, `aspectRatio`, `alignSelf`, `objectFit` e propriedades de fundo adicionais.
- Funções CSS permitidas explicitamente incluem `calc`, `min`, `max`, `clamp`, `repeat`, `minmax`, transformações e filtros comuns. Não se aceita CSS cru, URL externa, escapes ou delimitadores de injeção. Valores de funções são textos, não expressões JLScript.
- `responsivo`/`responsive`: `mobile`/`celular` <=600px, `tablet` 601–1024px, `desktop` >=1025px ou chave de texto `"Npx"` (max-width). `keyframes`/`quadrosChave`: `from`, `to` ou percentual entre aspas. Nomes de animação são globais no CSS gerado, devem ser únicos; prefixo `jls-` reservado ao runtime.
- Respeita `prefers-reduced-motion`.

## 2. Componentes reutilizáveis e inserção dinâmica

```jls
func mensagemChat(identificador, conteudo) {
    app.montar("chat", {
        article(id=identificador, classe="mensagem") {
            p = conteudo
        }
    });
}

func enviar() {
    mensagemChat("msg-1", app.valor("entrada"));
    app.rolar("chat");
}
```

`app.montar(id, { ... })` insere uma árvore UI declarativa no elemento indicado. Pode ser chamado dentro de funções JLScript que recebem parâmetros. IDs precisam ser únicos, e o elemento pai já precisa existir. Use `app.limparElemento(id)` (`clearElement`) para remover os filhos; `app.removerElemento(id)` (`removeElement`) para remover o próprio nó. O `app.uiAppend({ ... })` existente continua montando na raiz. Valores dos parâmetros de componentes são snapshots; reatividade de referências globais no `app.ui` original permanece. Não há diff virtual DOM, componentes encapsulados ou lifecycle completo neste patch.

`app.rolar(id)` / `app.scroll(id)` rola para o final no próximo frame; segundo argumento `"inicio"`/`"top"` ou `"fim"`/`"bottom"`. O container deve ter dimensão e overflow rolável.

`readonly`, `readOnly` e `somenteLeitura` passam pelo mesmo atributo canônico. O runtime WASM aceita o atributo normalizado em nós estáticos e atualização dinâmica.

## 3. Listas no WASM

42 operações com os aliases oficiais do catálogo de coleções do JLScript. A tabela C++ lê `collection_methods.def` para compartilhar nomes e aridades. Exemplos:

```jls
va mensagens = [];
mensagens.adicionar({role: "user", content: "Olá!"});
mostrar(mensagens.tamanho());

func dobro(n) { retorne n * 2; }
va numeros = [1, 2, 3];
va resultado = numeros.mapear(dobro);
mostrar(resultado);
```

| Português | Inglês |
| --- | --- |
| tamanho, vazia | length, empty |
| adicionar, adicionarInicio, estender, inserir | append, prepend, extend, insert |
| remover, removerEm, retirar, retirarInicio, limpar | remove, removeAt, pop, shift, clear |
| contem, tem, indiceDe, ultimoIndiceDe, contar | contains, has, indexOf, lastIndexOf, count |
| primeiro, ultimo, pegar, definir, fatiar | first, last, get, set, slice |
| copiar, clonar, inverter, juntar, paraTexto, concatenar | copy, clone, reverse, join, toString, concat |
| mapear, filtrar, encontrar, encontrarIndice | map, filter, find, findIndex |
| algum, todos, paraCada | some, every, forEach |
| soma, media, minimo, maximo | sum, average, min, max |
| combinar, enumerar, paresAdjacentes, janelas | zip, enumerate, pairwise, windows |

Callbacks devem ser funções nomeadas com zero a três parâmetros (valor, índice, lista original). Iteração sobre snapshot; mutações explícitas são permitidas dentro de callbacks. O limite de execução do WASM já existente (512 ticks por evento) continua válido; listas grandes com callbacks podem exceder esse limite. Limite de 65.536 itens por lista criada/modificada pelas operações; proteção contra ciclos. Ainda não há suporte a todos os métodos do interpretador, lambdas ou pipeline `>>` no backend WASM. Representações textuais de estruturas e valores de verdade mantêm as convenções do runtime WASM, que ainda não são integralmente equivalentes ao interpretador.

## 4. Markdown seguro

```jls
app.markdown("resposta", "# Título\n\n**Negrito** e `codigo`");
```

Alias `renderMarkdown`. Suporta títulos, parágrafos, negrito, itálico simples, código inline, blocos de código, listas, citações e links HTTP(S). Não executa HTML, scripts ou atributos de eventos; não utiliza `innerHTML`. Links perigosos ficam como texto. Não implementa CommonMark/GFM completo, tabelas, realce de sintaxe, matemática ou Markdown recursivamente aninhado. O método substitui os filhos do alvo; use um container dedicado, não o chat inteiro.

## 5. Streaming de IA

```jls
va resposta = "";
func receberParte(pacote) {
    va delta = pacote.choices[0].delta.content;
    if (delta != null) {
        resposta = resposta + delta;
        app.markdown("resposta", resposta);
        app.rolar("chat");
    }
}
func terminou() { app.skeleton("espera", false); }
func falhou(erro) {
    app.skeleton("espera", false);
    app.texto("status", erro);
}
func consultar() {
    resposta = "";
    app.skeleton("espera", true);
    app.stream("/v1/chat/completions", {
        method: "POST",
        timeout: 60000,
        format: "sse",
        body: {model: "qwen2.5-coder:0.5b", stream: true, messages: [{role: "user", content: "Olá"}]}
    }, receberParte, terminou, falhou);
}
```

`app.stream(url, opcoes, aoTrecho, aoFim, aoErro)` / `app.transmitir`: formatos `sse` (objetos JSON em `data:`, inclui marcador `[DONE]`), `ndjson` (JSON por linha) ou `text` (fragmentos de texto). Decodificação UTF-8 incremental, suporte a LF/CRLF/CR, propagação de erro HTTP, timeout total até 60 s, resposta limitada a 4 MiB, 8.192 eventos e oito requisições concorrentes. O callback SSE recebe o envelope JSON do provedor, não só o texto. O exemplo acima assume `choices[0]` presente; para provedores que emitem eventos de uso ou metadados sem choices, adapte o callback. Não há cancelamento manual nem reconexão automática ainda.

HTTPS e mesma origem local continuam permitidos. HTTP entre `localhost` e `127.0.0.1`/portas diferentes é aceito apenas quando a página está em host loopback; CORS do provedor continua obrigatório. O preview serve arquivos e não fornece um modelo de IA nem implementa a rota `/v1/chat/completions`. Use um backend real na mesma origem ou provedor local configurado. Chaves secretas devem permanecer no backend, nunca no `.jls` que será distribuído ao navegador.

## 6. Skeleton loading

```jls
app.skeleton("espera", true);
app.skeleton("espera", false);
```

Alias `app.carregamento`. Marca o elemento com `aria-busy` e aplica shimmer com gradiente e animação; respeita movimento reduzido. O elemento visual `skeleton()` também recebe a aparência inicial. Use um container de placeholder dedicado, com dimensões ou `minHeight`; não marque um formulário interativo inteiro.

## 7. Build e teste

No Windows, compile o runtime a partir da raiz do repositório com um `jls` de bootstrap. Para gerar o `.wasm`, tenha `clang` e `wasm-ld` disponíveis no `PATH`.

```powershell
jls build --strict --fast-cache --parallel auto
.\build\jls.exe dev .\examples\web-engine\app.jls --backup --port '9000-9010,auto'
```

`dev` gera `dist` e inicia o preview. `--backup` guarda o `dist` anterior antes de publicar a nova compilação. Se `dist` já existir, também é possível abrir o preview diretamente:

```powershell
.\build\jls.exe preview --wasm --port 9000
.\build\jls.exe preview --wasm --dir .\dist --port '9000,9010-9020,auto'
.\build\jls.exe preview --wasm --port auto
```

Abra no navegador o endereço exibido no terminal. Cada preview escuta em uma porta no endereço local `127.0.0.1`. Por padrão, o CLI tenta `8080` a `8084` e depois delega a escolha ao sistema. Uma porta fixa exige que ela esteja livre. Listas e intervalos são tentados em ordem, com até 256 portas explícitas entre `1024` e `65535`. `auto` ou `0` pode aparecer como última opção. Use um terminal por preview para manter vários ativos.

O loader compartilhado inicia a compilação durante o download quando o navegador oferece `WebAssembly.instantiateStreaming` e o servidor entrega `application/wasm`. Em outros servidores, o loader mantém a opção de compilar após baixar o arquivo. O preview local serve os arquivos gerados com `Cache-Control: no-store`, aceita `HEAD` e permite query strings nos arquivos estáticos.

Para verificar as portas e o carregamento real do aplicativo no Chrome ou Edge do Windows:

```powershell
python .\tests_oficioal\integration\universal\test_wasm_preview.py .\build\jls.exe --browser 'C:\Program Files\Google\Chrome\Application\chrome.exe'
```

O exemplo `web-engine/app.jls` testa componentes e listas. Os botões de streaming usam as rotas `/stream`, `/text`, `/ndjson` e `/falha` do servidor de testes.

Teste automatizado Linux (G++, Clang/wasm-ld, OpenSSL dev, Node, Python Playwright, Chromium):

```bash
bash tests_oficioal/web-engine/build.sh /tmp/jls-web-test
python tests_oficioal/web-engine/browser.py /tmp/jls-web-test/site
# Ambiente restrito sem acesso ao servidor local:
python tests_oficioal/web-engine/browser.py /tmp/jls-web-test/site --fixture
python tests_oficioal/web-engine/negative.py /tmp/jls-web-test/generate
```

`--fixture` executa o WASM real em Chromium com `ReadableStream` de dados simulados. O teste sem essa opção usa o servidor HTTP local da própria suíte. A cobertura de inferência e a paridade completa com o interpretador e a UI desktop permanecem fora desse teste.
