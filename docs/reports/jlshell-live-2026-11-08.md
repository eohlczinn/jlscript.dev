# JLShell: painel ao vivo, carregamento e sugestões

## Comandos adicionados

Dentro de `jls`:

```text
.monitor
.monitor --interval 200
.monitor --once
.monitor --json
.traffic
.traffic --watch --interval 500
.traffic --json
.uptime
```

Também funcionam como `.system monitor`, `.system traffic` e `.system uptime`.

O monitor reúne CPU, RAM e tráfego agregado das interfaces ativas, com barras coloridas, contador de atualização, tempo real de coleta e taxa observada de atualizações por segundo. O intervalo aceita 100 a 10000 milissegundos. A taxa observada inclui custo da coleta e processamento da entrada; não é um número fixo derivado da configuração.

**Essa taxa mede o painel do JLShell. Não mede FPS de jogos.** As velocidades em KiB/s são calculadas da diferença dos contadores de bytes das interfaces e do intervalo efetivamente decorrido. Não são um teste de velocidade da internet. Interfaces virtuais ativas podem entrar no agregado. Mudanças ou reinício dos contadores não geram velocidades negativas.

Ctrl+C fecha o painel e restaura a sessão. A quantidade de linhas respeita a altura disponível; para consultas extensas, use `--once`, `--json` ou uma janela maior. Dados ficam limitados ao que o Windows permite consultar, sem elevação de permissões.

## Apresentação e autocomplete

- Carregamento aparece imediatamente e anima enquanto existe coleta. Antes, o primeiro quadro demorava e o spinner era omitido em hosts sem ANSI.
- Console clássico tem fallback com retorno à mesma linha; pipes/JSON não recebem spinner.
- Títulos, valores, barras de uso e seleção usam os tokens do tema existente, respeitando no-color e mono.
- O painel de sugestões mostra o comando primeiro, descrição quando disponível, número de resultados, posição selecionada e atalhos.
- Até seis opções são exibidas por página, adaptadas à altura; setas navegam e Enter aceita sem executar. Esc fecha, Tab/Ctrl+Space continuam disponíveis.
- `.system ` oferece subcomandos; depois de um subcomando, oferece opções em vez de misturar os dois contextos.

Configuração dos efeitos:

```text
.config set terminal.effects.enabled true
.config set terminal.effects.spinner true
.config set terminal.effects.speed normal
.color
```

`terminal.effects.speed` aceita `off`, `fast`, `normal`, `relaxed`. Configurações de no-color/mono continuam tendo prioridade.

## Arquitetura e arquivos

As consultas continuam em `src/application/cli/system/system_metrics.cpp`, roteadas por `system_companion.cpp` com o broker existente. O coletor de rede usa `GetIfTable2`/`FreeMibTable`, sem processo externo, serviço residente ou parser adicional. `terminal/shell_task.hpp` centraliza o carregamento. `repl/repl_commands.cpp` fornece os comandos e suas opções ao autocomplete.

`repl/completion_engine.cpp` resolve o contexto; `repl/line_renderer.cpp` desenha e limpa o painel. Nenhum motor de IA participa do autocomplete básico.

Foram alterados esses seis arquivos existentes, mais os três testes de integração: `test_repl_commands.py`, `test_repl_editor_windows.py`, `test_completion_windows.py`. Este relatório é o único arquivo de fonte/documentação novo desta etapa. Nenhum recurso ou arquivo foi removido.

## Verificação

Build MinGW/UCRT64 concluído com warnings tratados como erros:

```powershell
& C:\msys64\ucrt64\bin\cmake.exe --build build -j 2
ctest --test-dir build -R 'jlshell_(editor_unit|commands_real|editor_conpty_real|completion_conpty_real|local_bridge_real)$' -V
```

**5/5 alvos aprovados, zero falhas:** 48 casos Python mais o executável unitário do editor. Foram validados JSON numérico, intervalo inválido, tráfego real com valores não negativos, monitor atualizando, tempo/taxa apresentados, cancelamento por Ctrl+C, execução posterior, carregamento visível, desativação de efeitos, sugestões e bridge do VS Code.

Evidências: `artifacts/jlshell-live-2026-11-08/regressao.txt` e `saida-real.txt`. Executável validado: `D:\JLScripter\build\jls.exe`.

A instalação ativa foi atualizada em `C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe`. Uma sessão anterior continuava aberta: o Windows permitiu renomear sua imagem para `jls-previous-0ac136fd7ed84b80bdbf4dafd08f53cd.exe` na mesma pasta, preservando a sessão, e copiar o build novo para `jls.exe`. Nenhum processo foi encerrado.

O SHA256 instalado foi comparado ao build: `CE9B413D6B93C1068A2D31884433C19C5CA95E13F57B65D6D604802CCE5EC865`. A cópia instalada executou `.monitor --json`, `.traffic --json`, `.uptime --json`, `.status` e uma função que retornou `42`; a evidência está em `artifacts/jlshell-live-2026-11-08/instalado.txt`. `--version` retornou `JLScript 3.2.0`. A atualização não modifica assinatura digital nem configurações de segurança do Windows. Sessões novas usam o executável atualizado; a sessão antiga mantém sua imagem anterior até sair.
