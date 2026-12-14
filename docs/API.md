# API HTTP no JLScript

`#api` fornece um servidor HTTP embutido e um cliente HTTP/HTTPS. O servidor usa sockets reais, mantém o interpretador JLScript serializado e atende I/O em uma fila limitada de workers.

## Servidor básico

```jls
import #api

va app = api.server({host: "127.0.0.1", port: 3000})

app.get("/usuarios/:id", func(req, res) {
    res.json({
        id: req.param("id"),
        busca: req.query("busca"),
        agente: req.header("User-Agent")
    })
})

app.listen()
```

Também continuam válidas as fábricas com uma porta numérica, por exemplo `api.criar(3000)`. Os nomes `criar`, `create`, `servidor`, `server`, `criarApi` e `criarServidor` usam a mesma implementação.

Rotas disponíveis: `get/pegar`, `post/postar`, `put/atualizar`, `patch/modificar`, `delete/remover`, `head` e `options/opcoes`. `HEAD` usa a rota `GET` equivalente quando não existe um handler HEAD explícito. `OPTIONS` automático informa `Allow`; uma rota existente chamada com método incompatível retorna 405, enquanto um caminho inexistente retorna 404.

## JSON

```jls
app.post("/usuarios", func(req, res) {
    va dados = req.json()
    res.status(201)
    res.json({criado: true, usuario: dados})
})
```

`req.json()` e `req.corpoJson()` usam o parser JSON oficial. O Content-Type deve ser `application/json`, com ou sem parâmetros como `charset=utf-8`. Body vazio resulta em `null`; JSON inválido retorna HTTP 400 e tipo incompatível retorna HTTP 415.

## Middleware e CORS

```jls
app.use(func(req, res, next) {
    res.header("X-App", "JLScript")
    next()
})

app.cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    headers: ["Content-Type", "Authorization"],
    credentials: true,
    maxAge: 600
})
```

O alias português de `use` é `usar`. O pipeline para quando o middleware não chama `next()` ou finaliza a resposta. Também é possível registrar middleware de rota entre o caminho e o handler final.

## Formulário e upload

```jls
app.post("/upload", func(req, res) {
    va foto = req.file("foto")
    foto.salvar("./uploads/foto.png")
    res.json({nome: foto.name, tamanho: foto.size})
})
```

`req.form(nome)` lê campos comuns; `req.file/arquivo(nome)` retorna o primeiro arquivo e `req.files/arquivos()` retorna todos. O objeto expõe `name/nome`, `filename`, `contentType`, `size/tamanho`, `read/ler()` e `save/salvar(caminho)`. O nome remoto é reduzido ao nome-base e nunca é usado automaticamente como destino. O limite global do body é 16 MiB, com até 64 campos, oito arquivos e 1 MiB por campo textual.

## Streaming e arquivos

```jls
app.get("/eventos", func(req, res) {
    res.stream("primeiro\n")
    res.stream("segundo\n")
    res.end()
})

app.get("/download", func(req, res) {
    res.file("./arquivos/video.mp4")
})
```

`stream()` escreve chunks HTTP imediatamente e usa `Transfer-Encoding: chunked`; `end/finalizar()` envia o chunk final. `file/arquivo()` lê o arquivo em blocos de 64 KiB, sem carregá-lo inteiro na memória. Status e headers não podem ser alterados após o início da resposta.

## Rede e segurança

O padrão permanece `127.0.0.1`. Para expor explicitamente na LAN:

```jls
va app = api.server({host: "0.0.0.0", port: 3000})
```

Nesse modo o terminal avisa que a exposição está ativa e lista endereços IPv4 obtidos das interfaces locais. Use autenticação e um proxy reverso com TLS em produção.

O servidor aceita keep-alive HTTP/1.1, semântica HTTP/1.0, request chunked, até 100 requests por conexão, timeout ocioso de cinco segundos, no máximo 64 conexões aguardando e quatro workers de I/O. A execução dos callbacks JLScript é serializada para proteger `Interpreter`, `Scope` e `Value`.

## Request e Response

Request: `method/metodo`, `path/caminho`, `url/originalUrl`, `body/corpo`, `header/cabecalho`, `param/parametro`, `query/consulta`, `json/corpoJson`, `form`, `file/arquivo`, `files/arquivos` e `remoteAddress/enderecoRemoto`.

Response: `status`, `send/enviar`, `json`, `header/cabecalho`, `stream`, `file/arquivo` e `end/finalizar`.

## Cliente

```jls
va resposta = api.requisitar(
    "POST",
    "https://servico.exemplo/usuarios",
    {nome: "Lucas"},
    {Authorization: "Bearer token"}
)
```

O resultado contém `ok`, `sucesso`, `status`, `corpo/conteudo`, `cabecalhos`, `tempoMs`, `bytes` e `erro`. O cliente continua separado do servidor e suporta HTTP/HTTPS com GET, POST, PUT, PATCH, DELETE e HEAD.
