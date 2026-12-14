# Execução inteligente e sugestões — 02/11/2026

Correção local no projeto `D:\JLScripter`, instalada no runtime e na extensão
`EohLczin.jlscripter` 3.2.0. Não houve publicação no Marketplace nem chamada a
provedores externos durante a validação.

## Causas confirmadas

O botão normal desviava do executor inteligente: o padrão `runMode=terminal`
chamava o JLShell persistente; somente `output` entrava na análise automática.
Os testes anteriores forçavam essa configuração e ocultavam o defeito do padrão.

Além disso, Output e tarefas usavam a pasta do arquivo como diretório de execução.
Arquivos em subpastas não encontravam recursos relativos à raiz do workspace.
Uma string comum como `JL003` era confundida com diagnóstico mesmo com exit code 0.

O botão da IA usava a ferramenta autônoma restrita, que bloqueia bibliotecas com
efeitos externos e limita o tempo de execução. Isso não serve para abrir uma UI
ou manter um servidor iniciado explicitamente pelo usuário. A referência de uma
sessão AI cujo processo já havia encerrado também podia receber comandos inúteis.

## Execução normal

`jls.executar` sempre usa `SmartJLScriptRunner`. O padrão é `auto`: programas
comuns vão ao Output; entrada, UI/style, CLI, processos e servidores detectados
vão ao terminal. `terminal` força terminal; a configuração legada `output`
conserva a detecção de recursos interativos. A análise não executa o programa.

A raiz do workspace é usada como cwd; sem workspace usa-se a pasta do documento.
Erros são determinados pelo código de saída real. A quebra de linha antes da
mensagem final é preservada. Parar prioriza a execução normal ativa antes do
JLShell separado. Os comandos explícitos de JLShell mantêm contexto persistente.

## Execução com IA

`jls.executarIA` inicia `jls ai terminal arquivo.jls`. O arquivo escolhido pelo
usuário roda pelo runtime normal, com saída ao vivo, entrada Unicode e sem o
prazo curto de ferramentas autônomas. UI, arquivos e servidores continuam
disponíveis. A sessão permanece para perguntas e `.run "outro arquivo.jls"`.
Uma sessão cujo processo terminou é recriada ao clicar novamente.

O transporte existente `run_runtime` foi reutilizado com opções de streaming e
prazo ilimitado apenas para esse modo. Guarda uma cauda limitada da saída para
contexto; não cresce indefinidamente. Os limites antigos continuam sendo o padrão
dos chamadores existentes. CRLF do runtime não é convertido novamente no Windows.

Código e saída não são transmitidos automaticamente. Após consentimento, a IA
recebe o caminho, trecho do código, exit code e saída real. Execução local funciona
sem API; respostas do modelo dependem da API/GGUF configurados. Comandos propostos
pelo agente conservam confirmação, e Copilot/run autônomos continuam restritos.

## Sugestões

Metadados regenerados do fonte. `hr` aparece como constante nativa, com documentação.
O modelo de expressão registra a aridade da chamada para inferir os campos de
`tempo.agora()` em português e `time.now()` em inglês. Não oferece campos ingleses
na forma portuguesa nem o contrário. `chat()` oferece os métodos reais de String.
Sugestões inline locais ficam ligadas por padrão, sem depender de API. A IA de
autocomplete continua condicionada ao consentimento existente.

## Arquivos e dependências

- `vscode-extension/extension.js`: despacho dos botões, sessão AI e parada.
- `execution/execution-policy.js`, `smart-runner.js`, `jls-runner.js`: seleção,
  diretório de execução, lifecycle e Output.
- `package.json`, `language/service.js`: padrão automático e sugestões locais.
- `scripts/generate-library-metadata.js`, catálogo gerado e header nativo:
  interfaces de data extraídas do relógio civil existente.
- `language/model/expressions.js`, `resolution.js`, `providers/completion.js`:
  aridade, retorno e apresentação de constantes.
- `JLS_AI/integration/terminal_session.py` (novo): sessão de execução iniciada
  pelo usuário, separada das ferramentas autônomas.
- `JLS_AI/integration/runtime_input.py`, `provider_cli.py`: transporte compartilhado
  e comando terminal. Nenhuma nova dependência de terceiros.
- `.vscode/settings.json`, README e testes correspondentes: configuração e contrato.
- `tests/integration/ai/test_terminal_session.py` (novo) e CMake: execução real.
- Testes de JLShell passam a usar seu comando explícito, e o teste do executor
  verifica o padrão real do manifesto em vez de forçar Output.

Não foi reescrito o parser C++ nem alterada a arquitetura do runtime. O executável
foi reconstruído para acompanhar o catálogo nativo. A versão continua 3.2.0.

## Validação real

| Verificação | Resultado |
| --- | --- |
| Build e link Release/C++17, warnings como erros | PASS |
| Regressão CTest | **137/137 PASS** |
| Suítes Node da extensão | **21/21 PASS** |
| Sessão assistida, instalada | **8/8 PASS** |
| Botões e ciclo de execução no VS Code instalado | **7/7 PASS** |
| Mesmos casos em janela sem workspace | **7/7 PASS** |
| Sugestões reais no Extension Host instalado | **22/22 PASS** |
| Lifecycle do JLShell separado no VS Code | **11/11 PASS** |

Os oito testes incluem arquivos/Unicode, recuperação após erro, reexecução,
janela nativa de UI/style fechada pelo teste, execução acima de dez segundos,
saída acima de 64 KiB, ausência de envio sem consentimento e contexto real enviado
a um modelo simulado. Não se afirma validação de qualidade de um provedor remoto.

Os testes de botões incluem resultado 20 no Output, caminho em subpasta com recurso
da raiz, entrada Unicode no terminal, CLI, parada, IA com arquivos/UI importados
e retorno ao Output. As sugestões reais cobrem também `hr`, datas PT/EN e String.
`server.jls` existente foi executado pelo fluxo novo; não foi modificado.

Comandos usados: `cmake --build build -j 3`, `ctest --test-dir build
--output-on-failure --timeout 180 -j 1`, `npm run compile`, `npm test`,
`npm run package`, `test-smart-runner.ps1 -Installed`, `-Language`, `-NoWorkspace`
e `-JLShell`. Logs e hashes: `artifacts/execution-fix/`.

## Instalação e uso

Runtime em `build/jls.exe`, `bin/jls.exe` e instalação Windows têm SHA-256 idêntico:
`075AAEBFB5CDD36EC746363ACBB5659E1D0BE4EF9F225E21757867AEC0552280`.
Três arquivos Python da integração e o VSIX foram instalados e conferidos.
`jls --version` retorna `JLScript 3.2.0`. Configurações de API não foram alteradas.

Uma janela do VS Code já aberta pode manter a extensão anterior em memória.
Use **Developer: Reload Window** para carregar a instalação nova.
