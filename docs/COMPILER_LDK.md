# `#compiler` Language Development Kit

## Arquitetura atual

O bootstrap Stage 0 continua em C++. O núcleo compartilhado em
`src/tooling/language/` é consumido tanto por `#compiler`/`#compilador` quanto pelos
comandos `jls language`. Não existe um segundo caminho de execução escondido.

```text
source da linguagem criada
  -> lexer configurado
  -> parser Pratt + statements
  -> AST tipada interna
  -> bytecode tipado
  -> VM de pilha
  -> saída real
```

As definições aprovadas por `lang.build()` são persistidas em
`.jls-languages/<Nome>.jlc`. O comando `jls language run` carrega essa
definição e executa o arquivo pela cadeia acima.

## Feature matrix

| Feature | Lexer | Parser | AST | Bytecode | VM | E2E | Status |
|---|---:|---:|---:|---:|---:|---:|---|
| variables | sim | sim | sim | sim | sim | sim | READY |
| expressions/precedence | sim | sim | sim | sim | sim | sim | READY |
| conditions | sim | sim | sim | sim | sim | sim | READY |
| functions | sim | sim | sim | sim | sim | sim | READY |
| constants | - | - | - | - | - | - | PLANNED |
| loops | - | - | - | - | - | - | PLANNED |
| arrays/maps/objects | - | - | - | - | - | - | PLANNED |
| classes/interfaces/enums | - | - | - | - | - | - | PLANNED |
| modules/async/lambda | - | - | - | - | - | - | PLANNED |
| native/JIT/WASM | - | - | - | - | - | - | PLANNED |
| LSP/debugger/playground | - | - | - | - | - | - | PLANNED |

Uma feature fora de `READY` causa erro `JL904` durante `lang.build()`.

## Self-hosting

`src/selfhost/tools/source_info.jls` é a primeira ferramenta interna escrita em
JLScript. `jls selfhost test` executa essa ferramenta com o runtime oficial;
ela lê o próprio source e usa `compiler.tokenize()` para obter tokens reais.

Status atual: **Stage 1 experimental**. Lexer, parser e runtime da JLScript
continuam canônicos em C++. Formatter, linter e compilador self-host ainda são
`PLANNED`.
