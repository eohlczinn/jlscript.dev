# JLShell — reforma do terminal oficial

Implementação local sobre a CLI e o runtime existentes. O código deste trabalho
não foi publicado nem enviado para serviços de análise. A versão permanece 3.2.0.

## Uso

```text
jls
jls repl
```

O contexto é persistente:

```jls
va x = 10
x
x + 5
```

Os dois últimos resultados são `10` e `15`. Funções, imports e variáveis continuam
disponíveis até `.reset` ou o encerramento da sessão.

### Edição

| Ação | Atalho |
| --- | --- |
| Mover o cursor | Esquerda / Direita |
| Mover por palavras | Ctrl+Esquerda / Ctrl+Direita |
| Início/fim da linha | Home / End |
| Apagar | Backspace / Delete |
| Histórico | Cima / Baixo |
| Busca reversa local | Ctrl+R |
| Sugestões | Tab / Ctrl+Space |
| Navegar nas sugestões | Cima / Baixo / Tab / Shift+Tab |
| Aceitar/fechar sugestões | Enter / Esc |
| Limpar a viewport | Ctrl+L |
| Cancelar entrada/bloco ou interromper runtime | Ctrl+C |
| Sair com entrada vazia | Ctrl+D / Ctrl+Z |

O código do editor é texto puro. Cores, ghost text e destaque de delimitadores não
entram no código executado. Blocos grandes são exibidos em uma janela limitada
próxima ao cursor, com `[...]`; o conteúdo integral permanece no buffer.

A colagem com bracketed paste fica no buffer até confirmação. O backend Windows
também trata LF recebido pelo ConPTY como continuação inerte, pois a tradução do
host pode remover os delimitadores de bracketed paste. Hosts que colam CRs sem
informar a origem da entrada precisam de verificação específica; não existe uma
identificação universal de colagem nesses casos.

Quando a primeira linha de uma colagem contém um comando registrado, o primeiro
Enter coloca as linhas na fila de revisão. O JLShell apresenta cada linha no
editor e só a executa após outro Enter. Ctrl+C cancela a fila restante. Colagens
de código continuam no editor de blocos e podem ser confirmadas em conjunto.

### Comandos

`.help` é gerado do registro de comandos. `.help <comando>` exibe uma entrada.

- Sessão: `.editor`, `.break`, `.reset`, `.vars [nome]`, `.modules`, `.history`,
  `.debug`, `.version`, `.info`, `.status`, `.context`, `clear`, `sair`.
- Arquivos/projeto: `.load "arquivo.jls"`, `.run "arquivo.jls"`, `.reload`,
  `.time <código>`, `.build`, `.compile`, `.test`, `.fmt`, `.lint`, `.preview`.
- Diretório: `.cwd`, `.cd "diretório"`.
- Configuração: `.config`, `.config get terminal.<chave>`,
  `.config set terminal.<chave> <valor>`, `.theme <tema>`, `.doctor`.
- Integrações: `.ai [pergunta]`, `.registry [comando]`, `.vscode`.
- Pacotes: `.install`, `.uninstall`, `.update`, `.list`, `.search`, além dos
  comandos existentes com o prefixo `jls`.
- Sistema: `.system info`, `.system cpu`, `.system memory`, `.system disk`,
  `.system network`, `.system processes`; `.ls`, `.dir`, `.tree`, `.cat`,
  `.open`, `.which`, `.where`.

`.editor` acumula um bloco até Ctrl+D; Ctrl+C ou `.break` cancela. `.vars` lista
somente nomes e tipos. O valor é mostrado apenas com `.vars nome`.

As formas `.run`, `.build`, `.test` e demais comandos da CLI encaminham para os
mesmos handlers de `JlsCli`/`CommandRouter`. Não há outro compilador nem outra CLI.
Os aliases antigos de ajuda, saída, histórico, pacotes, JLS_AI e Registry são
preservados.

`clear` substitui `.clear`; `limpar` e `cls` também funcionam. A limpeza apaga
a tela e o scrollback do terminal, preservando variáveis e histórico de comandos.
Em versões do ConPTY que descartam `ED 3`, a extensão recebe `clearScreen`
pelo pipe autenticado e limpa o frontend do VS Code. Só a aba ativa da sessão
pode ser limpa. Fora do VS Code, o descarte de scrollback depende do host;
a área visível é limpa pelas sequências VT ou pela API de console Win32.
Para sair, use `sair`, `exit` ou `quit`. Atalhos: **Ctrl+L** faz a mesma limpeza e **Ctrl+D/Ctrl+Z** encerra
com a linha vazia. Em `.editor`, Ctrl+D continua executando o bloco.
No modo JLS AI, `clear` limpa a tela sem excluir a conversa; `sair` volta ao JLShell.
Os terminais e perfis criados pela extensão mantêm um shell pai aberto: `sair`
encerra o REPL e devolve o prompt do PowerShell (ou `/bin/sh` no POSIX), sem
fechar a aba. Uma nova execução pelo editor cria outra sessão autenticada.
Com cores habilitadas, nomes de comandos reconhecidos ficam amarelos e nomes
desconhecidos ficam vermelhos enquanto são digitados. O destaque consulta o
registro real e os bindings da sessão; não executa código nem substitui os
diagnósticos oficiais de sintaxe. Temas mono e `--no-color` continuam sem cores.

Esse ajuste foi recompilado, instalado e validado pelos cinco testes do editor,
comandos, ConPTY, completion e bridge. Os testes incluem Ctrl+L, Ctrl+D, `clear`
preservando variáveis, `sair` encerrando a sessão, amarelo/vermelho e ausência de
falsos erros em funções/variáveis declaradas. Evidências adicionais:
`artifacts/jlshell-reform/test-clear-colors.log` e `installed-clear-colors.log`.

### Operações externas

```text
! git status
! npm --version
```

É necessário `!` seguido de espaço e uma linha digitada diretamente pelo usuário,
com `terminal.externalCommands=true`. Entrada redirecionada, colagem e bridge não
ganham esse acesso. Texto desconhecido continua sendo código JLScript ou erro de
comando; nunca é executado automaticamente pelo sistema operacional.

## Configuração

```text
jls config terminal
jls config get terminal.promptStyle
jls config set terminal.promptStyle context
jls config set terminal.historyLimit 1000
jls config set terminal.theme jls
```

`jls config terminal` abre um menu numérico em TTY; redirecionado, lista os valores
sem interação. O menu e `get/set` usam o mesmo schema e o `ConfigManager` existente.

| Chave `terminal.*` | Padrão / valores |
| --- | --- |
| `theme` | `inherit`; `dark`, `light`, `mono`, `jls` |
| `promptStyle` | `default`; `minimal`, `context` |
| `inlineSuggestions` | `true` |
| `syntaxHighlight` | `true` |
| `bracketMatching` | `true` |
| `completionMenu` | `true` |
| `acceptSuggestionRight` | `false` |
| `multilineNumbers` | `false` |
| `history` | `true` |
| `historyLimit` | `1000`, intervalo `1..10000` |
| `gitContext` | `true` |
| `companion` | `true` |
| `companionLevel` | `normal`; `quiet`, `helpful` |
| `externalCommands` | `true`, limitado à entrada direta explícita |
| `vscodeBridge` | `true`, só conecta se houver credenciais locais fornecidas |
| `scrollFollowInput` | `true` |

O contexto do prompt lê apenas o cwd e até oito pais. O Git é lido pelo arquivo
HEAD, com cache; não é executado a cada tecla. O bridge é iniciado na abertura da
sessão; alterar `vscodeBridge` exige reabrir o JLShell.

## VS Code

Comandos adicionados:

- **JLScript: Abrir JLShell** (`jls.abrirJLShell`);
- **JLScript: Executar arquivo no JLShell** (`jls.executarNoJLShell`).

O botão **Executar JLS** usa `jlscript.runMode`:

- `terminal` (padrão): JLShell persistente, arquivo enviado por protocolo local;
- `output`: executor anterior, incluindo sua detecção de recursos interativos.

**Executar com JLS AI** continua sendo o modo assistido separado. O OutputChannel
e os executores existentes permanecem disponíveis.

O gerenciador reutiliza a sessão por workspace e recria terminais fechados. O item
da status bar reflete handshake e execução reais. Há um perfil **JLShell** para
abrir `jls repl` independentemente da ponte. Esse perfil independente não anuncia
conexão com a extensão sem handshake.

Se `terminal.integrated.scrollToBottomOnInput=false`, a extensão oferece uma vez
a abertura das configurações. Ela não altera a configuração global.

## Arquitetura e arquivos

### Defeitos corrigidos e responsabilidades

O cursor lógico e o texto da entrada passaram a pertencer ao editor, separados do
cursor físico e do scrollback do host. O renderer apaga somente as linhas que
pintou e recalcula o wrapping no resize; ConPTY/VS Code continuam responsáveis pelo
histórico visual. O backend permanece vivo na sessão e lê um registro por vez,
evitando consumir antecipadamente o próximo comando ou a resposta de `chat`.

A saída de threads usa um coordenador que remove a entrada visível, escreve a
saída e repinta o buffer protegido. O callback de uma thread não consulta a fila de
entrada nem recalcula sugestões. Outra pintura feita depois de Enter foi removida
porque duplicava o trabalho do renderer e deslocava linhas longas.

Na conclusão dos testes foi encontrado um defeito adicional: abortar a I/O de
`ReadConsoleW` devolvia o controle ao programa, mas podia deixar o leitor cooked
interno do ConPTY capturando o próximo comando, mesmo com o modo raw restaurado.
`ConsoleWin32::interromperEntrada()` agora conclui somente a leitura registrada e
descarta sua resposta cancelada. Não escreve código no REPL. O registro é removido
antes de restaurar o modo; o bridge sincroniza o cancelamento com o fim da execução.
O teste usa texto parcial, senha sem eco e uma execução digitada posterior.

O loop Win32 de `#ui` também observa a solicitação de parada sem ficar preso em
`GetMessageW`. Fechar/interromper a janela libera seus recursos e mantém a sessão.
`ExecutionEngine` classifica essa interrupção como saída 130, incluindo uma leitura
de entrada cancelada, em vez de tratá-la como erro interno da linguagem.

Essas alterações pertencem ao terminal, à entrada de console e à coordenação da
execução. Não introduzem outra gramática, outro interpretador ou um terminal
emulado. O custo é manter adaptadores específicos de host e validá-los em cada
plataforma; a alternativa de reescrever a CLI inteira ampliaria o impacto.

| Responsabilidade | Local |
| --- | --- |
| Facade e sessão persistente | `src/application/cli/terminal.*` |
| CLI e registro comum | `command_router.*`, `jls_cli.*`, `jls_cli_help.cpp` |
| Comandos da sessão e adaptadores CLI | `src/application/cli/repl/repl_commands.cpp` |
| Buffer/cursor Unicode | `repl/line_buffer.*` |
| Edição e eventos | `repl/line_editor.*` |
| Redraw, wrapping, janela visual e resize | `repl/line_renderer.*` |
| Prompt, contexto local, sanitização | `repl/prompt_renderer.*` |
| Completion local e pacotes | `repl/completion_engine.*`, `repl/package_completion.*` |
| Destaques de código e delimitadores | `repl/syntax_highlight.*`, `repl/bracket_matcher.*` |
| Configuração/menu | `config_manager.*`, `repl/terminal_settings*` |
| Diagnóstico da sessão | `repl/diagnostic_renderer.*`, diagnósticos oficiais existentes |
| Backend por capacidades e decoder VT | `terminal/terminal_backend.*`, `terminal/vt_input.cpp` |
| Output coordenado | `terminal/terminal_output.*` |
| Histórico privado e limitado | `repl_history.*` |
| Informações/operações locais e permissões | `src/application/cli/system/` |
| Protocolo e pipe local | `src/application/cli/bridge/` |
| Execução, reset, introspecção e limites | `src/runtime/execution/`, `src/runtime/interpreter/` |
| Metadata nativa compartilhada | `src/tooling/language/native_metadata.*`, `generated/native_completion.hpp` |
| Integração da extensão | `vscode-extension/execution/jlshell-manager.js`, `local-bridge.js`, `extension.js` |

Os componentes separados desta entrega estão em `src/application/cli/repl/`
(`line_buffer`, `line_editor`, `line_renderer`, `prompt_renderer`,
`completion_engine`, `package_completion`, `syntax_highlight`, `bracket_matcher`,
`diagnostic_renderer`, `terminal_settings`, `terminal_settings_menu` e
`repl_commands`), `terminal/` (`terminal_backend`, `terminal_output`, `vt_input`),
`bridge/` (`bridge_protocol`, `bridge_transport`, `local_bridge`) e `system/`
(`permission_broker`, `system_companion`). As interfaces C++ usam os pares `.hpp`
e `.cpp` onde necessário.

Integrações existentes atualizadas: `CMakeLists.txt`, `terminal.*`,
`command_router.*`, `jls_cli.*`/help/manutenção, `config_manager.*`, `console_win32.*`,
`repl_history.*`, temas, `runtime/execution/execution_engine.*` e
`runtime/interpreter/` para introspecção e limites. A superfície nativa de
completion fica em `src/tooling/language/native_metadata.*` e no header gerado.

Na extensão foram atualizados `package.json`, `README.md`, `extension.js`, o
gerador de metadados e os adaptadores de execução. Novos arquivos de integração:
`execution/jlshell-manager.js`, `execution/local-bridge.js`,
`tests/jlshell-manager.test.js` e `tests/jlshell.vscode.test.js`. O script
`scripts/test-smart-runner.ps1` também valida a extensão instalada em perfil isolado.

Cobertura nativa adicionada em `tests_oficioal/unit/repl_editor_test.cpp` e
`tests_oficioal/integration/runtime/test_repl_commands.py`, `test_repl_editor_windows.py`,
`test_local_bridge_windows.py`. Os testes anteriores de Registry/pacotes foram
adaptados ao contrato sem prompt em pipes; os de UI verificam a superfície de
documento e sua pintura offscreen. PostgreSQL usa um pacote real gerado a partir
da instalação local do teste, sem depender de um catálogo removido do checkout.

Não foi substituído o lexer, parser, AST, interpreter ou runtime. `SourceCompleteness`
permanece autoritativo para decidir se um bloco está incompleto. O syntax highlight
usa a tabela real de keywords e os builtins existentes.

O catálogo público gerado pela extensão também produz o header de completion
nativo. O CMake atualiza esse header localmente quando há Node instalado; releases
de código incluem um snapshot para build sem Node. Node não é incorporado ao
executável. Métodos/propriedades nativos vêm desse catálogo, sem getters, import,
funções ou rede durante a sugestão. Tipos não descritos no catálogo retornam uma
lista vazia, sem inventar membros. Essa camada pode ser reutilizada por um futuro
Language Server; não foi anunciado um LSP completo nesta tarefa.

## Segurança e limites

- Histórico filtra segredos tanto em memória quanto no disco. Também rejeita
  controles de terminal. Escrita atômica; ACL do usuário/SYSTEM no Windows e 0600
  no POSIX; caminhos de histórico com links/reparse points são recusados.
- Buffer/bloco de entrada: 1 MiB; histórico por entrada: 4 KiB; diretórios de
  completion: 256 entradas; menu: até oito itens; cat: 256 KiB; tree: profundidade
  e quantidade limitadas.
- Sessão: 16 MiB de código submetido e 200 mil nós de AST, incluindo adoção por
  imports. `.reset` libera o contexto. Não há descarte silencioso de funções vivas.
- O output usa um mutex recursivo e callbacks de pintura separados da leitura do
  teclado. Produtores do runtime são encerrados antes da desmontagem do console.
- Metadata de nomes, caminhos, projeto e erros é sanitizada. Output direto do
  programa continua separado dessa apresentação.
- `PermissionBroker` distingue entrada direta, extensão, AI, remoto, pipes e
  colagem. AI fica em leitura; operações sensíveis de integrações exigem
  confirmação ou são bloqueadas. Controle remoto permanece desativado.

A política de integração não é uma sandbox do sistema operacional: executar um
programa de um workspace confiável continua executando código JLScript com os
recursos normais do runtime.

### Protocolo local v1

Pipe Windows, nome aleatório, token aleatório de 256 bits e validação do PID do
servidor. O token não aparece em argumentos e é removido do ambiente antes de
subprocessos do runtime. Nenhuma porta TCP é aberta por essa integração.

Handshake, prontidão, início/fim e respostas são mensagens estruturadas. Operações
permitidas: `runFile`, `stop`, `status`. Tamanho máximo de frame: 64 KiB; fila de
execução limitada; timeout do handshake e I/O limitado. Não existe operação de
shell arbitrário. Arquivos precisam ser `.jls`, existir dentro do workspace
confiável e resultar de ação explícita. Caminhos externos são recusados antes de
consultar seu filesystem; links internos são resolvidos e conferidos novamente.

O transporte C++ desta versão implementa Windows Named Pipe. O terminal POSIX
tem backend próprio; Unix Domain Socket para o bridge continua como extensão
futura. Não considerar macOS/Linux/Termux certificados sem executar sua matriz
nesses sistemas.

## Verificação

Comandos locais:

```text
cmake --build build --parallel 3
ctest --test-dir build --output-on-failure
cd vscode-extension
npm run compile
npm test
node tests/jlshell-manager.test.js
powershell -NoProfile -File scripts/test-smart-runner.ps1 -JLShell
```

Para inspeção visual da janela isolada, acrescentar `-Ui`. Não usa nem fecha a
janela de trabalho do usuário. O script mantém configurações, histórico e arquivos
em `artifacts/smart-runner/<id>/`.

Testes novos cobrem backend falso, cursor, Unicode, VT, colagem, reflow, limites,
completion passiva, pacotes locais, registro, permissões, sanitização, histórico,
reset, contexto, menu, Ctrl+C, output de thread, pipes e execução real via ConPTY.
A suíte do Extension Host verifica o VS Code real, persistência entre arquivos,
paths Unicode/espaço, chat, interrupção, scrollback e recriação do terminal.

Evidências ficam em `artifacts/jlshell-reform/`, `artifacts/packages/integration/`
e `artifacts/smart-runner/`.

### Resultado verificado em 27/10/2026

- Build e link completos com o CMake/Ninja e o toolchain UCRT64 já configurados,
  C++17, Release e warnings tratados como erros.
- **125 testes nativos validados**: a rodada completa final aprovou 124; o teste
  de bridge foi repetido e aprovado após corrigir o fixture para aguardar o evento
  `ready` depois da execução digitada. Evidências: `ctest-final.log` e
  `ctest-rerun-final.log`. A suíte do bridge executa seis cenários reais.
- `npm run compile` e as 18 suítes de `npm test` passaram, incluindo a nova suíte
  do gerenciador JLShell e do pipe autenticado.
- Extension Host real, também com runtime e extensão instalados: oito cenários
  aprovados, incluindo execução persistente, Unicode, `chat`, parada durante
  leitura de entrada e durante janela nativa, scrollback com digitação posterior
  e recriação do terminal.
- O modo Output anterior e o terminal separado da JLS AI passaram na regressão
  do VS Code real.
- Runtime copiado e verificado por SHA-256 em `bin/jls.exe` e na instalação
  `%LOCALAPPDATA%/Programs/JLScript/bin/jls.exe`, com backup do executável anterior.
- VSIX `vscode-extension/dist/jlscripter-3.2.0.vsix` instalado localmente.
- `jls --version`: `JLScript 3.2.0`. O arquivo real
  `artifacts/jlshell-reform/demo.jls` exibiu `JLShell: execucao real` e `15`.

Logs principais: `ctest-final.log`, `ctest-rerun-final.log`,
`extension-tests-final.log`, `bridge-stop-real.log`,
`installed-cancellation-real.log`, `vsix-package-final.log`, `sync-installed.log`
e `install-extension.log`, todos em `artifacts/jlshell-reform/`.
`installation-verification.json` registra o executável instalado, o SHA-256 igual
ao build e a saída real do programa de demonstração.
`test-verification.json` consolida os 125 resultados por ID, preservando qual log
comprova a aprovação de cada teste, sem apagar os logs das falhas anteriores.

O teste da extensão instalada está em
`artifacts/smart-runner/54c948455866498897a04dc02bd74cfb/project ação/jlshell-verification.txt`.
O transcript da entrada cancelada, senha e UI no executável instalado está em
`artifacts/packages/integration/b1f3838eb04a43a0a196be510c5c4991/cancel-session.txt`.

Para carregar a atualização na janela de trabalho que já estava aberta, salve os
arquivos e execute **Developer: Reload Window**. O instalador público e o
Marketplace não foram publicados neste trabalho.

A captura visual automática do Windows falhou com `FrameArrived timed out` e
`window capture timed out`, inclusive após reiniciar a ferramenta. Os testes
executaram o terminal e a extensão reais, mas não se declara inspeção visual por
screenshot concluída. A matriz manual abaixo continua aplicável aos outros hosts.

### Matriz de hosts

| Host | Cobertura |
| --- | --- |
| Windows ConPTY | Testes reais automatizados de entrada/execução/resize |
| VS Code integrado | Extension Host real, pipe e terminal reais |
| PowerShell/CMD iniciando o executável | Mesmo runtime; checklist visual adicional recomendado |
| Windows Terminal | Backend detectado; testar visualmente na instalação disponível |
| Console Host clássico | Entrada nativa e QuickEdit tratados; validar seleção/scroll no host disponível |
| Redirecionamento/CI | Testes sem banner, prompt ou ANSI |
| POSIX/Termux | Implementação preservada/preparada; execução não certificada neste Windows |

No teste manual de scroll: produzir saída, rolar para cima sem digitar, confirmar
que é possível ler o histórico; digitar, completar e executar; verificar cursor e
resultado. Depois repetir com resize, texto Unicode e uma thread produzindo saída.
Em VS Code conferir também `scrollToBottomOnInput` sem alterar preferências globais.
