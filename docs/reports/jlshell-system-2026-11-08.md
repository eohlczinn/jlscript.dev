# JLShell — integração real com Windows e editor

Entrega validada em 8 de novembro de 2026 no checkout `D:\JLScripter`.

## O que mudou

A implementação anterior já possuía editor de linha, histórico persistente, decoder VT/ConPTY, autocomplete do runtime, bridge autenticada do VS Code, execução explícita de processos e bridge da JLS AI. Esses componentes foram reutilizados. O parser e o interpretador continuam sendo os oficiais da JLScript.

O `.system` anterior informava apenas processadores lógicos, RAM disponível e disco do diretório atual. Agora as consultas Windows coletam dados nativos sob demanda:

- Sistema: edição, versão, build, arquitetura, hostname e usuário.
- CPU: modelo, núcleos, threads, uso amostrado e clock nominal do registro. O clock nominal não representa o clock instantâneo.
- RAM: total, usada, disponível e percentual.
- Discos: unidades locais, capacidade, uso e espaço disponível ao usuário.
- Processos: PID, nome, working set e CPU amostrada, com filtro e ordenação. Dados sem permissão aparecem como indisponíveis; não há elevação automática.
- Rede: interfaces, estado, IPv4/IPv6, gateways e DNS.
- Projeto: diretório, nome e branch quando disponíveis.

O monitoramento usa a tela alternativa ANSI e atualiza a mesma região. Ctrl+C restaura o terminal e devolve o controle ao REPL. Hosts interativos sem ANSI usam limpeza nativa. Entrada redirecionada recebe erro explícito para `--watch`; consultas únicas e JSON continuam funcionando.

Há um spinner central com tempo real de coleta, sem espera artificial, e restauração da linha por RAII. Estados READY, BUSY, WAITING_INPUT, AI, WATCH e ERROR têm escopos explícitos no shell. A IA permanece um processo/bridge separado, carregado sob demanda.

O catálogo de comandos alimenta as sugestões de `.system`, inclusive subcomandos. Após uma pausa de entrada, comandos incompletos oferecem um painel: setas navegam, Enter aceita a sugestão sem executá-la, outro Enter executa; Esc fecha. Tab e Ctrl+Space continuam disponíveis. Sugestões de código usam os candidatos oficiais do runtime, com aproximação de uma edição quando não há correspondência por prefixo.

`system info` recebe sugestão de `.system info`, sem execução automática. Expressões continuam indo para o runtime. `.help` passou a listar comandos por categoria de forma compacta. `.status`, `.context` e `.history clear` têm handlers reais.

## Como usar

Abra `jls` e digite:

```text
.help
.help system
.status
.context
.system help
.system info
.system info --full
.system info --json
.system cpu
.system cpu --watch
.system memory --watch
.system disk --filter C:
.system processes --sort memory
.system processes --sort cpu --filter jls
.system processes --json
.system network
.history clear
```

As integrações já existentes continuam acessíveis:

```text
.open "D:\meu-projeto"
.open https://example.com
.cat "arquivo.txt"
.which git
.vscode
.ai
.registry
.run arquivo.jls
```

Execução externa usa a forma explícita `! comando`, digitada diretamente pelo usuário. Pipes e outras origens continuam submetidos ao broker de permissões.

## Configurações novas

São persistidas pelo sistema atual de configuração:

```text
.config set terminal.effects.enabled false
.config set terminal.effects.spinner false
.config set terminal.effects.typing false
.config set terminal.effects.speed fast
```

`effects.speed` aceita `off`, `fast`, `normal` e `relaxed`. Digitação opcional só afeta a mensagem curta de boas-vindas; não altera saída de programas. Para desativar cores, use `.color off` ou inicie `jls --no-color`.

## Arquivos desta entrega

Criados:

- `src/application/cli/system/system_metrics.cpp` e `.hpp`: coleta e apresentação de métricas.
- `src/application/cli/terminal/shell_task.hpp`: spinner com encerramento sincronizado.
- `src/application/cli/terminal/shell_state.hpp`: estados e escopos da sessão.
- Este relatório.

Alterados:

- `CMakeLists.txt`: dependência Windows `psapi` para memória de processos. O novo `.cpp` é incluído pela descoberta de fontes já existente.
- `src/application/cli/system/system_companion.cpp` e `.hpp`: roteamento, permissões e rede.
- `src/application/cli/repl/repl_commands.cpp`: comandos, metadata, estado e contexto.
- `src/application/cli/repl/completion_engine.cpp`: subcomandos e aproximação sobre candidatos oficiais.
- `src/application/cli/repl/line_editor.cpp`: painel passivo e aceitação explícita.
- `src/application/cli/repl/terminal_settings.cpp` e `.hpp`: efeitos persistentes.
- `src/application/cli/repl_history.cpp` e `.hpp`: limpeza persistente.
- `src/application/cli/terminal.cpp`: inicialização, título, ajuda e estados.
- `tests/integration/runtime/test_repl_commands.py`, `test_repl_editor_windows.py` e `test_completion_windows.py`: validação real das alterações.

Nenhum arquivo foi removido nesta entrega. Alterações anteriores do checkout foram preservadas.

## Build e testes

```powershell
& C:\msys64\ucrt64\bin\cmake.exe --build build -j 2
ctest --test-dir build -R 'jlshell_(editor_unit|commands_real|editor_conpty_real|completion_conpty_real|local_bridge_real|registry_real)$' -V
```

Resultado final: **6/6 alvos aprovados, zero falhas**, incluindo 52 casos Python e o executável unitário do editor. Os testes verificaram consultas reais, JSON com números, filtros, opções inválidas, configurações, histórico, sugestões, entrada redirecionada, Ctrl+C no watch, execução posterior, multiline/paste, Registry e bridge do VS Code.

Evidências locais:

- `artifacts/jlshell-2026-11-08/regressao.txt`: log detalhado CTest.
- `artifacts/jlshell-2026-11-08/saida-real.txt`: consultas reais ao computador.
- `artifacts/jlshell-2026-11-08/instalado.txt`: função retornando 42, CPU JSON e status executados no binário instalado.

Executável compilado: `D:\JLScripter\build\jls.exe`.

Executável instalado atualizado: `C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe`. O SHA256 instalado foi comparado ao build. A cópia anterior foi preservada em `artifacts/jlshell-2026-11-08/jls-before.exe`. `jls --version` retornou `JLScript 3.2.0`.

## Limites e itens ainda pendentes do prompt completo

- A coleta detalhada nova foi implementada e validada no Windows. As consultas básicas POSIX existentes foram mantidas; não houve validação Linux/Termux desta entrega.
- A busca Ctrl+R existente foi preservada. Ainda não foi substituída por uma lista de vários resultados filtrados; indentação sugerida de blocos também não foi adicionada.
- O spinner central cobre a coleta de métricas. Progresso percentual e cancelamento de todas as tarefas de rede, pacote e IA não foram unificados nesta entrega. O cancelamento validado aqui é o de watch e as rotas já cobertas pela regressão.
- `--json` e os filtros novos cobrem as consultas de métricas; rede continua textual. Não existe um novo backend remoto, sincronização de dados ou serviço de navegador nesta entrega. Abrir arquivos/URLs e o handshake do VS Code usam as integrações reais existentes.
- A JLS AI não recebeu um novo motor nem teve credenciais de provedores testadas nesta tarefa.
- O executável inclui o ícone oficial, mas sua assinatura Authenticode está `NotSigned`. Não foi desativado Defender/SmartScreen, criada exclusão de antivírus ou prometida ausência de avisos. Distribuição assinada requer certificado e configuração de publicação.

Esses limites impedem classificar a totalidade do prompt mestre como concluída. As funcionalidades descritas acima foram compiladas, executadas e testadas.
