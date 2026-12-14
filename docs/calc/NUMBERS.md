# Números, complexos e teoria dos números

`calc.decimal("0.1")`, `calc.fracao(1,3)` / `fraction` e `calc.inteiroGrande("9007199254740993")` produzem `CalcNumber` exato. Inteiros usam OpenSSL BIGNUM, com teto de 16384 bits. Frações são normalizadas, com denominador positivo e cancelamento cruzado antes de multiplicar. Denominador zero gera `JL-CALC-002`.

```jls
import #calc
va a=calc.decimal("0.1")
mostrar(calc.somar(a,calc.decimal("0.2")))
mostrar(calc.dividir(calc.fracao(2,3),calc.fracao(4,9)))
mostrar(calc.moduloInteiro(-5,3))
mostrar(calc.potenciaModular(2,100,1009))
mostrar(calc.inversoModular(3,11))
```

Resultados: 0.3, 1.5, 1, 164 e 4. Operações exatas não aceitam um `Number` fracionário como se fosse um decimal textual exato. Nas funções aritméticas da fachada, dois `Number` ou listas conservam o comportamento anterior do Core. Use pelo menos um `CalcNumber` para o despacho Calc. `sum(lista)` mantém agregação; `decimal(min,max)` mantém o sorteio legado.

`exact/exato`, `real`, `imaginary/imaginario` e `text/texto` descrevem o valor. `.real` é conversão aproximada explícita, verificada contra overflow/underflow; não certifica conversão sem perda. Transcendentes, raízes não certificadas e complexos usam binary64. Inteiros ou decimais maiores que a faixa segura devem entrar por texto. Não há precisão transcendental arbitrária nesta etapa.

`complexo/complex`, `polar`, `dePolar/fromPolar`, `expComplexa/complexExp`, `logComplexo/complexLog`, `conjugado/conjugate`, `modulo/magnitude` e `argumento/argument` operam complexos aproximados. Ângulos são radianos. Logaritmo e potência complexa usam ramo principal; log/argumento/polar em zero são recusados. Não se apaga parte imaginária pequena genericamente. Potências com base e expoente reais inteiros usam o caminho real apropriado.

`mdc/gcd` e `mmc/lcm` são exatos. `moduloInteiro/integerModulo` retorna resto euclidiano `[0,m)`, m>0. `potenciaModular/modPow` exige expoente>=0 e módulo/expoente<=4096 bits. `inversoModular/modInverse` exige m>1 e coprimalidade. `congruente/congruent(a,b,m)` verifica o resto da diferença. São ferramentas matemáticas, sem garantia criptográfica de tempo constante.

`fibonacci(n)` usa F(0)=0, F(1)=1, n inteiro até 20000 e teto de bits configurado. `primo/isPrime` e `fatores/primeFactors` preservam a divisão determinística limitada a 10^12; não são fatoração geral de inteiros enormes.
