# Expressões matemáticas

O parser matemático tem AST própria imutável. O lexer/parser geral do JLScript não foi substituído.

```text
expression := sum [ '=' sum ]
sum        := product { ('+' | '-') product }
product    := unary { ('*' | '/') unary }
unary      := ('+' | '-') unary | primary { '!' } [ '^' unary ]
primary    := NUMBER | IDENTIFIER | IDENTIFIER '(' sum ')' | '(' sum ')'
```

Números aceitam notação científica. Potência é associativa à direita; `2^3^2=512`, `-2^2=-4`, `2*(5+3)^2=128`. Complexos são escritos `3+4*i`; multiplicação implícita `4i` não é sintaxe desta gramática. PI/pi, E/e e i são constantes reconhecidas. Os nomes reservados destas constantes não contam como variáveis livres.

Chamadas unárias: sin/seno, cos/cosseno, tan/tangente, asin/aseno, acos/acosseno, atan/atangente, sqrt/raiz, cbrt, abs/absoluto, exp, ln/log, floor, ceil, round, factorial/fatorial. Funções reais mantêm seus domínios. Para logaritmo complexo use a API explícita `calc.logComplexo` fora da expressão. Fatorial: inteiro de 0 a 1000. Nenhum import, arquivo, rede, comando do sistema ou acesso automático ao escopo JLScript é permitido.

```jls
import #calc
va e=calc.expressao("x^2+y")
mostrar(calc.substituir(e,{x:2}))
mostrar(calc.avaliar(e,{x:2,y:3}))
mostrar(calc.variaveis(e))
```

Expressões expõem `variables/variaveis`, `constant/constante`, `text/texto`, `domain/dominio`. A lista de domínio registra as restrições conhecidas; não é solução universal de desigualdades. A avaliação numérica exige bindings explícitos para todas as variáveis necessárias, inclusive as do domínio retido após transformações.

## Recursos e cache

`calc.configurar()` / `configure()` consulta; `calc.configurar({tokens:1024,cacheEntries:16})` altera limites na thread atual de forma transacional, limpando a cache. Chaves: `integerBits` 64..16384, `tokens` 1..4096, `depth` 1..128, `evaluations` 1..8192, `cacheEntries` 0..64. Esses limites não ampliam os tetos seguros. A fonte tem no máximo 65536 bytes.

A cache LRU guarda somente AST imutável pela fonte exata. Há tetos adicionais de 131072 bytes de fonte e 16384 nós por thread. Não guarda resultados nem bindings; avaliar a mesma fonte com valores distintos não reaproveita um resultado anterior. `calc.limparCache()` / `clearCache()` limpa entradas, hits e misses; `configurar()` também informa esses contadores. Cache zero desabilita retenção. Não há persistência entre processos nem memoização geral de simplificações. O host ainda não oferece cancelamento cooperativo de todas as operações Calc.
