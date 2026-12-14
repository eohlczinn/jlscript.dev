# Álgebra simbólica

`simplificar/simplify` e `expandir/expand` normalizam polinômios multivariados sobre racionais exatos. `coletar/collect(expressao,variavel)` agrupa potências de uma variável; coeficientes podem conter outras variáveis. Limites: grau total 64, 1024 termos e orçamento de 131072 produtos. Não se cancela denominador variável nem se transforma `sqrt(x^2)` incorretamente em x.

```jls
import #calc
mostrar(calc.simplificar("2*x+3*x-x"))
mostrar(calc.fatorar("x^2+5*x+6"))
mostrar(calc.equivalente("(x+y)^2","x^2+2*x*y+y^2"))
mostrar(calc.coletar("x*y+x*z+2*x^2","x"))
```

`fatorar/factor` certifica fatores racionais univariados por teorema da raiz racional e deflação, finalizando quadráticas exatas quando possível. Busca limitada a coeficientes primitivos de magnitude até 10^6 e 131072 candidatos. Cúbica sem raiz racional, após busca completa, é irredutível sobre Q. Isso não implementa fatoração geral multivariada nem de todo polinômio de grau superior. Casos não certificados geram `JL-CALC-004`, em vez de exibir uma falsa fatoração.

`equivalente/equivalent(a,b)` certifica polinômios por forma canônica; fora desse conjunto somente AST idêntica é certificada. Domínios registrados distintos são recusados. `iguais/structuralEqual` verifica apenas estrutura. A equivalência não usa amostragem como prova. A apresentação fatorada/coletada é preservada sem alterar o significado da AST.

Transformações mantêm restrições originais de divisão, ln, sqrt e asin/acos. A análise de domínios é parcial: não abrange todos os ramos de potências, polos trigonométricos ou desigualdades compostas.
