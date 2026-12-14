# JLS AI — fundação de configuração e permissões

Entrega de 12/10/2026, no checkout `D:\JLScripter`, versão do runtime 3.2.0.
Esta é uma implementação incremental do prompt mestre, **não a conclusão das
58 partes**. Não altera lexer, parser, AST, tipos ou bibliotecas da linguagem.
O motor existente é determinístico/local; não foi substituído por um LLM ou
pelo projeto separado Complements_AI.

## Ajuste do menu solicitado após esta entrega

A interface foi reorganizada em telas hierárquicas: `JLS AI config` mostra
somente Idioma, Cache, Tema, Permissões, Restaurar e Close. O marcador `<`
aparece à direita da seleção. Restaurar abre um submenu; Restaurar configurações
abre a tela de confirmação Y/N com setas e Enter (padrão N). Cores ANSI são
aplicadas em tema escuro/claro, com monocromático/NO_COLOR preservados.

Cache consulta/limpa os arquivos realmente gerenciados pelo `SessionStore`,
sem expor o texto armazenado e sem excluir JSONs de outros programas.
Exportação/importação permanecem no submenu Restaurar; opções avançadas
existentes continuam acessíveis por busca, sem poluir a primeira tela.

Foram reexecutados os 105 testes Python; 12 casos ConPTY do build passaram
duas rodadas. Na instalação, 13 casos passaram, incluindo **PowerShell
executando literalmente `jls config`, sem apontar Python para o checkout**.
O fluxo, o seletor Y/N, o cancelamento, Close, cores e a limpeza real do cache
foram exercitados. Não foram limpos caches/conversas reais do usuário.

O JLShell aberto foi fechado pelo próprio usuário antes da atualização.
22 arquivos da instalação foram sincronizados, sem alterar PATH/registro,
configuração pessoal, bibliotecas ou pacotes do usuário. O `.exe` instalado
confere com o build (SHA256
`0365333E5EA113390C02F5C4DF8AECCC5AE382DF2D0210EACE014328C915A613`).
Backup recuperável em:
`C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\backups\config-menu-21f227989ed64cfdaac2bea0bf34bfc0`.
Agora o comando normal **`jls config`** abre o novo menu; as observações abaixo
sobre instalação não atualizada e UI anterior são o registro da primeira rodada.

## 1. SettingsManager

Reutilizado `JLS_AI/core/settings.py`. O catálogo tipado está em
`JLS_AI/core/settings_schema.py`: 14 opções com consumidores existentes,
validação, descrição PT/EN, escopo e indicação da origem efetiva.

Precedência: override temporário > sessão > projeto > global > padrão.
Global conserva o formato `config.txt`, compartilhado com o C++; projeto usa
`.jls/ai/settings.json`, schema 1. Caminho global: `JLS_CONFIG_PATH`, depois
`JLS_AI_SETTINGS_PATH`, depois diretório do usuário. Aliases de perfis/idioma
legados continuam funcionando.

Salvar usa lock exclusivo compartilhado, merge e arquivo temporário com troca
atômica. Erros não são tratados como sucesso; o estado em memória também volta
ao anterior se a persistência falhar. Escritas intercaladas do manager não
apagam alterações independentes. Subcomandos C++ gravam somente a opção
alterada, não materializam todos os padrões sobre o perfil da IA, e preservam
opções desconhecidas/grants específicos de workspace.

## 2. ObservationSystem

Não implementado nesta entrega. Observação nativa permanece desligada em
todos os perfis; `aiWatch=1` antigo não é consentimento nem um watcher ativo.
Menu/status declaram isso, e `.watch 1` rejeita ativação fictícia.
Nenhum monitoramento de tela, teclado global, clipboard, browser, áudio ou
webcam foi adicionado. ReadDirectoryChangesW/inotify, debounce, eventos e
pause/resume reais pertencem a uma etapa posterior.

## 3. CodeAgent

Pipeline atual preservado: regras, conhecimento, analisador leve e validação
oficial por `jls lint`. Comandos Python de leitura/execução agora consultam
`PermissionManager`. Execução assistida usa o runtime que iniciou a ponte,
evitando misturar o build novo com outro `jls` do PATH.
O ProjectIndexer/SymbolIndex baseado na estrutura real da linguagem ainda
precisa ser implementado; regex não é apresentado como AST oficial.

## 4. DeveloperUnderstanding

Reutilizadas entidades e detecção de atos conversacionais do motor atual.
As opções correspondentes têm efeito nesses consumidores existentes.
Inferência de objetivo por projeto, confiança, limitação de sugestões e
personalização não invasiva continuam pendentes. Não houve perfilamento
global ou captura de comportamento fora do workspace.

## 5. CodeFixSystem

`Fixer` e propostas existentes foram preservados. Aplicação automática
continua bloqueada e não há serviço falso ativado por `.autofix 1`.
Diff/preview, validação oficial da proposta, transações multifile,
backup/rollback/undo e confirmação de correções agressivas são pendentes.
Nenhum arquivo de código do usuário é alterado pela IA nesta entrega.

## 6. Permissões

Implementado `core/permissions.py`, integrado a `.open`, `.reload`, `.files`,
`.run` e `.test`. Estados `deny/ask/allow`; padrão `ask` bloqueia até
autorização explícita em `jls config > Permissões`. A autorização `allow`
exige confirmação; Enter significa Não. Perfil avançado/developer não concede
acesso. Grants persistentes ficam no arquivo global confiável, identificados
pelo workspace; outro projeto não herda a autorização.

Projeto pode restringir acesso, mas não concedê-lo; importação não aceita
permissões. Overrides/sessão são somente em memória. **A sessão da TUI termina
ao fechar o menu**: não autoriza automaticamente outro REPL/processo/editor.
Unificar sessões da TUI com uma sessão persistente do agente é pendente.

Execução exige código confiável: isto é controle de autorização, **não sandbox**.
Uma vez executado, o programa JLScript mantém seus recursos normais de rede,
arquivos e dispositivos. O botão explícito do runner da extensão é um fluxo
existente separado; o protocolo unificado de permissões entre todas as ações
do editor também precisa ser concluído antes de ativar observação/automação.

## 7. Privacidade

Não houve push, upload, publicação, envio de código a API ou criação de
telemetria. Comandos `ai` e `config` não iniciam o updater de rede implícito
da CLI. Leitura pelo workspace recusa escapes, symlinks/reparse points,
diretórios internos, nomes sensíveis, binários e arquivos acima de 1 MiB.
Isso não é uma auditoria completa de TOCTOU contra um atacante local que
altera caminhos enquanto uma operação ocorre; abertura por handles nativos
com identidade revalidada é trabalho futuro antes de operações de escrita.

Exportação usa allowlist: sem tokens, endpoints, grants, fonte ou conversas;
não sobrescreve arquivo existente. Importação é validada por inteiro, requer
confirmação e, nesta V1, só aplica ao escopo global. Reset exige confirmação,
não apaga código e preserva opções globais desconhecidas de outros módulos.
Não há controles fictícios de rede, modelos, Git ou credenciais.

## 8. Cache e memória

Histórico curto legado é local, no diretório temporário gerenciado da IA,
podendo conter texto/código fornecido ao assistente. Não é log público nem
exportado. A persistência agora tem marcador de ownership, escrita atômica e
limite de 2 MiB por sessão. `.clear` recusa JSONs alheios, links e arquivos
que não correspondem a históricos da IA; compatibilidade com o formato
legado é mantida. Não limpa caches de outras ferramentas.

Cache de índices por hash/mtime/versão do parser, TTL, limites agregados,
limpeza configurável e logs redigidos ainda não foram implementados.
Não se deve interpretar a memória curta existente como esses novos sistemas.

## 9. UI

`integration/settings_tui.py` usa console nativo, sem biblioteca externa.
`ProcessRunner::executarInterativo` lança Python com argumentos separados,
sem shell, herdando o mesmo terminal. Modos/cursor são restaurados ao sair.
Setas navegam; Enter/Espaço alteram; esquerda/direita alternam valores;
`/` busca; `g/p/s` escolhem escopo; Esc volta/cancela; q/Ctrl+C encerram.
São apresentados descrição, valor, origem e restrições. PT/EN respondem ao
idioma efetivo. Em pipes/CI: lista somente leitura, sem esperar entrada.

Tipos efetivamente usados: Toggle, Select, Text, Permission, Action e Info.
Number/Slider, toda a árvore extensa de categorias do prompt e opções sem
consumidor real ainda estão pendentes. Aparência/efeitos nativos são globais;
não é alegado suporte por projeto a um renderer que só lê configuração global.
As teclas foram exercitadas via Windows ConPTY real, não mocks de teclado.
Isso não equivale à inspeção visual manual da janela de terminal do usuário.

## 10. Performance e arquitetura

Não existe loop de observação/polling nem indexação do repositório no startup.
Carregamento de configuração é limitado a 256 KiB global/64 KiB projeto.
Leituras de fonte são limitadas a 1 MiB; histórico a 2 MiB por arquivo.
A TUI bloqueia aguardando entrada nativa; não faz busy loop.

Vantagens: um manager, compatibilidade com a CLI, proteção contra perda de
opções e autorização verificável. Trade-offs: grants V1 são por workspace,
sem listas granulares de diretórios; importação global apenas; configurações
de sessão ainda não cruzam a fronteira entre processos. A evolução deve
aproveitar esses contratos, sem introduzir outro backend global de settings.

## 11. Arquivos e componentes afetados

Novos arquivos:

- `JLS_AI/core/settings_schema.py`: `SettingDefinition`, catálogo/validação.
- `JLS_AI/core/permissions.py`: `PermissionManager.require/status`.
- `JLS_AI/integration/settings_tui.py`: `TerminalKeys` e `SettingsTUI`.
- `tests_oficioal/ai/test_settings_security.py`: contratos, privacidade/persistência.
- `tests_oficioal/integration/ai/test_settings_windows.py`: integração Windows real.
- Este relatório.

Arquivos existentes atualizados:

- `JLS_AI/core/settings.py`: manager, escopos, persistência, import/export/reset.
- `JLS_AI/core/context.py`: ownership/limites do histórico curto.
- `JLS_AI/core/engine.py`: workspace explícito e integração do manager.
- `JLS_AI/agent/workspace.py`: limite/privacidade de leitura.
- `JLS_AI/commands/handlers.py` e `router.py`: autorização e falhas visíveis.
- `JLS_AI/main.py`: entrada da TUI e status verificável.
- `tests_oficioal/ai/test_commands_settings.py`: execução com autorização explícita.
- `JLS_AI/README.md`: uso e limites.
- `src/application/ai/process_runner.hpp/.cpp`: processo interativo nativo.
- `src/application/ai/jlai_engine.hpp/.cpp`: TUI, status real, mesmo runtime.
- `src/application/cli/config_manager.hpp/.cpp`: merge/lock/atomicidade.
- `src/application/cli/jls_cli_maintenance.cpp`: roteamento de `jls config`.
- `src/application/cli/jls_cli_ai.cpp`: códigos de falha de comando/status.
- `src/application/cli/jls_cli.cpp`: não inicia updater em AI/settings.
- `vscode-extension/execution/jlsai-bridge.js`: caminho global consistente e
  flag de watcher não confundida com serviço ativo.
- `tests_oficioal/editor/jlsai-bridge.integration.test.js`: caminho global e
  ausência de watcher fictício, além da execução real já existente.
- `CMakeLists.txt`: registro das suítes de configuração/ConPTY no CTest.

## 12. Testes

Evidências de execução real: menu e teclas no Windows, Enter=Não, autorização
seguida de `.run` de um arquivo `.jls`, idioma de projeto consumido por uma
resposta real, exportação Unicode sem segredo, importação/reset/cancelamento,
Ctrl+C e falha de persistência/status. Uma corrida no teste que procurava um
prompt depois de já recebê-lo foi corrigida usando o offset anterior à tecla.
Os oito casos daquela rodada passaram três vezes consecutivas. A suíte final
acrescentou a verificação de exit code de status inválido.

Resultado final: **105 testes Python da IA**, **14 suítes Node da extensão**
e **102/102 CTests selecionados** aprovados (82,87 s na última rodada).
Incluem 17 casos de segurança/configuração e nove casos de console Windows
real. Logs finais em `artifacts/ai-settings/2026-10-12/`: `python-tests.log`,
`extension-tests.log` e `ctest-final.log`. Transcrições ConPTY/fixtures reais
permanecem em `artifacts/packages/integration/<id>/`, pois a suíte reutiliza
o harness existente, sem criar outro controlador de terminal.

Dez testes de aparelhos, áudio físico e
janelas gráficas não são considerados revalidados nesta entrega. Não foram
encerrados processos/janelas do usuário para forçar esses testes.

## 13. Build e execução

Toolchain existente preservada: MSYS2 UCRT64 GCC, Ninja, C++17, Release,
warnings-as-errors. Build e link executados, não apenas configuração do CMake.

```powershell
$env:PATH = 'C:\msys64\ucrt64\bin;' + $env:PATH
cmake --build build --parallel 4
.\build\jls.exe --version
.\build\jls.exe --no-color run tests_oficioal/cli/fixtures/hello.jls
.\build\jls.exe config
```

Executável: `D:\JLScripter\build\jls.exe`; versão `JLScript 3.2.0`;
programa real imprime `ola-cli`. A execução assistida autorizada imprime
`config-real`. Runtime instalado/VSIX não foram sobrescritos; nenhum recurso
foi removido para fazer o build passar. Para usar as alterações agora,
execute o binário do build; atualização da instalação é uma etapa separada.

## 14. Pendências e próxima sequência

1. Concluir a superfície de configuração conforme novos consumidores reais
   forem implementados, não cadastrar dezenas de switches sem efeito.
2. LanguageIntelligence/ProjectIndexer/SymbolIndex com parser/AST reais e
   imports, scopes e dependências verificados; não promover regex a AST.
3. Observation V1 nativa com opt-in/consentimento, escopos, debounce,
   invalidação incremental, pause/resume/status/doctor verificáveis.
4. Compreensão de tarefa/sugestões limitadas; sem perfilamento invasivo.
5. CodeFixSystem com validação, preview, confirmação, transação e undo.
6. Unificar sessões/permissões e eventos do terminal/editor; cache/logs
   seguros, performance e validação final de ponta a ponta.

Não estão concluídos LLM, watcher, indexador de projeto, aplicação automática
de correções, undo multifile ou a totalidade da TUI pedida no prompt mestre.
