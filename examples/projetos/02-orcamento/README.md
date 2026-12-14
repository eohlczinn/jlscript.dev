# Controle de orçamento

**Nível:** Iniciante

Calcula despesas, saldo disponível e percentual comprometido do orçamento. Não usa serviços externos.

## Executar

No PowerShell, partindo da pasta `examples`:

```powershell
cd .\projetos\02-orcamento
```

```powershell
jls check app.jls
jls run app.jls
```

`check` analisa o código sem executar; `run` executa o aplicativo. Use um `jls` atualizado no PATH.

## Como o projeto funciona

`reduzir` acumula despesas, `mapear` transforma cada registro em uma linha e `juntar` monta o texto. Os valores são dados demonstrativos editáveis.

## Roteiro de teste manual

Despesas: 1600; saldo: 900; comprometimento: 64%. Edite os valores para simular outro mês.

As saídas são resultados esperados pela lógica, não logs de uma execução comprovada neste pacote. Veja [validação](../../terminal/VALIDACAO.md).
