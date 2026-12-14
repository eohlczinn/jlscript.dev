# Relatório de vendas

**Nível:** Intermediário

Lê um arquivo CSV de vendas simples, calcula faturamento e exporta um relatório. Demonstra processamento de dados reais em arquivo.

## Executar

No PowerShell, partindo da pasta `examples`:

```powershell
cd .\projetos\06-relatorio-vendas
```

```powershell
jls check app.jls
jls run app.jls
```

`check` analisa o código sem executar; `run` executa o aplicativo. Use um `jls` atualizado no PATH.

## Como o projeto funciona

O leitor ignora o cabeçalho, separa três campos e valida os valores. O preço é inteiro em centavos para evitar arredondamento monetário. O formato é CSV simplificado, sem aspas, vírgulas internas ou quebras de linha em campos.

## Roteiro de teste manual

Com o CSV fornecido: 3 vendas válidas, 1 rejeitada, faturamento de 35500 centavos (R$ 355,00). Confira `Get-Content .\relatorio-vendas.txt`.

As saídas são resultados esperados pela lógica, não logs de uma execução comprovada neste pacote. Veja [validação](../../terminal/VALIDACAO.md).
