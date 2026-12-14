# Calculadora interativa

**Nível:** Iniciante

Calcula as quatro operações a partir dos dados digitados, com tratamento de divisão por zero.

## Executar

No PowerShell, partindo da pasta `examples`:

```powershell
cd .\projetos\01-calculadora
```

```powershell
jls check app.jls
jls run app.jls
```

`check` analisa o código sem executar; `run` executa o aplicativo. Use um `jls` atualizado no PATH.

## Como o projeto funciona

`chat` recebe texto, `eInteiro` verifica a entrada, `int` converte para número e `func` encapsula as operações. O exemplo aceita operandos inteiros.

## Roteiro de teste manual

Digite `12`, `3`, `/`: resultado `4`. Repita com `12`, `0`, `/`: mensagem de erro. Use `abc` para verificar a validação.

As saídas são resultados esperados pela lógica, não logs de uma execução comprovada neste pacote. Veja [validação](../../terminal/VALIDACAO.md).
