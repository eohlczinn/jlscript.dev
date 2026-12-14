# Painel visual de tarefas

**Nível:** Avançado

Aplicativo desktop com campo de texto, botão de adicionar, contador e listagem de tarefas da sessão.

## Executar

No PowerShell, partindo da pasta `examples`:

```powershell
cd .\projetos\09-tarefas-ui
```

```powershell
jls check app.jls
jls run app.jls
```

`check` analisa o código sem executar; `run` executa o aplicativo. Use um `jls` atualizado no PATH.

## Como o projeto funciona

`app.ui` descreve a interface, `app.style` aplica o tema e os callbacks alteram o estado. Requer runtime UI V3 e WebView2 no Windows. Os dados ficam somente na sessão; para persistência veja o projeto 04.

## Roteiro de teste manual

Adicione duas tarefas: contador 2 e lista atualizada. Tente adicionar texto vazio: mensagem de validação. Clique em limpar: contador 0.

As saídas são resultados esperados pela lógica, não logs de uma execução comprovada neste pacote. Veja [validação](../../terminal/VALIDACAO.md).
