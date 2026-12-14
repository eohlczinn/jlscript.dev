# Gerenciador de tarefas persistente

**Nível:** Intermediário

Adiciona tarefas, lista pendências e conclui itens por posição. Salva o estado em JSON local entre execuções.

## Executar

No PowerShell, partindo da pasta `examples`:

```powershell
cd .\projetos\04-tarefas
```

```powershell
jls check app.jls
jls run app.jls
```

`check` analisa o código sem executar; `run` executa o aplicativo. Use um `jls` atualizado no PATH.

## Como o projeto funciona

`#json` serializa listas; `#fs` lê e grava o arquivo. O programa usa o diretório atual; não abra um JSON de origem desconhecida. Não há bloqueio para múltiplos processos nem recuperação de JSON corrompido.

## Roteiro de teste manual

Execute três vezes: escolha `1` e digite `Estudar JLS`; escolha `2` para listar; escolha `3` e digite `1`. Uma quarta execução com `2` deve mostrar a tarefa concluída. Teste um índice inválido.

As saídas são resultados esperados pela lógica, não logs de uma execução comprovada neste pacote. Veja [validação](../../terminal/VALIDACAO.md).
