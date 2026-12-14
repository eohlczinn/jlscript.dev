# Álgebra linear

`calc.algebraLinear` / `calc.linearAlgebra` é o namespace novo para operações certificadas e decomposições. Matrizes são listas retangulares; entradas exatas: inteiros Number seguros ou CalcNumber exato (`calc.fracao`, `calc.decimal`). Number fracionário é recusado nas operações exatas, sem conversão silenciosa.

```jls
import #calc
va A=[[4,2],[3,1]]
mostrar(calc.algebraLinear.determinante(A))
mostrar(calc.algebraLinear.multiplicar(A,calc.algebraLinear.inversa(A)))
mostrar(calc.algebraLinear.resolver([[1,1],[2,2]],[2,4]).nullspace)
```

- `resolver/solve(A,b)`: RREF racional com pivotamento, até32×32. Classifica `unique`, `infinite`, `inconsistent`. Campos solution,particular,nullspace,rank,exact,method. A base do núcleo usa vetores como listas. Caso inconsistente não inventa uma solução.
- `posto/rank(A)`: posto racional exato.
- `determinante/determinant`, `inversa/inverse`, `lu/LU`: mesma LU racional com pivotamento parcial, até32. Invariante `P*A=L*U`, permutação em base0. Determinante singular é zero; inversa singular é erro. Sistemas não são resolvidos por inversão explícita.
- `multiplicar/multiply`, `transposta/transpose`: exatos, até32×32.
- `qr/QR`: Householder fino, reais aproximados, m>=n, até128×64. Campos Q,R,fullColumnRank,exact=false. Reconstrução A≈Q*R e QᵀQ≈I. Posto numérico depende da tolerância relativa.
- `cholesky/Cholesky`: real aproximado, quadrada até64, exige simetria e positividade relativa; campos L,exact=false, A≈L*Lᵀ.
- `norma/norm`: Frobenius aproximada por hypot; retorna CalcNumber exact=false.

As funções matriciais legadas na raiz (`calc.somar`, `multiplicar`, `determinante`, `transposta`, identidade e demais existentes) preservam seu despacho NativeMath/Number. Não receberam a promessa de precisão racional do namespace novo. QR e Cholesky convertem explicitamente dados exatos para Real. SVD, autovalores/autovetores e número de condição não foram implementados nesta etapa.
