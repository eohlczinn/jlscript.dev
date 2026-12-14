# WhatsApp oficial no JLScript

`#whatsapp` oferece abertura de conversas por `wa.me`, uma sessão local para eventos e envio autenticado, e a Cloud API para contas Meta autorizadas.

## Conversa sem API: equivalente a `window.open(wa.me)`

```jls
import #whatsapp

va url = whatsapp.link("+55 (11) 99999-9999", "Olá! 🚀")
mostrar(url)
whatsapp.abrirConversa("+55 (11) 99999-9999", "Olá! 🚀")

// Inglês: mesmo comportamento, sem implementação duplicada.
// whatsapp.link(phone: "+55 (11) 99999-9999", message: "Hello!")
// whatsapp.openChat(phone: "+55 (11) 99999-9999", message: "Hello!")
```

- `link/ligacao(phone, message: "")` gera uma URL `https://wa.me/<numero>?text=<texto>`. Não abre aplicativo nem faz requisição HTTP.
- `abrirConversa/openChat(phone, message: "")` entrega essa URL ao aplicativo ou navegador padrão e retorna a URL. `chat`, `open` e `abrir` têm o mesmo comportamento.
- Os parâmetros aceitam `phone/telefone/numero` e `message/texto/mensagem`.
- O telefone deve ter DDI, 8 a 15 dígitos e nenhum zero inicial. `+`, espaços, parênteses, ponto e hífen são removidos; o DDI não é adivinhado.
- Texto UTF-8, acentos, quebras de linha e emoji são codificados como `encodeURIComponent`, sem transformar espaço em `+`.

O WhatsApp abre com o texto preenchido e o usuário confirma o envio no aplicativo. Assim como com `window.open()`, a conta é a que já está aberta no aplicativo ou navegador. Esse fluxo independe do conector local e da Cloud API.

O teste `tests_oficioal/modules/whatsapp/whatsapp_link_real.jls` verifica URLs e argumentos reais em PT/EN sem abrir o navegador do usuário. `whatsapp_chat_mock` verifica o encaminhamento ao abridor de URL injetado e o retorno String, sem abrir navegador. A integração visual com o aplicativo padrão permanece manual.

`jls run examples/libraries/whatsapp_link.jls` é um exemplo executável sem credenciais:
imprime o link. A chamada de abertura está comentada para você decidir quando
abrir o aplicativo e confirmar o envio; não usa métodos de sessão inexistentes.

Referência: [Click-to-chat no Help Center oficial do WhatsApp](https://faq.whatsapp.com/5913398998672934/).

## Sessão local com eventos

Use `whatsapp.cliente({autenticacao: "local", sessao: "meu-bot"})` para registrar callbacks e enviar pela sessão que o usuário conectou. O conector Node fica em `whatsapp-connector/` e usa Baileys. O runtime usa a mesma fila assíncrona das operações HTTP e executa os callbacks na thread do interpretador. [Conexão e persistência de credenciais no Baileys](https://github.com/WhiskeySockets/baileys.wiki-site/blob/main/docs/socket/connecting.md).

```jls
import #whatsapp

va zap = whatsapp.cliente({autenticacao: "local", sessao: "meu-bot"})
zap.qr(fluxo func(codigo) { aguarda whatsapp.mostrarQr(codigo) })
zap.pronto(func() { mostrar("WhatsApp conectado") })
zap.mensagem(fluxo func(msg) {
    se (!msg.minha && msg.texto == "!ping") {
        aguarda msg.responder("Pong")
    }
})

fluxo func iniciar() { aguarda zap.conectar() }
iniciar()
```

Configure `JLS_WHATSAPP_TOKEN` no ambiente do conector e do `jls`. Use o mesmo valor em ambos. O endereço padrão é `http://127.0.0.1:3211`. Ajuste `JLS_WHATSAPP_PORT` no conector e `JLS_WHATSAPP_URL` no `jls` para trocar a porta. Execute `npm ci` e `npm start` na pasta do conector, depois `jls run examples/libraries/whatsapp_bot.jls` no terminal. Na primeira conexão, escaneie o QR em **Dispositivos conectados**. O conector salva as credenciais por sessão. Encerre com `aguarda zap.parar()` dentro de uma função `fluxo` ou interrompa o programa com `Ctrl+C`.

| Objeto | Operações PT / EN |
| --- | --- |
| Cliente | `conectar/connect`, `iniciar/start`, `parar/stop`, `reiniciar/restart`, `conectado/isConnected`, `estado/state`, `perfil/profile` |
| Eventos | `qr`, `pronto/ready`, `autenticado/authenticated`, `falhaAutenticacao/authFailure`, `mensagem/message`, `desconectado/disconnected`, `erro/error`, `chamada/call` |
| Envio | `enviarMensagem/sendMessage`, `enviarImagem/sendImage`, `enviarVideo/sendVideo`, `enviarAudio/sendAudio`, `enviarArquivo/sendFile`, `enviarLocalizacao/sendLocation`, `enviarContato/sendContact` |
| Mensagem | `responder/reply`, `editar/edit`, `apagar/delete`, `reagir/react`, `removerReacao/removeReaction`, `contato/contact`, `baixar/download`, `encaminhar/forward` |
| Contatos | `contato/contact`, `contatos/contacts`, `existe/exists`. Cada contato oferece `foto/photo`, `bloquear/block` e `desbloquear/unblock`. |
| Grupos | `grupo/group`, `grupos/groups`, `criarGrupo/createGroup`. Cada grupo oferece `enviarMensagem/sendMessage`, `adicionar/add`, `remover/remove`, `promover/promote`, `rebaixar/demote` e `sair/leave`. |
| Presença | `digitando/typing`, `pararDigitando/stopTyping`, `gravando/recording`, `pararGravando/stopRecording` |

Eventos aceitam `func` e `fluxo func`, com zero ou um parâmetro. `conectado()` e `estado()` são síncronos. Para operações com a ponte, use `aguarda` dentro de uma função `fluxo`. `msg.baixar()` devolve `Bytes`. A mídia local tem limite de 8 MiB por arquivo. Contatos são os sincronizados pela sessão. Quando o WhatsApp disponibiliza apenas um identificador interno de remetente, `msg.numero` fica vazio. `msg.data` e `msg.hora` usam UTC.

Os testes exercitam o socket por meio de um adaptador controlado, a ponte HTTP em loopback e a integração com o `jls.exe`. A autenticação com uma conta real e a confirmação de entrega ficam para o teste com a conta autorizada do usuário.

## Cloud API opcional: envio por transporte HTTP

O projeto deve fornecer um token, o **Phone Number ID** e uma versão explícita da API. Exigir a versão evita que uma atualização futura da Graph API altere silenciosamente o comportamento do programa.

```jls
import [#whatsapp, #env]

va cliente = whatsapp.criar({
    token: env.obter("WHATSAPP_TOKEN"),
    phoneNumberId: env.obter("WHATSAPP_PHONE_NUMBER_ID"),
    versao: env.obter("WHATSAPP_API_VERSION"),
    nome: "producao"
})

va resposta = cliente.mensagem.enviar("5511999999999", "Olá pela JLScript")
se (!resposta.ok) {
    mostrar(resposta.status)
    mostrar(resposta.corpo)
}
```

Operações disponíveis em português e inglês:

- `whatsapp.criar/create/configurar/configure/conectar/connect(config)`;
- `cliente.mensagem.enviar` / `cliente.message.send`;
- `enviarImagem/sendImage`, `enviarDocumento/sendDocument`, `enviarAudio/sendAudio`, `enviarVideo/sendVideo` e `enviarTemplate/sendTemplate`;
- `cliente.midia.carregar` / `cliente.media.upload` para upload binário real;
- `cliente.requisitar/request(objetoOuJson)` para payloads oficiais ainda não cobertos por um atalho;
- `whatsapp.listar/list`, `selecionar/select`, `atual/current` e `remover/remove`.

Cada envio devolve a resposta HTTP real com `status`, `ok`, `sucesso`, `corpo`, `cabecalhos`, `tempoMs` e `erro`. `sucesso` indica que houve transporte HTTP; `ok` indica status entre 200 e 299.

Nunca grave o token diretamente no fonte. Carregue-o por variável de ambiente ou arquivo `.env` fora do controle de versão.

### Composição de arquivos e mídia

```jls
import [#fs, #whatsapp]

// cliente é uma configuração Cloud API autenticada, não um click-to-chat.
va dados = fs.lerBytes("gravacao.mp3")
va midia = cliente.midia.carregar(origem: dados, nomeArquivo: "gravacao.mp3", tipoMime: "audio/mpeg")
va resposta = cliente.mensagem.enviarAudio(destinatario: "5511999999999", origem: { id: midia.id })
mostrar(resposta.ok)

// Também aceita caminho local (usa o backend binário de #file).
// cliente.message.sendAudio(recipient: "5511999999999", source: "gravacao.mp3")
// cliente.message.sendAudio("5511999999999", { data: dados, filename: "gravacao.mp3", mimeType: "audio/mpeg" })
// cliente.message.sendVideo("5511999999999", "video.mp4", "Legenda")
```

`media.upload/midia.carregar(source, filename: "", mimeType: "")` aceita caminho local ou `BYTES`. Para bytes, informe o nome do arquivo; o MIME pode ser inferido pela extensão. Retorna `{id, mimeType/tipoMime, filename/nomeArquivo, size/tamanho}` após uma resposta HTTP 2xx com um ID válido. Upload rejeitado não dispara o envio da mensagem.

Os atalhos de mídia aceitam URL HTTP/HTTPS, `{id}`, caminho local ou `{data/dados, filename/nomeArquivo, mimeType/tipoMime}`. Caminhos/bytes são enviados como `multipart/form-data` a `/media`; a mensagem seguinte referencia o ID retornado. Imagem/vídeo aceitam legenda, documento aceita nome do arquivo e áudio não aceita legenda. Parâmetros usam `recipient/destinatario/para`, `source/origem/midia`, `caption/legenda` e `filename/nomeArquivo`.

Limites implementados conforme a tabela da Cloud API: imagem JPEG/PNG até 5 MiB; áudio AAC/MP4/MP3/AMR/OGG Opus e vídeo MP4/3GPP até 16 MiB; documentos TXT/PDF/Office até 100 MiB. A aceitação final de codecs e arquivos é feita pelo provedor. OGG sem cabeçalho Opus é recusado localmente.

**WAV não é um formato de áudio aceito pela Cloud API**: renomear `.wav` para `.mp3` ou alterar o MIME não converte o conteúdo. Use um encoder real para exportar um formato aceito antes de enviar. Não existe conversão implícita, simulação de entrega ou carregamento de credenciais automático.

O teste `tests_oficioal/modules/whatsapp/whatsapp_media_real.jls` envia MP3, PNG, MP4 H.264/AAC e texto a um servidor HTTP local real; verifica multipart, autorização, IDs, preservação exata dos bytes e mensagens PT/EN. Os arquivos de `tests_oficioal/fixtures/whatsapp` foram produzidos com FFmpeg (sem gravações pessoais). Esse teste **não comprova entrega na Meta**: isso requer conta, token, destinatário autorizado e verificação externa.

Referências primárias: [mídia na coleção oficial da Meta](https://www.postman.com/meta/whatsapp-business-platform/folder/13382743-ecb27be5-4d27-4763-bbee-6a8002c04bf3), [upload de áudio oficial](https://www.postman.com/meta/whatsapp-business-platform/request/2fuw5le/upload-audio).
