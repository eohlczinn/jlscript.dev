# MiniLang

Exemplo executável do primeiro Language Development Kit da JLScript.

```powershell
jls run language.jls
jls language inspect MiniLang example.mini --tokens
jls language doctor MiniLang
jls language run MiniLang example.mini
```

A saída final esperada é `30`. Esta fase suporta somente sintaxe `brace`,
tipagem `dynamic`, execução `bytecode` e as features `variables`,
`expressions`, `conditions` e `functions`.
