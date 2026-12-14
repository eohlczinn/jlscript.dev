# Integração e auditoria da biblioteca padrão — 07/10/2026

> Registro histórico. Atualização de 02/11/2026: `chat()` lê imediatamente e retorna String; os módulos públicos `#image` e `#audio` foram removidos. Consulte `reports/stabilization-2026-11-02.md` para o estado atual.
Registro histórico da integração. A instalação atual usa **3.2.0**; a
[validação da atualização](RELEASE_3_2_0.md) inclui CLI, JLS AI e extensão.

## Resultado verificado

O runtime atual foi compilado e linkado com CMake/Ninja, Release, C++17 e a
toolchain MSYS2 UCRT já configurada. `jls --version` informa `JLScript 2.3.0`.
O teste de retorno foi executado pelo `jls` instalado, não só pelo build local.
Não houve remoção de bibliotecas, reset do Git ou troca de arquitetura/toolchain.

Comando de build: `cmake --build build --parallel 4`.
Regressão final: **95/95 CTest PASS**, 110,63 segundos, com 10 casos físicos/visuais
explicitamente excluídos desta rodada. JLS AI: **88/88 PASS**. O catálogo contém
28 imports oficiais, 42 palavras-chave reais, 24 builtins e 170 exemplos.
Os 14 programas de teste Node da extensão passaram, incluindo validação de
56 templates pelo parser oficial. O Extension Host real passou **20/20 cenários**
no VS Code 1.140.0, tanto com a extensão fonte quanto com a cópia instalada
2.4.0. Foram exercitados imports, escopos, sugestões PT/EN, assinaturas,
diagnósticos, hover, definição, rename e composição áudio/arquivo/WhatsApp.
Isso valida os providers no editor; não substitui inspeção visual de layout
nem confirma que o WhatsApp externo abriu uma conversa.

O VSIX `vscode-extension/dist/jlscripter-2.4.0.vsix` foi instalado com
`code --install-extension <arquivo> --force`. Os hashes da entrada da extensão
e do catálogo gerado coincidem com os da cópia instalada. A janela normal do
usuário não foi fechada: use **Developer: Reload Window** para carregar a atualização.
O pacote emite um aviso de LICENSE ausente; nenhuma licença foi inventada.

Logs reproduzíveis: `artifacts/organization/src/build-library-final.log`,
`ctest-library-installed-corrected.log`, `library-focused-tests.log`, `ai-library-installed-final.log`
e `extension-library-final.log`. O relatório atual do editor está em
`tests_oficioal/editor/artifacts/extension-host.json`; o log da rodada
instalada está em `extension-host-installed-final.log`. Esses arquivos são
saídas locais ignoradas pelo Git.

## Onde cada correção pertence

| Área/arquivos | Correção e componentes afetados |
| --- | --- |
| `src/frontend/lexer/keywords.cpp` | `return` e `retorne` → mesmo token/AST; `as` e `como` → mesmo alias de import. |
| `src/frontend/parser/calls.cpp` | Palavra reservada pode ser rótulo inequívoco antes de `:`/`=` numa chamada, como `para`; não vira declaração de controle. |
| `src/std/audio/audio_module.cpp`, `wav_audio.cpp` | Binding PT/EN compartilhado para abertura, corte, volume e salvamento; limite numérico seguro; bits por amostra expostos. |
| `src/std/file/file_module.hpp/.cpp` | Backend `FileModule::readBytes` compartilhado, com limite opcional; API pública de arquivos mantém contrato existente. |
| `src/std/whatsapp/whatsapp_module.cpp`, `whatsapp_link.*`, `whatsapp_media.*` | Clique-para-conversa sem API, normalização/encoding e transporte opcional de mídia Cloud API. |
| `src/platform/external_url.*` | Abertura HTTP/HTTPS pelo sistema, sem concatenar comando shell; Windows usa `ShellExecuteW`. |
| `src/std/env`, `std/json`, `std/compiler` | Aliases ausentes adicionados ao mesmo callback; tokens do compiler também oferecem campos PT/EN. |
| `src/std/image/image_object.cpp` | Validação de crop por subtração impede overflow de `x + largura`. |
| `src/std/thread/thread_task.cpp` | Timeout não finito, fora de int64 ou do relógio é rejeitado antes de conversão/espera. |
| `CMakeLists.txt`, `tests/` | Novas regressões registradas; fontes novas descobertas por `CONFIGURE_DEPENDS`. |
| `tests_oficioal/modules/whatsapp/whatsapp_cloud_api_real.jls`, `examples/libraries/whatsapp_link.jls` | Teste legado apontava ao site externo em vez do servidor local; endereço corrigido e validado antes da requisição. Exemplo público usava `adicionar` inexistente e `conectar` sem configuração: agora usa clique-para-conversa real. |
| `JLS_AI/`, `vscode-extension/` | Catálogo, detector de código, imports múltiplos, snippets, semântica, completion e contratos gerados sincronizados. |

`return` não imprime sozinho: `mostrar(soma(1, 2))`/`show(sum(1, 2))` exibem o
valor retornado. Funções nomeadas curtas, explícitas e anônimas, closures,
retorno antecipado, valores falsy e `try/finally` foram exercitados no interpreter.
O teste também gerou, linkou e executou C++ com saída `10 / 42 / 3 / -1`.

A primeira repetição da bateria encontrou a configuração errada do teste
legado de WhatsApp (`web.whatsapp.com` em vez de `127.0.0.1:39203`). O caso
isolado passou após a correção, seguido por uma nova rodada completa **95/95**.
O log da tentativa inicial é preservado em `ctest-library-installed-final.log`.
O runner do Extension Host também foi corrigido para usar `host/index.js`
explicitamente, uma pasta isolada de extensões e captura de diagnóstico via
`--verbose`; as duas rodadas finais produziram relatório atual, sem reutilizar
o relatório antigo de 04/10.

`import` continua sendo a sintaxe oficial. `importe/importa/usar` permanecem
sintaxe removida com diagnóstico: não foram reintroduzidos silenciosamente.
`return` e `as` agora são reservados; código que os usava como identificadores
precisa escolher outro nome.

## Composição, sem cópia de bibliotecas

```text
#file.readBytes → BYTES → #audio.fromBytes → corte/volume → BYTES → #file.writeBytes
                      ↘ #whatsapp cliente.media.upload → ID → mensagem autenticada

#whatsapp.link/open → wa.me com texto preenchido → confirmação humana no WhatsApp
```

`BYTES` é o `ByteBuffer` nativo imutável compartilhado. A composição passa
valores entre módulos, sem serializar binários como texto, duplicar registry,
importar módulos ocultos no escopo do programa ou criar segundo interpreter.
O helper binário de `#file` é reutilizado pelo upload local do WhatsApp.
O contrato de formato do destinatário continua independente: WAV não pode ser
enviado como áudio MP3 só por mudar extensão/MIME.

Arquivos reais usados e preservados:

- WAV PCM 8/16/24/32 bits e cortes: `tests/build/audio-composition/`;
- MP3, WAV, PNG, MP4 H.264/AAC e texto: `tests_oficioal/fixtures/whatsapp/`;
- cópias recebidas por HTTP, byte a byte: `tests/build/whatsapp-media/`;
- crop PNG real: `tests/build/image-regressions/crop-valid.png`.

As amostras PCM foram comparadas fora do runtime, incluindo ganho, clipping,
padding, chunks, cabeçalhos e round-trip. O envio Cloud API foi exercitado
contra servidor HTTP local real, incluindo multipart, Bearer, ID, 401, 400,
JSON inválido, ID ausente e bloqueio de envio após upload rejeitado.

## Limites e pendências que não foram escondidos

- Clique-para-conversa não envia sozinho e não anexa áudio. Não usa token/API
  nem gera QR; a sessão/login do WhatsApp pertence ao aplicativo do usuário.
  A abertura visual da conversa pelo aplicativo padrão ainda é validação manual.
- Entrega Cloud API na Meta exige conta/token/destinatário autorizado. Transporte
  local PASS não é comprovante de entrega externa. Veja `WHATSAPP.md`.
- `#audio` processa WAV PCM real. MP3/AAC/Opus precisam de decoder/encoder real
  ainda não integrado; não foi usado arquivo renomeado como conversão fictícia.
  Reprodução física não foi exercitada nesta rodada. Veja `AUDIO_COMPOSITION.md`.
- Há contratos posicionais legados em imagem, SQLite, SMTP, processos e outras
  entradas. Aliases PT/EN não equivalem a aceitar qualquer argumento nomeado.
- `#watch` consulta HTTPS, mas ainda não mantém snapshots para detectar mudanças;
  `alterado/mudancas` não comprovam monitoramento persistente. Resultados ainda PT.
- `#system.file` duplica parte de `#file`; unificação futura deve preservar retornos.
- O backend C++ suporta um subconjunto do interpreter; `try/finally`, módulos e
  certos valores/declarações não têm paridade geral. Bytecode verificado não é
  prova de execução de retorno; não há execução pública `.jlb` equivalente aqui.
- Android/ADB, Bluetooth, SMTP externo e UI nativa exigem a validação apropriada
  no ambiente/dispositivo de destino. Não foram certificados por um smoke test.

## Executáveis e recuperação

`build/jls.exe`, `bin/jls.exe` e a instalação resolvida pelo PATH foram
comparados por SHA256 e sincronizados. O manifesto `runtime-sync.json` registra
os 54 arquivos verificados nos dois destinos, os hashes anteriores e o backup.
DLLs idênticas não foram sobrescritas. Executáveis anteriores ficam em
`archive/binaries/pre-library-sync-20261007-*/`; não foram apagados.

Os testes e fixtures pertencem aos domínios de `tests_oficioal/modules/<biblioteca>/`
ou à integração de `tests_oficioal/e2e/runtime/`. Não há outra árvore `src` de teste.
Os helpers WhatsApp novos permanecem em seu domínio; abertura do aplicativo
é infraestrutura de plataforma, não lógica de áudio, arquivo ou HTTP.
