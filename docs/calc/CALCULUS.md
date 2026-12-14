# Derivadas, integrais e limites

`derivar/differentiate(expressao,variavel,ordem?)` usa a AST: polinômios, soma/produto/quociente/cadeia, sin/cos/tan, asin/acos/atan, exp/ln/sqrt/abs e potência variável. Ordem0..16, padrão1; parcial: diferencia uma variável e preserva as demais. Há teto de8192 novos nós por ordem. Na fronteira ou singularidade de uma função, avaliar a derivada pode gerar diagnóstico mesmo se a expressão original estava definida.

```jls
import #calc
mostrar(calc.derivar("x^4","x",2))
mostrar(calc.derivar("sin(x^2)","x"))
mostrar(calc.derivar("x*y^2+3*x","x"))
mostrar(calc.integralNumerica("x^2","x",0,3))
mostrar(calc.limite("sin(x)/x","x",0))
```

Restrições do domínio original são retidas, mesmo ao derivar uma expressão a zero. Por exemplo, a derivada de ln(x) em relação a y ainda exige x>0. O rastreamento de domínio não é um solucionador completo de desigualdades; veja ALGEBRA.md.

`integrar/integrate` retorna primitiva com C=0: polinômios, potências de função afim (incluindo expoente−1), sin/cos/exp/ln afins, somas e fatores constantes na variável. Não inclui integrador universal, substituição geral nem integração por partes geral. Expressão fora do conjunto gera004.

`integralNumerica/integrateNumeric(e,v,a,b,tolerancia?)` usa Simpson adaptativo, retorno Number aproximado. Quinto argumento: tolerância absoluta numérica legada ou objeto `absoluteTolerance/toleranciaAbsoluta`, `relativeTolerance/toleranciaRelativa`, `maxEvaluations/maxAvaliacoes`, `maxDepth/profundidade`. Padrões:1e-8,0,65536,20. Absoluta em(0,1], relativa em[0,1]; avaliações16..65536, profundidade1..20. Limites invertidos trocam o sinal; iguais retornam0. Erro estimado inicial combina tolerâncias e é subdividido. Avaliações em singularidades e falha do orçamento são erros. A estimativa não certifica toda função imprópria, descontínua ou altamente oscilatória.

`limite/limit(e,v,ponto,opcoes?)` usa séries locais exatas até ordem16: polinômios/racionais e sin/cos/exp com argumento tendendo a0, ln com argumento tendendo a1. Há limites racionais em `"infinito"`/`"infinity"` e `"-infinity"`; opção `lado/side`: `esquerda/left`, `direita/right`, `ambos/both`. Limites finitos são CalcNumber; divergência certificada retorna objeto representado como ±infinity. `1/x` em0 tem limites laterais opostos; bilateral é erro. `sin(1/x)` não é certificado pelo algoritmo e gera004. Não há conclusão por amostragem próxima.
