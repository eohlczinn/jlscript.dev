# JLScript Calc Engine V2

O Calc Engine `2.0.0-dev` amplia o motor existente. O runtime JLScript continua na versão 3.2.0. O campo `calc.info().complete` permanece `false`: há subconjuntos matemáticos explícitos, e recursos avançados pendentes estão no diagnóstico da raiz.

```jls
import #calc
mostrar(calc.somar(calc.decimal("0.1"), calc.decimal("0.2")))
mostrar(calc.fatorar("x^2+5*x+6"))
mostrar(calc.equacao("x^3-6*x^2+11*x-6=0").solutions)
mostrar(calc.algebraLinear.resolver([[2,1],[1,-1]],[7,-1]).solution)
```

As funções avançadas têm aliases PT/EN no mesmo `FunctionSpec`. Argumentos nomeados usam os nomes canônicos publicados, inclusive no alias inglês. `calc.evaluate(expressao="x+1",variaveis={x:2})` é válido. A enumeração completa de assinaturas, argumentos, exemplos e restrições está em [API.md](API.md), gerada do catálogo real.

- [Números e precisão](NUMBERS.md)
- [Gramática e cache](EXPRESSIONS.md)
- [Álgebra](ALGEBRA.md) e [equações](EQUATIONS.md)
- [Cálculo](CALCULUS.md) e [álgebra linear](LINEAR_ALGEBRA.md)
- [Estatística](STATISTICS.md) e [probabilidade](PROBABILITY.md)
- [Otimização](OPTIMIZATION.md), [finanças](FINANCE.md) e [unidades](UNITS.md)
- [Diagnósticos](DIAGNOSTICS.md)

`examples/calc/v2/` contém programas executáveis. O operador Flow existente é reutilizado: `[10,20,30] >> calc.estatistica.media` e, na linha seguinte, `>> multiplicar(2)` produz 40. A primeira etapa pode ficar junto da entrada; as etapas seguintes usam uma linha própria. `mostrar()`, `<<`, o parser geral e os contratos legados de matemática do Core permanecem preservados.

O motor usa OpenSSL, já dependência do projeto, para inteiros exatos. Não usa `eval`, Python, JavaScript ou CAS externo para resolver expressões. A representação visual e a extensão consultam metadados derivados do registro C++.
