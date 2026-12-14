# Probabilidade

`probabilidade/probability` contém fatorial, combinações e permutações exatos (inteiros0..1000; k<=n). Distribuições retornam Number aproximado, não probabilidades exatas simbólicas.

```jls
import #calc
mostrar(calc.probabilidade.normalQuantil(0.975))
mostrar(calc.probabilidade.binomialAcumulada(5,2,0.5))
mostrar(calc.probabilidade.poissonAcumulada(0,2))
mostrar(calc.probabilidade.amostrarNormal(0,1,5,42))
```

- Normal: `normalDensidade/normalPDF(x,media,desvio)` e `normalAcumulada/normalCDF`, desvio>0. CDF usa erfc. `normalQuantil/normalQuantile(p)` é da normal PADRÃO, p estritamente(0,1), invertendo a cauda erfc por bisseção limitada; extremos0 e1 são recusados.
- Binomial: `binomial/binomialPMF(n,k,p)` e `binomialAcumulada/binomialCDF`; 0<=k<=n<=20000, p em[0,1]. PMF por log-gama e CDF log-sum-exp sobre a mesma PMF.
- Poisson: `poisson/poissonPMF(k,lambda)` e `poissonAcumulada/poissonCDF`; k inteiro0..20000, lambda>=0. Lambda0 tratado explicitamente.
- Exponencial: `exponencialDensidade/exponentialPDF(x,taxa)` e `exponencialAcumulada/exponentialCDF`, taxa>0; suporte x>=0. CDF usa expm1 para caudas pequenas.
- Uniforme: `uniformeDensidade/uniformPDF(x,inicio,fim)` e `uniformeAcumulada/uniformCDF`, inicio<fim. Fora do suporte, densidade0 e CDF saturada0/1.
- `amostrarNormal/normalSamples(media,desvio,quantidade,seed?)`: desvio>0, quantidade0..100000. mt19937_64 e normal_distribution da biblioteca padrão. Seed exata0..2^64−1, opcional; sem seed usa random_device. Reprodutibilidade é garantida na mesma implementação padrão, não entre todas as plataformas/libstdc++/MSVC. Não é gerador criptográfico.

Não há quantis de todas as distribuições, testes estatísticos gerais ou promessa de precisão relativa em probabilidades abaixo do alcance de binary64.
