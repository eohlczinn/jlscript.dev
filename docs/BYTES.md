# BYTES no runtime JLScript

`ValueType::BYTES` possui um buffer imutavel `vector<uint8_t>`, compartilhado por valores. Copiar um Value retém o buffer; liberar a ultima referencia destroi o armazenamento. Nao possui referencias para Scope/AST, portanto esse buffer nao cria ciclos. O ownership antigo de Object/List/Module nao foi alterado implicitamente.

```jls
import [#file, #crypto, #database]
va dados = file.readBytes("foto.png")
mostrar(dados.size)
file.writeBytes("copia.png", dados)
mostrar(crypto.sha256(dados))
```

Conversoes explicitas: `toString(encoding)` / `paraTexto(codificacao)`, com utf-8, utf8 ou ascii; `toHex()` / `paraHex()`; `toBase64()` / `paraBase64()`. UTF-8 invalido, truncado, overlong, surrogate ou acima de U+10FFFF gera erro, sem substituicao. Encoding e obrigatorio; codificacoes adicionais nao sao fingidas. NUL e preservado quando valido. `mostrar`/`str` exibem somente `[Bytes: N]`, nao decodificam o buffer. Concatenacao `STRING + BYTES` e JSON implicito sao rejeitados. Igualdade compara conteudo, nao tamanho nem endereco. `size/tamanho/length/comprimento` compartilham o mesmo tamanho.

## Integracoes reais

- `file.readBytes/lerBytes`, `writeBytes/escreverBytes`, `appendBytes/adicionarBytes`: contratos de path STRING e data BYTES; I/O binario sem alteracao. APIs de texto continuam existentes.
- SHA1/SHA256/SHA512 e Base64 encode aceitam STRING ou BYTES. Hash continua retornando hex STRING. `crypto.base64.decodeBytes/decodificarBytes` retorna BYTES; decoder rejeita Base64 nao canonico. `decode/decodificar` antigo retorna STRING por compatibilidade; prefira decodeBytes para binarios.
- SQLite faz bind BLOB real com SQLITE_TRANSIENT; SELECT BLOB retorna BYTES, inclusive BLOB vazio, distinto de NULL. TEXT permanece STRING e nao trunca NUL. Codigo antigo que usava BLOB como texto precisa de `toString(encoding)` explicito; a mudanca e intencional para nao tratar binario como STRING.
- Cliente HTTP aceita corpo BYTES em `api.requisitar/enviar` e oferece `response.bodyBytes/dadosBinarios`. `response.bytes` numerico antigo (contagem) nao foi sobrescrito. Servidor: `req.bytes/dadosBinarios()` e `res.sendBytes/enviarBytes(dados)`. Upload: `readBytes/lerBytes()`. Backend usa buffers de comprimento conhecido, mesmo onde o transporte C++ usa string interna; nenhuma decodificacao acontece. Metodos antigos de texto sao preservados. A resposta ergonômica NativeObject completa fica para fase 14.
- TCP `send/enviar` aceita STRING ou BYTES; `receiveBytes/receberBytes` retorna um chunk de ate 65536 bytes. TCP nao preserva mensagens: o programa deve acumular chunks segundo seu protocolo. `receive/receber` e eventos de texto antigos permanecem por compatibilidade. UDP send aceita BYTES e rejeita datagrama IPv4 maior que 65507 bytes. Eventos persistentes, timeout, cancelamento e UDP receive ainda pertencem a fase 8.
- `compress.gzipBytes/compactarBytes` e `gunzipBytes/descompactarBytes` usam libarchive em memoria. Gunzip aceita `maxBytes/maximoBytes`, default 64 MiB, maximo 512 MiB; bloqueia expansao acima do limite. Limites e protecoes das APIs ZIP de arquivo ainda serao auditados na fase 22.

## Evidencias e limites

`runtime_bytes_unit`: conversões, igualdade, ownership, Unicode/NUL e negativos. `runtime_bytes_integration`: CLI real, cópia PNG/SHA256, BLOB persistido/reaberto, gzip validado pelo decoder .NET e diagnósticos negativos. O PNG é um arquivo binário real; este teste não depende de bibliotecas públicas de imagem/áudio.

`runtime_bytes_network`: dois processos jls.exe, servidor/cliente HTTP, upload multipart com PNG real, sockets TCP/UDP .NET reais, bytes arbitrarios e shutdown com porta liberada. Usa apenas loopback e portas dinamicas, sem servico remoto nem credencial.

Fatia acima READY apos build e esses tres testes PASS. Isso nao declara todas as bibliotecas finalizadas: ownership geral, dispatcher e expansoes de concorrencia continuam pendentes. Backend de compilacao C++ nao suporta esses imports; nenhuma VM oficial BYTES foi anunciada.
