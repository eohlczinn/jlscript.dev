# Equações

`calc.equacao/equation(expressao,opcoes?)` exige uma igualdade e uma variável livre. Grau zero distingue `no_solution` e `infinite_solutions`; graus 1 e 2 usam racionais exatos quando as raízes podem ser certificadas por raiz quadrada inteira. Grau superior tenta raízes racionais e deflação; quadráticas restantes reutilizam o mesmo resolvedor.

```jls
import #calc
va r=calc.equacao("x^3-6*x^2+11*x-6=0")
mostrar(r.solutions)
mostrar(r.multiplicities)
mostrar(r.exact)
```

Resultado: [1,2,3], multiplicidades [1,1,1], exact=true. `(x-1)^4=0` retorna uma raiz com multiplicidade 4. `x^2+4=0` retorna complexos aproximados; sua multiplicidade não é certificada pelo ramo numérico.

Para restante polinomial até grau 32 usa Durand–Kerner escalado. Coeficientes precisam caber no domínio Real; perda de coeficiente por underflow é recusada. Testa passo e resíduo no polinômio escalado. O método não tem garantia universal de convergência, sobretudo com raízes próximas ou repetidas. Não certifica multiplicidades ou exatidão por observar resíduo pequeno. Quadráticas aproximadas usam escala e fórmula estável com q, recusando perda detectada de discriminante/coeficientes.

Opções `tolerance/tolerancia` em [1e-14,1e-2], padrão1e-10; `iterations/iteracoes` de1 a20000, padrão2048. Retorno: `variable`, `variables`, `solutions`, `multiplicities`, `multiplicitiesKnown`, `domain`, `status`, `type`, `method`, `exact`, `tolerance`, `iterations`, `converged`, `warnings`. Aliases antigos PT/EN continuam presentes. Multiplicidade aproximada é null; `complete` da biblioteca não é confundido com convergência deste cálculo.

Transcendentais: use `raizNumerica/findRoot(expressao,variavel,{inicio,fim,...})`, bisseção com intervalo balizado, tolerâncias positivas `tolerance` e `fTolerance` até1 e até10000 iterações. Exige largura e resíduo compatíveis; zero computado é aceito como aproximação. Continuidade é hipótese explícita, não certificada. Um salto de sinal não prova raiz: não convergência gera `JL-CALC-006`. Não há Newton, secante ou Brent nesta versão.
