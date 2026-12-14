# Ferramenta de conversão CLI

**Nível:** Intermediário

Aplicativo de terminal com #cli, subcomandos, parâmetros e aliases. Converte quilômetros em metros e horas em minutos.

## Executar

No PowerShell, partindo da pasta `examples`:

```powershell
cd .\projetos\10-cli-ferramentas
```

```powershell
jls check app.jls
jls run --help
```

Se o help do runtime confirmar argumentos posicionais depois do arquivo, tente:

```powershell
jls run app.jls distancia 5
jls run app.jls tempo 2
```

Se a instalação exigir separador `--`, use a sintaxe exibida na ajuda. Não confunda `jls run --help` (ajuda do runtime) com a ajuda da aplicação criada por `#cli`.

`check` analisa o código sem executar; `run` executa o aplicativo. Use um `jls` atualizado no PATH.

## Como o projeto funciona

`cli.criar` declara a aplicação, `app.comando` cadastra subcomandos, `arg` configura um argumento e `executar` recebe o contexto. A forma de encaminhar argumentos depende do roteador `run` da instalação; não é confirmada pelo ZIP.

## Roteiro de teste manual

Com encaminhamento de argumentos ativo: `distancia 5` deve retornar 5000 m; `tempo 2` retorna 120 min. O alias `km` equivale a `distancia`.

As saídas são resultados esperados pela lógica, não logs de uma execução comprovada neste pacote. Veja [validação](../../terminal/VALIDACAO.md).
