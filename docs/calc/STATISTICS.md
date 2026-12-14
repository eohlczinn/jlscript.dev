# Estatística

Namespaces `estatistica/statistics`. Média, mediana e moda reutilizam o Core. Variâncias, covariância, correlação e regressão linear usam momentos incrementais com intermediários long double, sem alterar o contrato Number aproximado.

`variancia/variance` e `desvioPadrao/standardDeviation` são populacionais (N). `varianciaAmostral/sampleVariance` usa N−1 e exige dois valores. Covariância é populacional. Correlação rejeita variância zero. Regressão linear retorna slope/inclinacao,intercept,rSquared e rejeita X constante. Dados reais precisam ser finitos; listas novas limitadas a10^6 valores. Métodos herdados do Core conservam suas restrições próprias.

```jls
import #calc
mostrar(calc.estatistica.percentil([10,20,30,40],25))
mostrar(calc.estatistica.quartis([10,20,30,40]))
mostrar(calc.estatistica.regressaoPolinomial([-2,-1,0,1,2],[9,2,1,6,17],2))
mostrar(calc.estatistica.intervaloMediaNormal([10,10,10,10],2))
```

Percentil: percentual0..100, interpolação linear Hyndman–Fan tipo7 (`h=(N−1)*p`). Dados são copiados e ordenados. Quartis retornam q1,median,q3,iqr,method,exact=false. A definição está alinhada à [documentação oficial do R](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/quantile.html); outras convenções produzem resultados diferentes.

Regressão polinomial: grau0..12, até128 pares e amostras>grau. Usa a mesma QR Householder da álgebra linear. X é centrado/escalado. **coefficients são ascendentes na base `((x-center)/scale)^k`**, não em x bruto; center e scale fazem parte do resultado. Rejeita dependência/rank deficiente detectado. Não há garantia geral contra todo mau condicionamento. Campos rSquared,residualSumSquares,method,exact=false.

`intervaloMediaNormal/normalMeanInterval(dados,desvioPopulacional,confianca?)` pressupõe desvio populacional CONHECIDO, observações normais independentes; confiança padrão0.95, estritamente(0,1). Retorna lower,upper,confidence,assumptions,method,exact=false. Não é intervalo t com desvio estimado. Fora dessas hipóteses, só se pode interpretar como aproximação assintótica. Testes t/z/qui-quadrado e correções por múltiplas comparações ainda não fazem parte desta API.
