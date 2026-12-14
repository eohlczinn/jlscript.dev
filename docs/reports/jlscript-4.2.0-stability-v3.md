# JLScript 4.2.0 Stability V3

O build Windows x64 concluiu com `cmake --build build --parallel 2` e o executável respondeu `JLScript 4.2.0`. As dez suítes-alvo, as três suítes de IA e as sete suítes relacionadas passaram em execuções dedicadas. O teste de rede passou 15 vezes consecutivas com uma solicitação incompleta aberta durante o shutdown.

## Causas e resultados

| Suíte | Causa ou condição reproduzida | Resultado |
| --- | --- | --- |
| `jlshell_registry_real` | A expectativa fixa para 3.2.0 contrariava a versão retornada pela integração com o Registry. O teste passou a ler `installer/version.json`. | Aprovada |
| `jlshell_editor_conpty_real` | O prompt ASCII esperado continuava válido com `--no-color`. A colagem de vários comandos foi reproduzida separadamente. O shell passava todas as linhas como argumentos de um único comando. Os testes cobrem a fila de revisão e o prompt decorado. | Aprovada |
| `jlshell_completion_conpty_real` | O prefixo `#f` tem duas sugestões válidas, `#fl` e `#fs`. O teste agora seleciona `#fs` e usa o módulo após o import. O mesmo processo confirmou reload, reset, execução após o fechamento e status fechado do preview. | Aprovada |
| `version_metadata_consistency` | README e JLS AI empacotado ainda declaravam 3.2.0. A validação também passou a comparar versão, build e tag do manifesto de release. | Aprovada |
| `runtime_bytes_integration` | O serviço de arquivos atribuía o erro da leitura binária ao nome genérico `read()`. O módulo canônico informa `fs.readBytes()`, inclusive pela importação legada `#file`. | Aprovada |
| `runtime_bytes_network` | A parada publicada pelo callback permitia que o interpretador interrompesse o socket antes da resposta. A conexão incompleta também podia prolongar a saída. A resposta é enviada antes da parada e as esperas de socket consultam a sinalização de encerramento. | Aprovada |
| `runtime_stabilization` | O teste ainda classificava `#audio` como removido. A suíte valida o módulo atual com uma senoide PCM e continua a rejeitar `#image`. | Aprovada |
| `native_core_flow_v1` | Os programas de teste usavam a primeira etapa de uma cadeia na linha da entrada. A suíte cobre layout válido, layout inválido, alinhamento e o limite de 4096 etapas com uma cadeia sintaticamente válida. | Aprovada |
| `runtime_calc_engine` | A cadeia com o cálculo de média usava a sintaxe antiga. A saída numérica esperada foi preservada. | Aprovada |
| `runtime_collections_v2` | As cadeias de mutação e transformação usavam a sintaxe antiga. As expectativas de conteúdo e identidade dos objetos foram preservadas. | Aprovada |

## Arquivos e regressões

- JLShell e editor em `src/application/cli/terminal.cpp`, `terminal.hpp`, `repl/line_editor.cpp` e `repl/line_editor.hpp`. O teste ConPTY cobre o comando `detectar .`, argumentos com espaços entre aspas, confirmação individual e cancelamento da fila. A documentação fica em `docs/jlshell-reform.md`.
- Leitura binária em `src/runtime/files/file_service.cpp`, `file_service.hpp`, `file_core_module.cpp` e `src/std/fs/fs_module.cpp`. As verificações incluem arquivo vazio, caminho Unicode, arquivo ausente, conteúdo NUL/FF e preservação de arquivo existente após uma escrita rejeitada.
- Shutdown em `src/network/http/server/http_server.cpp` e `http_server.hpp`. O teste exige a resposta completa, código de saída zero, comunicação TCP e UDP e liberação da porta. Os scripts `run_bytes.ps1` e `run_bytes_network.ps1` calculam SHA-256 via .NET e tratam erros do harness como falhas. Antes desse ajuste, um `Get-FileHash` indisponível interrompia as verificações com aparência de aprovação.
- Versão em `README.md` e `JLS_AI/__init__.py`. `tests/unit/version_metadata_test.cmake` compara o manifesto de release com `installer/version.json`, os metadados da extensão, o recurso PE, o instalador e o comando `--version`.
- Fixtures de Flow, Calc e Collections em `tests/integration/runtime` e `tests/e2e/runtime/functions/arrow_functions.jls`. ConPTY da IA passou a aguardar o prompt do JLShell antes de enviar comandos. O teste do executável do Developer Engine V1 tolera apenas um bloqueio transitório do arquivo de teste após a saída do processo e falha se o bloqueio persistir.

## Regressões encontradas na bateria completa

- Em paralelo, dois testes WebView2 falharam ao acessar controles ou ao observar foco e desfoco. Ambos passaram isolados. O agendamento em `cmake/ui_web_tests.cmake` reservou o desktop para cada cenário WebView2.
- A segunda rodada exibiu duas falhas na descoberta inicial de controles e uma violação de compartilhamento durante a substituição atômica. O harness em `tests/helpers/run_ui_web_events.ps1` consulta novamente a árvore de acessibilidade quando o HWND existe e a navegação ainda está iniciando. Essa espera usa o limite de inicialização do próprio renderer. Os limites para cliques, eventos e fechamento permanecem separados.
- Em `src/runtime/files/file_platform.cpp`, a substituição atômica do Windows tenta novamente por até 500 ms apenas diante de violação de compartilhamento ou trava. `tests/unit/file_security_test.cpp` usa um handle real sem compartilhamento para exclusão e cobre tanto a liberação da trava quanto a falha com preservação do conteúdo e remoção do arquivo temporário.
- Um teste ConPTY lança o JLShell dentro de `cmd.exe` e verifica que `sair` devolve o controle e que o processo pai consegue ler a próxima linha.

- O teste de timer em `tests/integration/runtime/test_libraries_3_4.py` passou a verificar o cancelamento no terceiro callback. A espera fixa de 80 ms falhava sob carga, mesmo com o timer ativo e sem erro de execução. O caso atualizado passou cinco execuções consecutivas.
- O instalador em `installer/scripts/install_runtime.py` executa a verificação Windows em uma cópia temporária do diretório `bin`. O `bin` validado para ativação não fica associado aos processos de verificação. O teste de trava persistente confirmou a reversão para o arquivo anterior. Uma atualização real em diretório temporário preservou `.env` e o modelo local.
- A confirmação de pacotes em `tests/integration/packages/test_confirmation_windows.py` verifica o plano e o prompt de confirmação antes da resposta. O teste só envia a próxima expressão depois que a instalação termina e o prompt reaparece.

## Validações relacionadas

As três suítes de IA aprovadas foram `ai_provider_chain`, `ai_cloud_assistant` e `ai_copilot_conpty_real`. As sete suítes relacionadas aprovadas foram `developer_engine_v1`, `runtime_calc_engine_v2`, `jlshell_commands_real`, `jlshell_editor_unit`, `jlshell_local_bridge_real`, `runtime_calc_metadata_unit` e `native_api_real`. Os comandos `detectar`, `stats`, `arquivos`, `procurar`, `hash`, `json` e `http` foram exercitados no CLI e no JLShell. A consulta HTTPS alcançou `api.github.com`.

A validação desta rodada foi executada no Windows. A cobertura de colagem depende de o host distinguir a colagem de teclas Enter digitadas. O Developer Engine V1 passou no CLI, no JLShell e no executável Windows empacotado. A base de Core e JLShell passou nas verificações para a próxima etapa do Developer Engine.

## Resultado consolidado

- Bateria completa com 168 suítes, 164 aprovadas, 3 reprovadas e 1 ignorada. Detalhes em `build/stability-verified.xml` e `build/stability-verified.log`.
- A confirmação de pacotes no ConPTY, o WebView2 e a distribuição privada passaram em reteste dedicado após a atualização dos cenários e do instalador. Detalhes em `build/stability-rerun.log`.
- Contagem consolidada de 167 suítes com aprovação registrada e nenhuma falha pendente das três reexecutadas. A bateria e os retestes são execuções distintas. O foco do WebView2 segue como risco de intermitência quando o desktop não entrega o foco ao documento durante o teste.
- `postgresql_provider_real` foi ignorada pelo CTest devido à ausência da instalação local de PostgreSQL. A extensão dessa validação exige o cliente e o servidor da fixture.
