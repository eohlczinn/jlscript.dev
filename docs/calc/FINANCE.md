# Finanças e convenções

`calc.financeiro/finance`. As novas funções exatas exigem taxa/capital em decimal textual, inteiro Number seguro ou CalcNumber exato. Taxa é **por período fornecido**, com períodos uniformes; não se converte taxa mensal/anual implicitamente. Não representam aconselhamento financeiro.

```jls
import #calc
mostrar(calc.financeiro.valorFuturo({capital:"100",taxa:"0.1",periodos:2}))
mostrar(calc.financeiro.valorPresente({montante:"121",taxa:"0.1",periodos:2}))
mostrar(calc.financeiro.vpl([-100,110],"0.1"))
mostrar(calc.financeiro.price({capital:"1200",taxa:"0.01",periodos:12}))
```

- `valorFuturo/futureValue`: capital*(1+taxa)^n; capital>=0,taxa>−1,n inteiro0..1200. Racional exato, sem arredondar valor final implicitamente.
- `valorPresente/presentValue`: montante/(1+taxa)^n, mesmos limites; campos montante/amount no lugar de capital/principal.
- `jurosSimples/simpleInterest`: retorna **montante**, capital*(1+taxa*n), sem arredondamento oculto.
- `vpl/npv(fluxos,taxa)`: soma racional exata,1..1201 fluxos; primeiro em t=0. Fluxos podem ser negativos. Não inclui impostos, taxas de serviço ou datas irregulares.
- `tir/irr(fluxos,opcoes?)`: bisseção aproximada para fluxo convencional, primeira saída negativa, demais entradas>=0, ao menos uma positiva. Outras mudanças de sinal geram004; não escolhe arbitrariamente uma de múltiplas TIRs. Opções inicio/start>−1,fim/end<=1e6 (padrões−0.99 e10), tolerância(0,1], iterações1..10000. Campos rate/taxa,normalizedResidual,iterations,converged,exact=false,method,periodicity. Resíduo normalizado não é VPL monetário exato.
- `price/PRICE`, `sac/SAC`: n1..1200,taxa>=0,capital em centavos exatos. Juros e prestação/amortização são arredondados half-up a centavos por período; última amortização ajusta saldo a zero. Pagamentos no fim do período. Retornam rows(period,interest,amortization,payment,balance),totalInterest,totalPayments,balance,exact=true,rounding,timing,method. Exatidão descreve execução racional da convenção monetária, não ausência de arredondamento econômico.

O `jurosCompostos/compoundInterest` anterior é preservado: objeto com montante/amount,exact,periodicity,rounding e arredondamento final a2 casas. Seu caminho Number fracionário continua aproximado explícito. As novas funções evitam duplicar esse contrato antigo. Taxas equivalentes, calendário/dias úteis, fluxos com datas irregulares e TIR de fluxos não convencionais permanecem pendentes.
