# Verificação funcional para testadores — 15/10/2026

> Registro histórico. Atualização de 02/11/2026: `chat()` lê imediatamente e retorna String; os módulos públicos `#image` e `#audio` foram removidos. Consulte `reports/stabilization-2026-11-02.md` para o estado atual.
Atualizado em 16/10/2026, incluindo a revisão de `#file`.

Checkout: `D:\JLScripter`. Runtime: JLScript 3.2.0, build 146. Compilação
C++17 com MSYS2 UCRT64, CMake/Ninja, Release e warnings como erros. Esta revisão
não publica uma versão nova nem transforma o repositório privado em público.

## Alterações e dependências

| Área | Implementação | Efeito/limite |
| --- | --- | --- |
| `src/std/audio` | Equalizador paramétrico RBJ em `equalizer.cpp/.hpp`, chamado por `WavAudio`; `equalizar/equalize`, `exibir/display` | Processa PCM real, 8/16/24/32 bits, histórico independente por canal. Não é interface gráfica, decoder MP3 ou streaming. |
| `src/std/file` | Conversão UTF-8 correta em todos os caminhos, metadados/listagens UTF-8, flush/close antes de confirmar escrita e leitura validada | `file.ler/read` exige arquivo existente; teste negativo `nao-existe.txt` continua gerando JL005, com explicação. Áudio e imagem não exigem importar este módulo. |
| `src/std/image`, `src/platform` | `ImageObject` exporta os pixels editados para PNG; `ExternalFile` abre no visualizador | Edição e exportação verificáveis em disco. A abertura depende da associação do sistema; sucesso de despacho não prova renderização. UTF-8 em abrir/salvar no Windows corrigido. |
| `src/network/http/server`, `runtime/interpreter` | `HttpServer` valida porta; `listen/iniciar` respeita porta/callback; `url/endereco`, `openBrowser/abrirNavegador` | Servidor persiste até Ctrl+C, terminal fechado ou `stop/parar`. Fechar a aba não encerra servidor. Sem TLS de entrada. |
| `src/runtime`, `src/application/cli` | JLShell completa tokens reais do lexer, builtins, variáveis, objetos e namespaces carregados | Tab funciona dentro de expressões; prefixos ambíguos mostram opções. Não executa getters/imports para completar. Métodos de todos os objetos nativos ainda não possuem reflexão de completamento. |
| `src/application/update`, `installer/version.json` | Repositório canônico `JLScripter/JLScripter`; separação runtime/pacotes, comparação de versão e build, HTTP 404 não é sucesso | `jls update check` consulta, `jls update` atualiza runtime; `jls update <pacote>` ou `--packages` atualiza dependências. Windows conserva SHA-256/tamanho/Authenticode. |
| `JLS_AI/data`, `locales`, `tests` | Conhecimento de áudio/imagem/servidor/update PT/EN e regressões de conversa | Corrigida associação de toda pergunta com “como” a imports. Motor continua determinístico, sem treinamento neural ou promessa de conversa irrestrita. |
| `vscode-extension` | GUI `#ui/#style` no terminal visível; catálogo propaga tipos para aliases de FunctionSpec | Execução sem IA continua separada de JLS AI. Contratos de `listen` e novas funções sincronizados com o editor. |
| `installer/scripts/install-termux.sh`, CMake | Dependências completas, build nativa, `--source` offline/privado, troca atômica de links preservando versões anteriores, Threads::Threads e arquitetura ARM | Caminho implementado, mas ainda não validado em Android físico. UI e playback Win32 não são suporte Android. |

Reutilizados o runtime HTTP, os backends PCM/STB, o registro de módulos, o
ExecutionEngine, o pipeline semântico e o sistema de metadados. Não foram
criados interpretador alternativo, serviço de rede falso ou implementação por
idioma. O equalizador segue o [W3C Audio EQ Cookbook](https://www.w3.org/TR/audio-eq-cookbook/).

## Testes reproduzíveis e arquivos reais

Na raiz do checkout, ou na raiz extraída do pacote portátil usando `bin/jls.exe`:

```powershell
jls --version
jls run examples/libraries/api_browser.jls
# Abra /status; encerre com Ctrl+C antes de continuar.
jls run examples/media_edit_preview.jls
jls run examples/files/text_file.jls
jls update check
```

A API usa porta 3000. Se estiver ocupada, escolha outra em `app.listen`.
O exemplo de mídia importa somente `#audio` e `#image`; ambos abrem seus
arquivos diretamente. Compor módulos por bytes continua sendo opcional.
O exemplo de mídia usa PNG e WAV PCM reais, distribuídos em `tests_oficioal/assets`,
gera `artifacts/media-demo/recorte.png` e `edited.wav`, abre o visualizador e
reproduz um corte de 300 ms. Ele não baixa foto/áudio nem envia mensagens.

Regressões novas:

```powershell
python -B tests_oficioal/integration/runtime/test_tester_readiness.py
python -B tests_oficioal/integration/runtime/test_completion_windows.py
python -B -m unittest discover -s tests_oficioal/ai
python -B -m JLS_AI.tools.validate_data
python -B -m JLS_AI.tools.extract_project
cd vscode-extension
npm run compile
npm test
```

`JLS_EXECUTABLE` seleciona um executável instalado ou extraído para repetir os
testes. Evidências dos testes novos ficam em `artifacts/readiness`, incluindo
os arquivos `.jls`, WAV/PNG processados e logs HTTP. O teste DSP mede ganho de
aproximadamente +6 dB em 1 kHz, preservação de 100 Hz, isolamento estéreo,
quatro profundidades PCM e aliases PT/EN. Também cobre nomes Unicode reais.

## Pendências que não podem ser chamadas de concluídas

- A consulta sem autenticação ao canal oficial retornou HTTP 404. Para o
  testador receber novidades é necessário acesso autorizado ou manifesto e
  releases em HTTPS acessíveis. Nenhuma release foi publicada nesta revisão;
  checksums de releases antigas não foram falsificados ou reaproveitados.
- O aplicativo Fotos foi iniciado com o PNG, mas a captura de janela teve
  timeout. A tentativa de conferência no navegador também teve timeout. Isso
  não conta como validação visual; os testes HTTP e os pixels exportados são
  verificações separadas.
- Reprodução Windows foi verificada pelo dispositivo/backend, não por uma
  alegação de que o assistente ouviu o áudio. Android/Termux não foi executado
  num aparelho nesta revisão. Instale com o script dentro do Termux e um
  checkout completo: `bash installer/scripts/install-termux.sh --source "$PWD"`.
- ADB físico, Bluetooth, entrega real a WhatsApp/SMTP externos e providers com
  credenciais continuam exigindo os dispositivos/contas correspondentes.
  Testes locais de protocolo não são prova de entrega a um destinatário real.
- `#ui/#style` não são implementação universal de HTML/CSS nem backend Android.
  Consulte a matriz de compatibilidade existente antes de anunciar um recurso.
- Edição de áudio é PCM WAV. Suporte MP3/AAC e equalizador visual não foram
  simulados. JLS AI não se tornou um LLM por atualização da base curada.

## Resultados

- Build e link com CMake/Ninja concluídos; `jls --version`: `JLScript 3.2.0`.
- 109 cenários CTest selecionados: 108 passaram na execução conjunta e o
  teste de menu de temas passou após corrigir sua sincronização e reexecutar.
  Ele confundia o status “Salvo” de um redesenho com o fim da próxima alteração;
  a asserção agora verifica o arquivo persistido após o processo concluir.
- Os testes que exigem UI visível/interação física, build GUI e ADB/Bluetooth
  físico não fazem parte dessa seleção. Não foram classificados como aprovados.
- 115 testes Python da JLS AI aprovados; validação de dados sem problemas e
  catálogo confrontado com lexer/builtins/módulos/diagnósticos sem deriva.
- Oito testes funcionais novos aprovados tanto no build quanto no executável
  instalado: arquivos reais, PCM/DSP, PNG, Unicode, HTTP e manifesto offline.
- Reprodução real pelo backend de áudio Windows aprovada. Exemplos públicos
  de áudio, imagem, SQLite e `file_text.jls` executados na CLI.
- 17 suítes Node da extensão aprovadas, incluindo política de execução,
  catálogo, cancelamento, chat, snippets e exemplos. VSIX gerado e instalado
  localmente, sem publicação no Marketplace.
- Extension Host real usando a extensão instalada: retorno `20` no Output;
  chat Unicode no terminal persistente; `#cli` no terminal; cancelamento de
  processo; JLS AI em outro terminal e retorno ao Output sem fechar a IA.
- 13 testes de configurações/segurança/menu aprovados no runtime instalado,
  incluindo `jls config` invocado no PowerShell via PATH, sem override do fonte.
- `build/jls.exe`, `bin/jls.exe` do checkout e `bin/jls.exe` instalado têm SHA-256
  `c3f98af3c4ad8a573e5b1e3b7bff993041b8f4cf0550b209354a6a9262f3c2ec`.
  Runtime/AI anteriores foram preservados em
  `artifacts/runtime-backup/2026-10-16-61134dc81bb34f059c67b893f440b289`.
- Pacote portátil montado em
  `artifacts/tester-ready-2026-10-16-27904a64/JLScript-3.2.0-windows-x64.zip`.
  Extraído em outra pasta: `--version`, `file_text.jls`, os oito testes
  funcionais e a consulta à JLS AI empacotada passaram com o executável extraído.
  Há cópia do VSIX local no mesmo diretório. Não é release publicada/assinada.

## Próxima etapa: segurança

A revisão ampla solicitada para depois permanece pendente. Prioridades:
operações recursivas de disco e links/reparse points, limites de memória e
tamanho de entradas, execução de subprocessos/imports/providers, exposição de
rede, integridade da distribuição e política de permissões da JLS AI. Nenhuma
garantia de sandbox ou de “linguagem sem vulnerabilidades” é feita aqui.

Aviso de empacotamento a resolver antes de publicar: o VSIX declara MIT,
enquanto o arquivo `LICENSE` da raiz é Apache-2.0 e não há licença específica
na pasta da extensão. Não foi alterado o licenciamento sem uma decisão do autor.
