# Otimização em intervalos

`calc.otimizar/optimize.minimo/minimum` e `maximo/maximum` usam seção áurea limitada ao intervalo, com verificação de extremos. A hipótese de unimodalidade deve ser escolhida pelo usuário; não é provada pelo algoritmo.

```jls
import #calc
va r=calc.otimizar.minimo("(x-3)^2+2","x",{inicio:-10,fim:10})
mostrar(r)
mostrar(r.global)
```

Resultado aproximado próximo de x=3, valor=2; global=false. Campos: point/ponto/x,value/valor,iterations,converged,exact=false,method,tolerance,global=false,warnings.

Opções: `inicio/start`, `fim/end` finitos e início<fim; `tolerance/tolerancia/xTolerance` em(0,1], padrão1e-10; `iterations/iteracoes`1..10000, padrão512. O parâmetro compartilhado fTolerance serve à busca de raízes, não ao critério de intervalo da seção áurea. Erros de domínio durante avaliação interrompem a operação. Esgotar iterações gera006, sem retornar falso sucesso.

`calc.raizNumerica/findRoot` é bisseção balizada, documentada em EQUATIONS.md. Não há gradiente numérico, Newton, otimização multivariada ou restrições gerais nesta etapa. Derivadas parciais simbólicas já podem ser obtidas com `calc.derivar`.
