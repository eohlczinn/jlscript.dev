# Controle de estoque

**Nível:** Intermediário

Consulta produtos, calcula o valor total em estoque e identifica itens abaixo do limite mínimo. Exporta relatório em arquivo de texto.

## Executar

No PowerShell, partindo da pasta `examples`:

```powershell
cd .\projetos\03-estoque
```

```powershell
jls check app.jls
jls run app.jls
```

`check` analisa o código sem executar; `run` executa o aplicativo. Use um `jls` atualizado no PATH.

## Como o projeto funciona

Os objetos armazenam dados de produtos. `filtrar` seleciona os itens de reposição e os resultados da busca; `arquivo.escrever` grava o relatório local, sobrescrevendo a versão anterior.

## Roteiro de teste manual

Busque `mouse`: o produto tem quantidade 2. Valor total: 3300; reposição: Mouse. Confira `Get-Content .\estoque-relatorio.txt`.

As saídas são resultados esperados pela lógica, não logs de uma execução comprovada neste pacote. Veja [validação](../../terminal/VALIDACAO.md).
