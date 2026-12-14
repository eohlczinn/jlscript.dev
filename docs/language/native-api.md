# HTTP nativo e fluxos assíncronos

`api` está disponível no Core. `api(url)` cria um `ApiClient`; fazer uma
requisição devolve um `ApiRequest`. Importar `#api` acessa a mesma instância do
módulo, incluindo o servidor existente (`api.server` / `api.servidor`).

```jls
fluxo func carregar() {
    tenta {
        va res = aguarda api.get("http://127.0.0.1:8787/users")
        se (!res.ok) { lanca erro("HTTP " + res.status) }
        mostrar(res.dados)
    } pegar(falha) {
        mostrar(falha.tipo)
        mostrar(falha.mensagem)
    } fim {
        mostrar("Finalizado")
    }
}
carregar()
```

Para iniciar uma API real JLScript local, execute
`jls run examples/api/native_server.jls` em um terminal. Em outro, execute
`jls run examples/api/native_post.jls`. Encerre o servidor com Ctrl+C.

## Cliente, endpoints e configuração

```jls
va backend = api("http://127.0.0.1:8787/api")
backend.cfg({
    timeout: 5000,
    headers: {Accept: "application/json"},
    query: {pagina: 1}
})
va request = backend.get("/users")
```

A URL final é `/api/users?pagina=1`: o endpoint é anexado à base, inclusive
quando começa com `/`. Um endpoint HTTP/HTTPS absoluto substitui a base.
Uma base que já contém query ou fragmento pode ser usada diretamente; para
anexar endpoints a ela, remova esses componentes e utilize `query` na configuração.

`cfg(Object)` mescla configurações e retorna `null`. Não inicia tráfego. Cada
requisição captura uma cópia imutável da configuração antes de entrar na fila;
alterações posteriores não modificam requisições já criadas. Configuração
inválida falha sem modificar os defaults anteriores.

| Opção | Comportamento |
|---|---|
| `headers` / `cabecalhos` | Object de nomes e valores String; nomes sem distinção de caixa |
| `query` | Object de primitivos ou listas de primitivos; listas repetem a chave |
| `timeout` | Timeout do transporte em ms ou Duration, de 1 a 600000; padrão 5000; a espera na fila não está incluída |
| `redirects` / `redirecionar` | Boolean; padrão `true` |
| `maxRedirects` | Inteiro de 0 a 20; padrão 5 |
| `maxResponseBytes` | Limite do corpo recebido e descomprimido; padrão 16 MiB, máximo 64 MiB |
| `maxRequestBytes` | Limite do corpo enviado; padrão 16 MiB, máximo 64 MiB |

Headers são mesclados sem distinção de caixa. Query substitui valores da mesma
chave nos defaults e é adicionada à query já presente na URL; caracteres UTF-8
são codificados por byte com percent-encoding. URLs têm limite de 16 KiB.
O limite agregado de headers é 64 KiB. Nomes inválidos, CR/LF e caracteres de
controle são rejeitados. O User-Agent padrão é `JLScript/<versão>`.

## Assinaturas e corpo

| Chamada | Significado |
|---|---|
| `client.get()` / `client.delete()` | Recurso da URL base |
| `client.get(endpoint)` | Endpoint anexado à base |
| `client.get(config)` | URL base com configuração específica |
| `client.get(endpoint, config)` | Endpoint e configuração |
| `client.post(data)` | Corpo para a URL base |
| `client.post(endpoint, data)` | Corpo para o endpoint |
| `client.post(data, config)` | Corpo não String para a base e configuração |
| `client.post(endpoint, data, config)` | Forma completamente explícita |

`put` e `patch` usam as mesmas formas de `post`; `delete` usa as de `get`.
Com dois argumentos e o primeiro String, ele **sempre é um endpoint**. Para
enviar texto à base com configuração, prefira `client.req({body: texto, ...})`.
Não há tentativa de adivinhar se esse primeiro texto é URL ou corpo.

Object/List e primitivos são serializados como JSON; são acrescentados
`Content-Type: application/json` e `Accept: application/json` se não definidos.
String é enviada como texto bruto, Bytes como binário. Defina o MIME nesses
casos quando necessário. Objetos nativos e funções não são corpos JSON.

Uma chamada sem terceiro argumento também aceita um **envelope reservado**
`{body: ..., headers: ..., timeout: ...}`. `corpo` é alias de `body`.
As demais chaves desse envelope devem ser opções reconhecidas. Para enviar um
Object que contém uma chave literal `body` como JSON, use a forma explícita:
`client.post("", {body: "valor"}, {})`.

```jls
va request = api.req({
    url: "http://127.0.0.1:8787/users",
    method: "POST",
    body: {nome: "Lucas"},
    headers: {"X-Client": "JLScript"},
    timeout: 2 seconds
})
```

`req` aceita `method` / `metodo` (padrão GET), `body` / `corpo`, URL e as
opções acima. Os verbos suportados são GET, POST, PUT, PATCH, DELETE e HEAD.
Os atalhos `api.get(url, config)`, `api.post(url, data)` etc. usam o mesmo
cliente e transporte. `api.req` exige URL; `client.req` pode reutilizar a base.

## Requisição e resposta

Um `ApiRequest` tem os pares de propriedades:

| Português | Inglês | Significado |
|---|---|---|
| `carregando` | `loading` | Ainda pendente |
| `feito` | `done` | Concluiu com resposta; inclui HTTP 4xx/5xx |
| `falhou` | `failed` | Falha de transporte/conversão/callback |
| `cancelado` | `cancelled` | Cancelamento explícito |
| `metodo` | `method` | Verbo HTTP |
| `tempo` | `time` | Milissegundos |
| `erro` | `error` | Erro estruturado, ou null |

O tempo do request inclui fila e entrega ao interpretador; o tempo da resposta
mede o transporte. Ambos param ao concluir a operação.
Também expõe `url`, `status` (zero antes da resposta) e `res` (resposta ou
null). Os aliases consultam a mesma operação. `cancel()` / `cancelar()` sinaliza
o transporte e liquida a operação uma única vez; retorna `false` depois de
concluída ou cancelada. Cancelar apenas uma continuação não cancela outros
observadores do request original; para interromper a rede, cancele esse request.

`ApiResponse` expõe `status`, `ok`, `url`, `metodo/method`, `headers`,
`tipo/type` (MIME), `tamanho/size` (bytes), `tempo/time` (ms), `dados/data`.
`headers` é um Object imutável com acesso sem distinção de caixa:
`res.headers["Content-Type"]` e `res.headers["content-type"]` são equivalentes.
HTTP 4xx/5xx entrega resposta normalmente, com `ok=false`; não perde o corpo.

Conversão automática de `dados/data`:

- JSON (`application/json`, `+json`): Object, List ou primitivo real JLScript.
- `text/*`, XML e JavaScript: String UTF-8 validada.
- Outros MIME ou MIME ausente: Bytes.
- Corpo vazio / status 204: null.

`.json()` analisa e mantém em cache; `.txt()` exige UTF-8 válido; `.bytes()`
retorna Bytes. São métodos sem argumentos. JSON malformado, UTF-8 inválido,
surrogate isolado e profundidade JSON acima de 128 níveis são rejeitados.

## Fluxos e pipelines

| Português | Inglês |
|---|---|
| `fluxo func` | `async func` |
| `aguarda` | `await` |
| `tenta` | `try` |
| `pegar` | `catch` |
| `entao` | `then` |
| `fim` | `finally` |
| `lanca` | `throw` |
| `erro(texto)` | `error(texto)` |

As formas antigas `tente/capture/finalmente` continuam disponíveis.
Os novos aliases são contextuais; nomes como `fim` continuam válidos como
variáveis, parâmetros e métodos. O uso `aguarda(...)` é a construção await;
evite utilizar esse nome para uma função comum.

Funções `fluxo/async` nomeadas e anônimas retornam um valor assíncrono. Seu
corpo executa no dispatcher proprietário do interpretador. `aguarda/await`
exige esse contexto; fora dele resulta em `AsyncContextError`, inclusive no
top-level do REPL. Envolva o código em uma função e chame-a.
Uma função comum chamada por um fluxo não herda permissão de await.

```jls
api("http://127.0.0.1:8787/users").get()
    .entao(func(res) { retorne res.dados })
    .entao(func(dados) { mostrar(dados) })
    .pegar(func(falha) { mostrar(falha.mensagem) })
    .fim(func() { mostrar("Finalizado") })
```

Cada etapa retorna uma continuação. Retornos são encaminhados; retornos
assíncronos são assimilados. Falhas pulam etapas de sucesso e chegam a pegar.
Fim executa no sucesso, falha e cancelamento, preservando o resultado anterior;
uma falha durante a limpeza substitui esse resultado. Cancelamento pode ser
capturado e recuperado por pegar. Await e múltiplos observadores não repetem
a requisição. Rejeições não tratadas são reportadas ao terminar a execução.

Workers fazem apenas transporte. Values, JSON e closures são manipulados no
thread proprietário. São quatro workers reutilizáveis por interpretador e uma fila de até 128
operações aguardando. Saturação resulta em `AsyncQueueError`. O término normal
aguarda operações; o encerramento cancela transportes e junta todos os workers
antes de destruir escopos e AST. Não há threads detached.

## Erros e segurança

Falhas capturáveis incluem `ApiUrlError`, `ApiConnectionError`, `ApiDnsError`,
`ApiTlsError`, `ApiTimeoutError`, `ApiJsonError`, `ApiCancelError`, `ApiBodyError`
e `ApiHeaderError`. HTTP 4xx/5xx não gera `ApiHttpError` automaticamente.
O erro contém `tipo/type`, `mensagem/message`, `url` sem query/credenciais,
`metodo/method`, `status`, `timeout` e `cancelado/cancelled`.

A validação do cliente, dos argumentos e da configuração é síncrona: utilize
`tenta/try` para esses erros. Depois da criação do request, falhas de transporte
e conversão são rejeições capturáveis por `pegar/catch` ou `aguarda/await`.

Somente HTTP/HTTPS são permitidos. Credenciais na URL são rejeitadas. TLS tem
verificação de certificado e host habilitada; usa a trust store nativa no
Windows. Não há opção para desabilitar essa validação. Redirects têm timeout
total e limite de saltos; **mudança de origem (protocolo, host ou porta) é
bloqueada**, evitando encaminhar Authorization, cookies ou headers secretos.
301/302 convertem POST para GET; 303 converte para GET, exceto HEAD; 307/308
preservam verbo/corpo. Não existe cookie jar automático.

O runtime não imprime requisições, headers ou corpos. A representação de
cliente/request/response omite informações sensíveis. A propriedade explícita
`url` contém o endereço utilizado: não a imprima se incluir segredos. Esses
objetos nativos não podem ser serializados como JSON; serialize `res.dados`.

## Compatibilidade e limites

O servidor e os helpers síncronos legados de `#api` são preservados:
`api.obter`, `api.consultar`, `api.requisitar`, `api.enviarJson` e outros.
O builtin global antigo `api(url)` passa a ser sombreado pelo módulo callable;
para a operação síncrona antiga, use `requisitar("GET", url)` ou `api.obter(url)`.
As assinaturas e os formatos de resultado desses helpers permanecem; eles
também passam pelo transporte compartilhado, com seus defaults de timeout de
5 segundos e limite de resposta de 16 MiB. Para configurar esses limites,
utilize o novo cliente.

O executor normal usa Output para clientes sem entrada interativa; criar um
servidor com `api.server/servidor` seleciona terminal. A extensão fornece
completação, assinaturas, hover, cores e snippets. Conteúdo de JSON remoto
permanece dinâmico no editor; campos não são inventados.

Não estão implementados nesta interface: streaming incremental público,
upload multipart de cliente, websocket, GraphQL dedicado, cache HTTP, retries
automáticos ou persistência de cookies. O backend libcurl pode negociar
HTTP/2 conforme seu build e o servidor; esta interface não garante esse
protocolo. Cancelamento depende do transporte observar o sinal de progresso,
não de encerrar uma thread à força. Os backends experimentais `.jlb`/C++ não
compilam fluxos; apresentam diagnóstico e orientam usar `jls run`.
