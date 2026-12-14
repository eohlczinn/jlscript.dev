# Calc Engine V2 — referência pública

Gerado pelo registro executável `src/std/calc/calc_functions.def` e metadados do editor. Regenerar: `node vscode-extension/scripts/generate-calc-docs.js`. Estado: 2.0.0-dev, complete=false.

As APIs matemáticas herdadas do Core mantêm seus contratos anteriores. Esta referência enumera as operações registradas pelo Calc Engine. Para contexto, precisão e convenções consulte README.md e os guias por área. Argumentos nomeados usam os nomes canônicos apresentados, também nos aliases EN.

## calc.configurar

`calc.configurar(opcoes?) → object`

Alias: `configure`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Consulta ou reduz limites por thread: integerBits 64..16384,tokens 1..4096,depth 1..128,evaluations 1..8192,cacheEntries 0..64. Configuracao transacional limpa cache; nao aumenta tetos seguros.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `opcoes` (opcional): Objeto com os campos, unidades e limites descritos no contrato.

```jls
import #calc
mostrar(calc.configurar({cacheEntries: 16}))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.limparCache

`calc.limparCache() → object`

Alias: `clearCache`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Limpa cache LRU de AST imutavel da thread atual e contadores hits/misses. Cache limita 131072 bytes de fonte e 16384 nos; nao guarda resultados nem bindings.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.


```jls
import #calc
mostrar(calc.limparCache())
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.moduloInteiro

`calc.moduloInteiro(inteiro, modulo) → CalcNumber`

Alias: `integerModulo`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Resto euclidiano exato em [0,modulo), modulo inteiro positivo; entradas exatas ate limite de bits configurado.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `inteiro`: Parâmetro inteiro; tipo, domínio e limites no contrato da operação.
- `modulo`: Parâmetro modulo; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.moduloInteiro(-5, 3))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.potenciaModular

`calc.potenciaModular(base, expoente, modulo) → CalcNumber`

Alias: `modPow`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Potencia modular exata via OpenSSL BN_mod_exp, expoente nao negativo e modulo positivo. Expoente/modulo ate 4096 bits; nao e API criptografica de tempo constante.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `base`: Parâmetro base; tipo, domínio e limites no contrato da operação.
- `expoente`: Parâmetro expoente; tipo, domínio e limites no contrato da operação.
- `modulo`: Parâmetro modulo; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.potenciaModular(2, 100, 1009))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.inversoModular

`calc.inversoModular(inteiro, modulo) → CalcNumber`

Alias: `modInverse`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Inverso modular exato via OpenSSL, modulo >1 e MDC=1; diagnostico quando inexistente. Nao e primitiva criptografica.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `inteiro`: Parâmetro inteiro; tipo, domínio e limites no contrato da operação.
- `modulo`: Parâmetro modulo; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.inversoModular(3, 11))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.congruente

`calc.congruente(a, b, modulo) → boolean`

Alias: `congruent`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Certifica a congruencia de dois inteiros exatos para modulo positivo por resto euclidiano.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `a`: Parâmetro a; tipo, domínio e limites no contrato da operação.
- `b`: Parâmetro b; tipo, domínio e limites no contrato da operação.
- `modulo`: Parâmetro modulo; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.congruente(-1, 10, 11))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.fibonacci

`calc.fibonacci(indice) → CalcNumber`

Alias: `fibonacci`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Fibonacci exato iterativo: F(0)=0,F(1)=1; indice inteiro 0..20000. Limite de bits continua aplicado.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `indice`: Parâmetro indice; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.fibonacci(100))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.polar

`calc.polar(complexo) → object`

Alias: `polar`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Forma polar aproximada: magnitude,angle em radianos,exact=false. Argumento em zero e recusado; usa ramo principal.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `complexo`: Parâmetro complexo; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.polar(calc.complexo(3, 4)))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.dePolar

`calc.dePolar(raio, angulo) → CalcNumber`

Alias: `fromPolar`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Complexo aproximado de raio nao negativo e angulo real em radianos.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `raio`: Parâmetro raio; tipo, domínio e limites no contrato da operação.
- `angulo`: Parâmetro angulo; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.dePolar(2, 0))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.expComplexa

`calc.expComplexa(complexo) → CalcNumber`

Alias: `complexExp`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Exponencial complexa aproximada em binary64; resultado deve ser finito.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `complexo`: Parâmetro complexo; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.expComplexa(calc.complexo(0, 1)))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.logComplexo

`calc.logComplexo(complexo) → CalcNumber`

Alias: `complexLog`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Logaritmo complexo aproximado principal; zero e recusado e corte de ramo no eixo real negativo segue std::complex.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `complexo`: Parâmetro complexo; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.logComplexo(calc.complexo(3, 4)))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.constante

`calc.constante(nome) → object`

Alias: `constantInfo`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Valor,unidade,precisao e fonte de PI,E,PHI aproximados e c,h,e exatos por definicao SI 2019. E maiusculo distingue numero de Euler da carga elementar e.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `nome`: Parâmetro nome; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.constante("h"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.fatorar

`calc.fatorar(expressao) → CalcExpression`

Alias: `factor`. Categoria: Álgebra simbólica. Calc Engine 2.0.0-dev.

Fatoracao univariada sobre racionais; certifica fatores, com busca limitada a coeficientes primitivos de 10^6. Fora do conjunto gera diagnostico.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.

```jls
import #calc
mostrar(calc.fatorar("x^2+5*x+6"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.coletar

`calc.coletar(expressao, variavel) → CalcExpression`

Alias: `collect`. Categoria: Álgebra simbólica. Calc Engine 2.0.0-dev.

Coleta termos polinomiais pela variavel informada; coeficientes podem conter outras variaveis. Grau total 64 e ate 1024 termos.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.
- `variavel`: Nome da variável matemática; use bindings explícitos para outras variáveis.

```jls
import #calc
mostrar(calc.coletar("x*y+x*z+2*x^2", "x"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.variaveis

`calc.variaveis(expressao) → list`

Alias: `variables`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Lista ordenada das variaveis livres da AST; constantes PI/E nao sao variaveis.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.

```jls
import #calc
mostrar(calc.variaveis("x*y+z"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.equivalente

`calc.equivalente(expressao, outra) → boolean`

Alias: `equivalent`. Categoria: Álgebra simbólica. Calc Engine 2.0.0-dev.

Certifica equivalencia de polinomios exatos por forma canonica. Fora do conjunto, apenas AST identica e certificada; nao usa amostragem.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.
- `outra`: Parâmetro outra; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.equivalente("(x+y)^2", "x^2+2*x*y+y^2"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.fracao

`calc.fracao(numerador, denominador) → CalcNumber`

Alias: `fraction`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Alias racional exato, normalizado, com denominador nao nulo; entrada grande deve ser textual.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `numerador`: Parâmetro numerador; tipo, domínio e limites no contrato da operação.
- `denominador`: Parâmetro denominador; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.fracao(1, 3))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.avaliar

`calc.avaliar(expressao, variaveis?) → CalcNumber`

Alias: `evaluate`. Categoria: Álgebra simbólica. Calc Engine 2.0.0-dev.

Avalia somente a gramatica matematica limitada; variaveis explicitas. Literais e racionais exatos; funcoes transcendentes aproximadas.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.
- `variaveis` (opcional): Parâmetro variaveis; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.avaliar("0.1+0.2"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.expressao

`calc.expressao(texto) → CalcExpression`

Alias: `expression`. Categoria: Álgebra simbólica. Calc Engine 2.0.0-dev.

Analisa expressao matematica; limite 4096 tokens e profundidade 128.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `texto`: Parâmetro texto; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.expressao("sin(x^2)"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.substituir

`calc.substituir(expressao, variaveis) → CalcNumber|CalcExpression`

Alias: `substitute`. Categoria: Álgebra simbólica. Calc Engine 2.0.0-dev.

Substitui variaveis exatas; resultado fechado e avaliado, parcial preserva AST.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.
- `variaveis`: Parâmetro variaveis; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.substituir("x+y", {x: 2}))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.iguais

`calc.iguais(expressao, outra) → boolean`

Alias: `structuralEqual`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Compara AST estruturalmente, sem afirmar equivalencia algebrica.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.
- `outra`: Parâmetro outra; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.iguais("x+1", "x+1"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.simplificar

`calc.simplificar(expressao) → CalcExpression`

Alias: `simplify`. Categoria: Álgebra simbólica. Calc Engine 2.0.0-dev.

Normaliza polinomios multivariados exatos: grau total 64, ate 1024 termos; nao cancela denominadores variaveis nem elimina restricoes de dominio.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.

```jls
import #calc
mostrar(calc.simplificar("2*x+3*x-x"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.expandir

`calc.expandir(expressao) → CalcExpression`

Alias: `expand`. Categoria: Álgebra simbólica. Calc Engine 2.0.0-dev.

Expansao distributiva polinomial exata com limites de grau, termos e produtos; preserva coeficientes racionais e dominio.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.

```jls
import #calc
mostrar(calc.simplificar("2*x+3*x-x"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.equacao

`calc.equacao(expressao, opcoes?) → object`

Alias: `equation`. Categoria: Álgebra simbólica. Calc Engine 2.0.0-dev.

Raizes racionais certificadas por deflacao e quadratica exata; graus maiores usam Durand-Kerner escalado ate grau 32. Opcoes tolerance e iterations; multiplicidades aproximadas nao sao certificadas.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.
- `opcoes` (opcional): Objeto com os campos, unidades e limites descritos no contrato.

```jls
import #calc
mostrar(calc.equacao("x^3-6*x^2+11*x-6=0"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.inteiroGrande

`calc.inteiroGrande(valor) → CalcNumber`

Alias: `bigInteger`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Inteiro exato ate 16384 bits; use string para valores maiores que Number seguro.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `valor`: Parâmetro valor; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.inteiroGrande("12345678901234567890"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.decimal

`calc.decimal(valor, limite?) → CalcNumber|number`

Alias: `decimal`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Um argumento textual cria decimal exato. Dois argumentos preservam sorteio decimal legado.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `valor`: Parâmetro valor; tipo, domínio e limites no contrato da operação.
- `limite` (opcional): Parâmetro limite; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.decimal("0.1"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.racional

`calc.racional(numerador, denominador) → CalcNumber`

Alias: `rational`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Fracao exata normalizada; denominador diferente de zero.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `numerador`: Parâmetro numerador; tipo, domínio e limites no contrato da operação.
- `denominador`: Parâmetro denominador; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.fracao(1, 3))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.complexo

`calc.complexo(real, imaginario) → CalcNumber`

Alias: `complex`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Complexo aproximado com componentes finitos.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `real`: Parâmetro real; tipo, domínio e limites no contrato da operação.
- `imaginario`: Parâmetro imaginario; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.complexo(3, 4))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.somar

`calc.somar(a, b) → CalcNumber|list|number`

Alias: `add`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Opera tipos Calc exatos/complexos; Number e listas mantem matematica do Core. sum(lista) preserva a soma agregada anterior.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `a`: Parâmetro a; tipo, domínio e limites no contrato da operação.
- `b`: Parâmetro b; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.somar(calc.decimal("0.1"), calc.decimal("0.2")))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.subtrair

`calc.subtrair(a, b) → CalcNumber|list|number`

Alias: `subtract`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Subtracao exata quando ambos operandos forem exatos.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `a`: Parâmetro a; tipo, domínio e limites no contrato da operação.
- `b`: Parâmetro b; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.subtrair(calc.fracao(2, 3), calc.fracao(1, 3)))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.multiplicar

`calc.multiplicar(a, b) → CalcNumber|list|number`

Alias: `multiply`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Multiplicacao de tipos Calc ou despacho existente do Core.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `a`: Parâmetro a; tipo, domínio e limites no contrato da operação.
- `b`: Parâmetro b; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.multiplicar(calc.fracao(2, 3), calc.fracao(3, 2)))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.dividir

`calc.dividir(a, b) → CalcNumber|number`

Alias: `divide`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Divisao racional exata para tipos Calc exatos; rejeita divisor zero.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `a`: Parâmetro a; tipo, domínio e limites no contrato da operação.
- `b`: Parâmetro b; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.dividir(calc.decimal("1"), calc.decimal("3")))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.potencia

`calc.potencia(a, b) → CalcNumber|number`

Alias: `pow`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Potencia racional inteira limitada a 4096; complexo utiliza ramo principal aproximado.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `a`: Parâmetro a; tipo, domínio e limites no contrato da operação.
- `b`: Parâmetro b; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.potencia(calc.fracao(2, 3), 3))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.modulo

`calc.modulo(valor) → number`

Alias: `magnitude`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Modulo aproximado de um numero real ou complexo.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `valor`: Parâmetro valor; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.modulo(calc.complexo(3, 4)))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.conjugado

`calc.conjugado(valor) → CalcNumber`

Alias: `conjugate`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Conjugado complexo aproximado.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `valor`: Parâmetro valor; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.conjugado(calc.complexo(3, 4)))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.argumento

`calc.argumento(valor) → number`

Alias: `argument`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Argumento principal em radianos, indefinido em zero.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `valor`: Parâmetro valor; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.argumento(calc.complexo(1, 1)))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.mdc

`calc.mdc(a, b) → CalcNumber`

Alias: `gcd`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

MDC inteiro exato nao negativo, inclusive MDC(0,0)=0.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `a`: Parâmetro a; tipo, domínio e limites no contrato da operação.
- `b`: Parâmetro b; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.mdc(24, 36))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.mmc

`calc.mmc(a, b) → CalcNumber`

Alias: `lcm`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

MMC inteiro exato nao negativo; zero se algum operando e zero.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `a`: Parâmetro a; tipo, domínio e limites no contrato da operação.
- `b`: Parâmetro b; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.mmc(12, 18))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.primo

`calc.primo(inteiro) → boolean`

Alias: `isPrime`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Primalidade deterministica por divisao ate 10^12, com limite de iteracoes.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `inteiro`: Parâmetro inteiro; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.primo(97))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.fatores

`calc.fatores(inteiro) → list`

Alias: `primeFactors`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Fatores primos com repeticao para inteiros positivos de 1 ate 10^12.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `inteiro`: Parâmetro inteiro; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.fatores(360))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.derivar

`calc.derivar(expressao, variavel, ordem?) → CalcExpression`

Alias: `differentiate`. Categoria: Cálculo diferencial e integral. Calc Engine 2.0.0-dev.

Derivada por AST, ordem 0 a 16 (padrao 1), parcial e cadeia; tan/sqrt/asin/acos/atan/abs e potencia variavel. Preserva restricoes do dominio original; ate 8192 nos novos por ordem.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.
- `variavel`: Nome da variável matemática; use bindings explícitos para outras variáveis.
- `ordem` (opcional): Parâmetro ordem; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.derivar("x^4", "x", 2))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.integrar

`calc.integrar(expressao, variavel) → CalcExpression`

Alias: `integrate`. Categoria: Cálculo diferencial e integral. Calc Engine 2.0.0-dev.

Primitiva com constante zero: polinomios, potencias afins, exp/sin/cos/ln afins e linearidade. Restricoes de dominio preservadas; nao e integrador universal.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.
- `variavel`: Nome da variável matemática; use bindings explícitos para outras variáveis.

```jls
import #calc
mostrar(calc.integrar("sin(2*x+1)", "x"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.integralNumerica

`calc.integralNumerica(expressao, variavel, inicio, fim, tolerancia?) → number`

Alias: `integrateNumeric`. Categoria: Cálculo diferencial e integral. Calc Engine 2.0.0-dev.

Simpson adaptativo aproximado; quinto argumento numerico legado ou opcoes absoluteTolerance/relativeTolerance,maxEvaluations,maxDepth. Ate 65536 avaliacoes e profundidade 20; erro se nao convergir. Nao certifica integrais improprias/oscilatorias arbitrarias.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.
- `variavel`: Nome da variável matemática; use bindings explícitos para outras variáveis.
- `inicio`: Parâmetro inicio; tipo, domínio e limites no contrato da operação.
- `fim`: Parâmetro fim; tipo, domínio e limites no contrato da operação.
- `tolerancia` (opcional): Parâmetro tolerancia; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.integralNumerica("x^2", "x", 0, 3))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.limite

`calc.limite(expressao, variavel, ponto, opcoes?) → CalcNumber|object`

Alias: `limit`. Categoria: Cálculo diferencial e integral. Calc Engine 2.0.0-dev.

Limites certificados por series exatas ate ordem 16 (sin/cos/exp em 0 e ln em 1), racionais laterais e no infinito. Opcao side/lado. Divergencia retorna objeto; sem amostragem como prova.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.
- `variavel`: Nome da variável matemática; use bindings explícitos para outras variáveis.
- `ponto`: Parâmetro ponto; tipo, domínio e limites no contrato da operação.
- `opcoes` (opcional): Objeto com os campos, unidades e limites descritos no contrato.

```jls
import #calc
mostrar(calc.limite("sin(x)/x", "x", 0))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.estatistica.media

`calc.estatistica.media(dados) → number`

Alias: `mean`. Categoria: Estatística. Calc Engine 2.0.0-dev.

Media de lista real nao vazia; usa contrato existente do Core.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `dados`: Lista não vazia; valores devem caber no domínio real da operação.

```jls
import #calc
mostrar(calc.estatistica.media([10, 20, 30]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.estatistica.mediana

`calc.estatistica.mediana(dados) → number`

Alias: `median`. Categoria: Estatística. Calc Engine 2.0.0-dev.

Mediana conforme Core, validando lista numerica.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `dados`: Lista não vazia; valores devem caber no domínio real da operação.

```jls
import #calc
mostrar(calc.estatistica.mediana([10, 20, 30]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.estatistica.moda

`calc.estatistica.moda(dados) → number|list`

Alias: `mode`. Categoria: Estatística. Calc Engine 2.0.0-dev.

Moda conforme politica deterministica existente do Core.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `dados`: Lista não vazia; valores devem caber no domínio real da operação.

```jls
import #calc
mostrar(calc.estatistica.moda([1, 1, 2]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.estatistica.variancia

`calc.estatistica.variancia(dados) → number`

Alias: `variance`. Categoria: Estatística. Calc Engine 2.0.0-dev.

Variancia populacional, divisor N.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `dados`: Lista não vazia; valores devem caber no domínio real da operação.

```jls
import #calc
mostrar(calc.estatistica.variancia([1, 2, 3]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.estatistica.varianciaAmostral

`calc.estatistica.varianciaAmostral(dados) → number`

Alias: `sampleVariance`. Categoria: Estatística. Calc Engine 2.0.0-dev.

Variancia amostral, divisor N-1; exige pelo menos dois dados.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `dados`: Lista não vazia; valores devem caber no domínio real da operação.

```jls
import #calc
mostrar(calc.estatistica.varianciaAmostral([1, 2, 3]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.estatistica.desvioPadrao

`calc.estatistica.desvioPadrao(dados) → number`

Alias: `standardDeviation`. Categoria: Estatística. Calc Engine 2.0.0-dev.

Desvio padrao populacional.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `dados`: Lista não vazia; valores devem caber no domínio real da operação.

```jls
import #calc
mostrar(calc.estatistica.desvioPadrao([1, 2, 3]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.estatistica.covariancia

`calc.estatistica.covariancia(x, y) → number`

Alias: `covariance`. Categoria: Estatística. Calc Engine 2.0.0-dev.

Covariancia populacional; listas de mesmo tamanho nao vazias.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `x`: Parâmetro x; tipo, domínio e limites no contrato da operação.
- `y`: Parâmetro y; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.estatistica.covariancia([1, 2, 3], [2, 4, 6]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.estatistica.correlacao

`calc.estatistica.correlacao(x, y) → number`

Alias: `correlation`. Categoria: Estatística. Calc Engine 2.0.0-dev.

Pearson aproximado; rejeita variancia zero.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `x`: Parâmetro x; tipo, domínio e limites no contrato da operação.
- `y`: Parâmetro y; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.estatistica.correlacao([1, 2, 3], [2, 4, 6]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.estatistica.regressaoLinear

`calc.estatistica.regressaoLinear(x, y) → object`

Alias: `linearRegression`. Categoria: Estatística. Calc Engine 2.0.0-dev.

Minimos quadrados y=slope*x+intercept, com rSquared; rejeita X constante.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `x`: Parâmetro x; tipo, domínio e limites no contrato da operação.
- `y`: Parâmetro y; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.estatistica.regressaoLinear([1, 2, 3], [2, 4, 6]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.fatorial

`calc.probabilidade.fatorial(n) → CalcNumber`

Alias: `factorial`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

Fatorial exato de inteiro entre 0 e 1000.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `n`: Parâmetro n; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.probabilidade.fatorial(10))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.combinacoes

`calc.probabilidade.combinacoes(n, k) → CalcNumber`

Alias: `combinations`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

Combinacoes exatas sem repeticao, 0<=k<=n<=1000.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `n`: Parâmetro n; tipo, domínio e limites no contrato da operação.
- `k`: Parâmetro k; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.probabilidade.combinacoes(10, 3))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.permutacoes

`calc.probabilidade.permutacoes(n, k) → CalcNumber`

Alias: `permutations`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

Arranjos exatos sem repeticao, 0<=k<=n<=1000.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `n`: Parâmetro n; tipo, domínio e limites no contrato da operação.
- `k`: Parâmetro k; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.probabilidade.permutacoes(10, 3))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.normalDensidade

`calc.probabilidade.normalDensidade(x, media, desvio) → number`

Alias: `normalPDF`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

Densidade normal aproximada; desvio estritamente positivo.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `x`: Parâmetro x; tipo, domínio e limites no contrato da operação.
- `media`: Parâmetro media; tipo, domínio e limites no contrato da operação.
- `desvio`: Parâmetro desvio; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.probabilidade.normalDensidade(0, 0, 1))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.normalAcumulada

`calc.probabilidade.normalAcumulada(x, media, desvio) → number`

Alias: `normalCDF`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

CDF normal aproximada usando erfc.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `x`: Parâmetro x; tipo, domínio e limites no contrato da operação.
- `media`: Parâmetro media; tipo, domínio e limites no contrato da operação.
- `desvio`: Parâmetro desvio; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.probabilidade.normalAcumulada(0, 0, 1))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.binomial

`calc.probabilidade.binomial(n, k, p) → number`

Alias: `binomialPMF`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

Massa binomial via lgamma; n ate 20000 e probabilidade de 0 a 1.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `n`: Parâmetro n; tipo, domínio e limites no contrato da operação.
- `k`: Parâmetro k; tipo, domínio e limites no contrato da operação.
- `p`: Parâmetro p; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.probabilidade.binomial(5, 2, 0.5))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.poisson

`calc.probabilidade.poisson(k, lambda) → number`

Alias: `poissonPMF`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

Massa Poisson aproximada via lgamma; lambda nao negativo e k ate 20000.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `k`: Parâmetro k; tipo, domínio e limites no contrato da operação.
- `lambda`: Parâmetro lambda; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.probabilidade.poisson(2, 3))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.unidades.converter

`calc.unidades.converter(valor, origem, destino) → CalcNumber`

Alias: `convert`. Categoria: Unidades. Calc Engine 2.0.0-dev.

Conversao em 13 dimensoes registradas, temperatura afim e zero absoluto. Fatores racionais exatos; radianos versus deg/turn aproximados explicitamente (exact=false). Sem parser de unidades compostas arbitrarias.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `valor`: Parâmetro valor; tipo, domínio e limites no contrato da operação.
- `origem`: Parâmetro origem; tipo, domínio e limites no contrato da operação.
- `destino`: Parâmetro destino; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.unidades.converter(180, "deg", "rad"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.financeiro.jurosCompostos

`calc.financeiro.jurosCompostos(opcoes) → object`

Alias: `compoundInterest`. Categoria: Matemática financeira. Calc Engine 2.0.0-dev.

Capital e taxa decimais exatos como texto/CalcNumber. Number fracionario e aproximado explicito. Periodos inteiros, arredondamento monetario half-up.

Precisão: Depende da operação e dos tipos: consulte exact/exato e o contrato. AST simbólica não certifica números transcendentes exatos.

- `opcoes`: Objeto com os campos, unidades e limites descritos no contrato.

```jls
import #calc
mostrar(calc.financeiro.jurosCompostos({capital: "100", taxa: "0.1", periodos: 2}))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.algebraLinear.resolver

`calc.algebraLinear.resolver(matriz, vetor) → object`

Alias: `solve`. Categoria: Álgebra linear. Calc Engine 2.0.0-dev.

Sistema linear exato por RREF com pivotamento. Classifica unique/infinite/inconsistent; solution, particular e nullspace. Ate 32x32; inteiros seguros ou CalcNumber exatos.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `matriz`: Lista retangular de linhas; dimensões e precisão dependem do algoritmo.
- `vetor`: Parâmetro vetor; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.algebraLinear.resolver([[2, 1], [1, -1]], [7, -1]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.algebraLinear.posto

`calc.algebraLinear.posto(matriz) → number`

Alias: `rank`. Categoria: Álgebra linear. Calc Engine 2.0.0-dev.

Posto certificado por eliminacao racional exata com pivotamento; sem tolerancia flutuante, ate 32x32.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `matriz`: Lista retangular de linhas; dimensões e precisão dependem do algoritmo.

```jls
import #calc
mostrar(calc.algebraLinear.posto([[1, 2], [2, 4]]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.algebraLinear.determinante

`calc.algebraLinear.determinante(matriz) → CalcNumber`

Alias: `determinant`. Categoria: Álgebra linear. Calc Engine 2.0.0-dev.

Determinante exato por LU racional pivotada; matriz quadrada ate 32. Singular retorna zero exato.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `matriz`: Lista retangular de linhas; dimensões e precisão dependem do algoritmo.

```jls
import #calc
mostrar(calc.algebraLinear.determinante([[4, 2], [3, 1]]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.algebraLinear.inversa

`calc.algebraLinear.inversa(matriz) → list`

Alias: `inverse`. Categoria: Álgebra linear. Calc Engine 2.0.0-dev.

Inversa exata resolvendo colunas pela mesma LU pivotada. Rejeita singularidade; sistemas devem usar resolver diretamente.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `matriz`: Lista retangular de linhas; dimensões e precisão dependem do algoritmo.

```jls
import #calc
mostrar(calc.algebraLinear.inversa([[4, 2], [3, 1]]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.algebraLinear.lu

`calc.algebraLinear.lu(matriz) → object`

Alias: `LU`. Categoria: Álgebra linear. Calc Engine 2.0.0-dev.

LU exata com pivotamento parcial; L,U,permutation,exact. Invariante P*A=L*U; indices da permutacao em base zero.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `matriz`: Lista retangular de linhas; dimensões e precisão dependem do algoritmo.

```jls
import #calc
mostrar(calc.algebraLinear.lu([[0, 2], [1, 3]]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.algebraLinear.qr

`calc.algebraLinear.qr(matriz) → object`

Alias: `QR`. Categoria: Álgebra linear. Calc Engine 2.0.0-dev.

QR fina por Householder, aproximada, linhas >= colunas, ate 128x64. Q,R,fullColumnRank,exact=false; entradas exatas sao convertidas explicitamente para Real.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `matriz`: Lista retangular de linhas; dimensões e precisão dependem do algoritmo.

```jls
import #calc
mostrar(calc.algebraLinear.qr([[1, 2], [3, 4], [5, 6]]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.algebraLinear.cholesky

`calc.algebraLinear.cholesky(matriz) → object`

Alias: `Cholesky`. Categoria: Álgebra linear. Calc Engine 2.0.0-dev.

Cholesky real aproximada ate 64x64; requer simetria e positividade dentro da tolerancia relativa. L*transposta(L)=A; exact=false.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `matriz`: Lista retangular de linhas; dimensões e precisão dependem do algoritmo.

```jls
import #calc
mostrar(calc.algebraLinear.cholesky([[4, 2], [2, 3]]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.algebraLinear.multiplicar

`calc.algebraLinear.multiplicar(a, b) → list`

Alias: `multiply`. Categoria: Álgebra linear. Calc Engine 2.0.0-dev.

Produto matricial racional exato; valida dimensoes e limita matrizes a 32x32. Nao converte coeficientes exatos para double.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `a`: Parâmetro a; tipo, domínio e limites no contrato da operação.
- `b`: Parâmetro b; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.algebraLinear.multiplicar([[1, 2]], [[3], [4]]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.algebraLinear.transposta

`calc.algebraLinear.transposta(matriz) → list`

Alias: `transpose`. Categoria: Álgebra linear. Calc Engine 2.0.0-dev.

Transposta de matriz racional exata ate 32x32; preserva valores exatos.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `matriz`: Lista retangular de linhas; dimensões e precisão dependem do algoritmo.

```jls
import #calc
mostrar(calc.algebraLinear.transposta([[1, 2]]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.algebraLinear.norma

`calc.algebraLinear.norma(matriz) → CalcNumber`

Alias: `norm`. Categoria: Álgebra linear. Calc Engine 2.0.0-dev.

Norma de Frobenius aproximada por hypot; resultado CalcNumber com exact=false, conversao Real explicita e verificada.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `matriz`: Lista retangular de linhas; dimensões e precisão dependem do algoritmo.

```jls
import #calc
mostrar(calc.algebraLinear.norma([[3, 4]]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.raizNumerica

`calc.raizNumerica(expressao, variavel, opcoes) → object`

Alias: `findRoot`. Categoria: Números e expressões. Calc Engine 2.0.0-dev.

Bissecao real em intervalo balizado: inicio/fim, tolerance, fTolerance e iterations. Verifica residuo e largura; resultado aproximado estruturado, continuidade e hipotese explicita.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.
- `variavel`: Nome da variável matemática; use bindings explícitos para outras variáveis.
- `opcoes`: Objeto com os campos, unidades e limites descritos no contrato.

```jls
import #calc
mostrar(calc.raizNumerica("cos(x)-x", "x", {inicio: 0, fim: 1}))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.otimizar.minimo

`calc.otimizar.minimo(expressao, variavel, opcoes) → object`

Alias: `minimum`. Categoria: Otimização. Calc Engine 2.0.0-dev.

Secao aurea limitada ao intervalo inicio/fim; hipotese de unimodalidade, sem garantia global. Retorna point,value,iterations,converged,method,tolerance,warnings e exact=false.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.
- `variavel`: Nome da variável matemática; use bindings explícitos para outras variáveis.
- `opcoes`: Objeto com os campos, unidades e limites descritos no contrato.

```jls
import #calc
mostrar(calc.otimizar.minimo("(x-3)^2+2", "x", {inicio: -10, fim: 10}))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.otimizar.maximo

`calc.otimizar.maximo(expressao, variavel, opcoes) → object`

Alias: `maximum`. Categoria: Otimização. Calc Engine 2.0.0-dev.

Maximizacao real por secao aurea com os mesmos limites da minimizacao; nao declara otimo local como global.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `expressao`: Texto matemático fechado ou CalcExpression; não executa código JLScript.
- `variavel`: Nome da variável matemática; use bindings explícitos para outras variáveis.
- `opcoes`: Objeto com os campos, unidades e limites descritos no contrato.

```jls
import #calc
mostrar(calc.otimizar.maximo("-(x-2)^2+5", "x", {inicio: -4, fim: 8}))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.financeiro.valorFuturo

`calc.financeiro.valorFuturo(opcoes) → CalcNumber`

Alias: `futureValue`. Categoria: Matemática financeira. Calc Engine 2.0.0-dev.

Capital/taxa exatos e periodos inteiros 0..1200; capital*(1+taxa)^periodos. Taxa por periodo informado, sem conversao de unidades nem arredondamento intermediario.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `opcoes`: Objeto com os campos, unidades e limites descritos no contrato.

```jls
import #calc
mostrar(calc.financeiro.valorFuturo({capital: "100", taxa: "0.1", periodos: 2}))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.financeiro.valorPresente

`calc.financeiro.valorPresente(opcoes) → CalcNumber`

Alias: `presentValue`. Categoria: Matemática financeira. Calc Engine 2.0.0-dev.

Opcoes montante/amount,taxa/rate,periodos/periods; valor presente racional exato, taxa > -1. Nao arredonda implicitamente para centavos.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `opcoes`: Objeto com os campos, unidades e limites descritos no contrato.

```jls
import #calc
mostrar(calc.financeiro.valorPresente({montante: "121", taxa: "0.1", periodos: 2}))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.financeiro.jurosSimples

`calc.financeiro.jurosSimples(opcoes) → CalcNumber`

Alias: `simpleInterest`. Categoria: Matemática financeira. Calc Engine 2.0.0-dev.

Retorna montante exato capital*(1+taxa*periodos), taxa por periodo. Entradas fracionarias devem ser textuais ou CalcNumber exatos.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `opcoes`: Objeto com os campos, unidades e limites descritos no contrato.

```jls
import #calc
mostrar(calc.financeiro.jurosSimples({capital: "100", taxa: "0.1", periodos: 2}))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.financeiro.vpl

`calc.financeiro.vpl(fluxos, taxa) → CalcNumber`

Alias: `npv`. Categoria: Matemática financeira. Calc Engine 2.0.0-dev.

VPL racional exato, 1..1201 fluxos em periodos uniformes; primeiro fluxo em t=0, taxa > -1. Sem arredondamento monetario escondido.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `fluxos`: Lista de fluxos em períodos uniformes; o primeiro ocorre em t=0.
- `taxa`: Taxa por período uniforme; decimal textual nas operações exatas.

```jls
import #calc
mostrar(calc.financeiro.vpl([-100, 110], "0.1"))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.financeiro.tir

`calc.financeiro.tir(fluxos, opcoes?) → object`

Alias: `irr`. Categoria: Matemática financeira. Calc Engine 2.0.0-dev.

TIR aproximada por bissecao para fluxo convencional (saida inicial negativa, entradas futuras nao negativas); residual normalizado. Inicio/fim > -1; outras mudancas de sinal sao recusadas.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `fluxos`: Lista de fluxos em períodos uniformes; o primeiro ocorre em t=0.
- `opcoes` (opcional): Objeto com os campos, unidades e limites descritos no contrato.

```jls
import #calc
mostrar(calc.financeiro.tir([-100, 110]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.financeiro.price

`calc.financeiro.price(opcoes) → object`

Alias: `PRICE`. Categoria: Matemática financeira. Calc Engine 2.0.0-dev.

Tabela PRICE de 1..1200 periodos, taxa >=0 e capital com centavos exatos. Juros/prestacao half-up por periodo, ultima amortizacao ajustada; pagamentos no fim do periodo.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `opcoes`: Objeto com os campos, unidades e limites descritos no contrato.

```jls
import #calc
mostrar(calc.financeiro.price({capital: "1200", taxa: "0.01", periodos: 12}))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.financeiro.sac

`calc.financeiro.sac(opcoes) → object`

Alias: `SAC`. Categoria: Matemática financeira. Calc Engine 2.0.0-dev.

Tabela SAC com a mesma convencao de centavos e taxa por periodo; amortizacao arredondada e ajuste final. Retorna rows,totalInterest,totalPayments,balance e exact=true.

Precisão: Valor matemático exato nas entradas e no domínio declarados; Number limitado a inteiros seguros. decimal com 2 argumentos mantém o sorteio legado.

- `opcoes`: Objeto com os campos, unidades e limites descritos no contrato.

```jls
import #calc
mostrar(calc.financeiro.sac({capital: "1200", taxa: "0.01", periodos: 12}))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.estatistica.percentil

`calc.estatistica.percentil(dados, percentual) → number`

Alias: `percentile`. Categoria: Estatística. Calc Engine 2.0.0-dev.

Percentil amostral aproximado por interpolacao Hyndman-Fan tipo 7; percentual em [0,100], 1..10^6 reais finitos. Dados originais preservados.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `dados`: Lista não vazia; valores devem caber no domínio real da operação.
- `percentual`: Parâmetro percentual; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.estatistica.percentil([10, 20, 30, 40], 25))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.estatistica.quartis

`calc.estatistica.quartis(dados) → object`

Alias: `quartiles`. Categoria: Estatística. Calc Engine 2.0.0-dev.

Quartis tipo 7: q1,median,q3,iqr,method e exact=false; nenhuma mistura entre definicoes alternativas de quartil.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `dados`: Lista não vazia; valores devem caber no domínio real da operação.

```jls
import #calc
mostrar(calc.estatistica.quartis([10, 20, 30, 40]))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.estatistica.regressaoPolinomial

`calc.estatistica.regressaoPolinomial(x, y, grau) → object`

Alias: `polynomialRegression`. Categoria: Estatística. Calc Engine 2.0.0-dev.

Minimos quadrados por QR Householder, X centrado/escalado. Grau 0..12 e ate 128 pares; coefficients ascendentes na base ((x-center)/scale)^k. Rejeita dependencia/mau condicionamento detectado.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `x`: Parâmetro x; tipo, domínio e limites no contrato da operação.
- `y`: Parâmetro y; tipo, domínio e limites no contrato da operação.
- `grau`: Parâmetro grau; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.estatistica.regressaoPolinomial([-2, -1, 0, 1, 2], [9, 2, 1, 6, 17], 2))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.estatistica.intervaloMediaNormal

`calc.estatistica.intervaloMediaNormal(dados, desvioPopulacional, confianca?) → object`

Alias: `normalMeanInterval`. Categoria: Estatística. Calc Engine 2.0.0-dev.

Intervalo normal para media com sigma populacional CONHECIDO e observacoes normais independentes; confianca padrao 0.95. Nao e intervalo t; exact=false e hipoteses explicitas.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `dados`: Lista não vazia; valores devem caber no domínio real da operação.
- `desvioPopulacional`: Parâmetro desvioPopulacional; tipo, domínio e limites no contrato da operação.
- `confianca` (opcional): Parâmetro confianca; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.estatistica.intervaloMediaNormal([10, 10, 10, 10], 2))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.normalQuantil

`calc.probabilidade.normalQuantil(probabilidade) → number`

Alias: `normalQuantile`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

Quantil normal padrao aproximado invertendo cauda erfc por bissecao; probabilidade estritamente entre 0 e 1. Precisao limitada a Real.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `probabilidade`: Parâmetro probabilidade; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.probabilidade.normalQuantil(0.975))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.binomialAcumulada

`calc.probabilidade.binomialAcumulada(n, k, p) → number`

Alias: `binomialCDF`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

CDF binomial aproximada por soma log-sum-exp da mesma PMF; 0<=k<=n<=20000 e p em [0,1].

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `n`: Parâmetro n; tipo, domínio e limites no contrato da operação.
- `k`: Parâmetro k; tipo, domínio e limites no contrato da operação.
- `p`: Parâmetro p; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.probabilidade.binomialAcumulada(5, 2, 0.5))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.poissonAcumulada

`calc.probabilidade.poissonAcumulada(k, lambda) → number`

Alias: `poissonCDF`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

CDF Poisson aproximada por log-sum-exp; k inteiro de 0 a 20000 e lambda nao negativo.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `k`: Parâmetro k; tipo, domínio e limites no contrato da operação.
- `lambda`: Parâmetro lambda; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.probabilidade.poissonAcumulada(0, 2))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.exponencialDensidade

`calc.probabilidade.exponencialDensidade(x, taxa) → number`

Alias: `exponentialPDF`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

Densidade exponencial aproximada com taxa >0; x<0 retorna zero. Taxa e inverso da unidade de x.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `x`: Parâmetro x; tipo, domínio e limites no contrato da operação.
- `taxa`: Taxa por período uniforme; decimal textual nas operações exatas.

```jls
import #calc
mostrar(calc.probabilidade.exponencialDensidade(1, 2))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.exponencialAcumulada

`calc.probabilidade.exponencialAcumulada(x, taxa) → number`

Alias: `exponentialCDF`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

CDF exponencial aproximada usando expm1 para cauda pequena; taxa positiva, x<0 retorna zero.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `x`: Parâmetro x; tipo, domínio e limites no contrato da operação.
- `taxa`: Taxa por período uniforme; decimal textual nas operações exatas.

```jls
import #calc
mostrar(calc.probabilidade.exponencialAcumulada(1, 2))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.uniformeDensidade

`calc.probabilidade.uniformeDensidade(x, inicio, fim) → number`

Alias: `uniformPDF`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

Densidade uniforme continua aproximada com inicio < fim; fora do intervalo retorna zero.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `x`: Parâmetro x; tipo, domínio e limites no contrato da operação.
- `inicio`: Parâmetro inicio; tipo, domínio e limites no contrato da operação.
- `fim`: Parâmetro fim; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.probabilidade.uniformeDensidade(2, 0, 4))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.uniformeAcumulada

`calc.probabilidade.uniformeAcumulada(x, inicio, fim) → number`

Alias: `uniformCDF`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

CDF uniforme aproximada, saturada em 0 e 1; diferencas intermediarias calculadas em precisao estendida.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `x`: Parâmetro x; tipo, domínio e limites no contrato da operação.
- `inicio`: Parâmetro inicio; tipo, domínio e limites no contrato da operação.
- `fim`: Parâmetro fim; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.probabilidade.uniformeAcumulada(1, 0, 4))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

## calc.probabilidade.amostrarNormal

`calc.probabilidade.amostrarNormal(media, desvio, quantidade, seed?) → list`

Alias: `normalSamples`. Categoria: Probabilidade. Calc Engine 2.0.0-dev.

Ate 100000 amostras normais aproximadas com mt19937_64. Seed opcional inteiro exato de 64 bits; reprodutibilidade na mesma implementacao padrao, nao gerador criptografico.

Precisão: Aproximada em binary64; conversões para Real são verificadas, sem promessa de exatidão.

- `media`: Parâmetro media; tipo, domínio e limites no contrato da operação.
- `desvio`: Parâmetro desvio; tipo, domínio e limites no contrato da operação.
- `quantidade`: Parâmetro quantidade; tipo, domínio e limites no contrato da operação.
- `seed` (opcional): Parâmetro seed; tipo, domínio e limites no contrato da operação.

```jls
import #calc
mostrar(calc.probabilidade.amostrarNormal(0, 1, 5, 42))
```

Erros: JL-CALC-001: gramática; 002: domínio/escala; 003: tipo; 004: subconjunto não suportado; 005: recursos; 006: não convergência, conforme o contrato e os argumentos.

