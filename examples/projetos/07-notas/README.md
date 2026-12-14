# Boletim escolar

**Nível:** Iniciante

Calcula média de avaliações e classifica estudantes segundo a regra de aprovação definida no exemplo.

## Executar

No PowerShell, partindo da pasta `examples`:

```powershell
cd .\projetos\07-notas
```

```powershell
jls check app.jls
jls run app.jls
```

`check` analisa o código sem executar; `run` executa o aplicativo. Use um `jls` atualizado no PATH.

## Como o projeto funciona

`media` combina `reduzir` e `tamanho`. A condição usa média mínima 7. Os dados de exemplo não incluem listas vazias; acrescente essa validação antes de permitir entrada livre.

## Roteiro de teste manual

Ana: 8, aprovada; Bruno: 5, recuperação; Carla: 7, aprovada.

As saídas são resultados esperados pela lógica, não logs de uma execução comprovada neste pacote. Veja [validação](../../terminal/VALIDACAO.md).
