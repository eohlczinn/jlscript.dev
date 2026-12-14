# Diagnóstico — JLScript Calc Engine V2

## Estado da entrega

Calc Engine **2.0.0-dev**, integrado ao runtime JLScript **3.2.0 build146**. `calc.info().complete` continua **false**. Foram ampliados os blocos A–F com APIs reais e testes; o escopo matemático avançado completo do prompt continua parcial. Nenhuma implementação simulada foi registrada para preencher recursos ausentes.

O código e os pacotes ficaram locais. Não houve publicação no GitHub, Marketplace ou envio de fontes a um serviço. O arquivo de distribuição privado contém executável, dependências e recursos permitidos; a verificação não encontrou fontes C++ no ZIP.

## 1. Inventário anterior e diagnóstico

Antes de alterações foi executada a regressão existente: **165/165 aprovados**, em 357,40s. O inventário preservado contém214 nomes públicos chamáveis, incluindo aliases e namespaces. O catálogo avançado tinha45 entradas. Evidências em `artifacts/calc-engine-v2/inventory-before.json`, `capabilities-before.json`, `git-status-before.txt`, `ctest-before.log` e `regressions-before.log`.

| Área | Estado anterior | Resultado desta etapa |
|---|---|---|
| Inteiros e racionais | BIGNUM limitado; produtos cruzados podiam exceder recursos antes de cancelar | Cancelamento cruzado, comparação exata e raiz quadrada inteira certificada |
| Quadráticas | Conversão prematura para double impedia certificar certas raízes | Discriminante racional e certificação exata antes da aproximação |
| Álgebra | Subconjunto univariado; sem fatorar/coletar/equivalência certificada | Polinômios multivariados e fatoração univariada limitada |
| Equações | Grau0 a 2 | Deflação racional, multiplicidades exatas e raízes numéricas até grau 32 |
| Cálculo | Derivadas básicas, primitivas polinomiais e Simpson | Mais regras por AST, ordens superiores, primitivas afins e limites por séries |
| Matrizes | Operações NativeMath aproximadas | RREF/LU racionais; QR e Cholesky numéricos |
| Estatística/probabilidade | Descritiva, regressão linear, quatro distribuições/PMFs | Percentis, QR polinomial, intervalo normal, CDFs, quantil normal e amostragem |
| Otimização | Sem API pública | Seção áurea e bisseção limitadas |
| Finanças | Juros compostos | Valor presente/futuro, juros simples, VPL, TIR convencional, PRICE/SAC |
| Números/unidades | Aritmética complexa básica, MDC/MMC e9 dimensões | Modular exata, complexos explícitos e13 dimensões |
| Recursos | Tetos fixos, sem cache | Limites configuráveis dentro dos tetos e cache LRU de AST |
| Editor/documentação | Registro compartilhado, ajuda limitada | Contratos novos, categorias, precisão, exemplos, versões e guias por área |

Depois: **372 nomes públicos chamáveis**, com aliases e namespaces; **94 entradas de contrato**, correspondentes a 92 identificadores de implementação. São49 entradas adicionais no catálogo, não372 algoritmos independentes. Todos os92 exemplos distintos do catálogo foram executados. Inventário final: `inventory-after.json`.

## 2. Problemas reais corrigidos

1. Soma/produto/divisão racionais calculavam produtos intermediários desnecessariamente grandes. Cancelamento por MDC ocorre antes desses produtos; os tetos continuam aplicados.
2. Bindings de números exatos passavam por conversão Real só para validar tipo. Isso recusava polinômios exatos com valores maiores que a faixa double. A validação preserva CalcNumber exato.
3. Raízes racionais, como ±1/6 em `x^2-1/36=0`, não eram certificadas corretamente. Agora se verifica quadrado perfeito do numerador e denominador com raiz inteira.
4. Derivadas podiam perder as restrições originais ao reduzir uma expressão a zero. Domínio conhecido é retido por AST e validado inclusive em substituição parcial.
5. Potência aproximada de base real negativa e expoente inteiro usava std::complex::pow, criando resíduo imaginário de arredondamento. Isso interrompia otimização de funções reais. O caso real apropriado usa std::pow real, sem apagar genericamente partes imaginárias.
6. Escalonamento de raízes poderia perder sinal por produto de coeficientes ou perder coeficiente por underflow. Sinal é determinado sem multiplicação; perda detectada de coeficientes/discriminante é erro explícito.
7. Normal PDF/CDF subtraíam números extremos e multiplicavam denominador em double antes de escalar. Intermediários long double evitam overflow desnecessário nos casos testados.
8. Juros compostos legado validava entradas exatas grandes por double antes do cálculo exato. Validação racional preserva esse caminho, inclusive período zero.
9. Intervalo de confiança calculava `(1+p)/2`, que podia arredondar para1 próximo da confiança máxima. Usa a cauda inferior `(1-p)/2`.
10. O erro Calc genérico não identificava a função executada. O wrapper mantém a exceção e acrescenta operação e sugestão contextual sem mudar saída normal.

## 3. IMPLEMENTADO E TESTADO

### Precisão, expressões e números

- Inteiros OpenSSL até 16384 bits; decimais textuais e racionais normalizados; operações exatas com cancelamento cruzado.
- Comparação racional por frações contínuas; raiz quadrada inteira por Newton e certificação de quadrado perfeito racional.
- Gramática matemática fechada, notação científica interna, precedência de potência/fatorial/unários e constante i.
- `fracao/fraction`, `variaveis/variables`, `moduloInteiro/integerModulo`, `potenciaModular/modPow`, `inversoModular/modInverse`, `congruente/congruent`, `fibonacci`.
- Complexos aproximados: `polar`, `dePolar/fromPolar`, `expComplexa/complexExp`, `logComplexo/complexLog`, além das operações anteriores. Ramo principal e zero inválido são explícitos.
- `constante/constantInfo`: PI,E,PHI aproximados; c,h,e exatos definidos no SI, com unidade, fonte e precisão. Fonte primária: [BIPM](https://www.bipm.org/en/measurement-units/).

### Álgebra e equações

- Normalização/expansão polinomial multivariada: grau total64,1024 termos,131072 produtos.
- `fatorar/factor`, `coletar/collect`, `equivalente/equivalent`; sem cancelamento inválido de denominadores variáveis e sem prova por amostragem.
- Fatoração racional univariada limitada: coeficientes primitivos até 10^6 e131072 candidatos. Quadráticas certificáveis reutilizam raiz exata.
- Equações com raízes racionais e multiplicidades; quadráticas exatas e aproximação estável. Durand–Kerner escalado até grau 32 com passo/resíduo e limite de iterações.
- Resultados preservam campos anteriores e incluem variável, método, tolerância, convergência, multiplicidades conhecidas ou null e avisos de aproximação.

### Cálculo e métodos numéricos

- Derivadas por AST: produto, quociente, cadeia, trigonométricas/inversas, exp/ln, sqrt/abs, potência variável, parciais e ordens0..16. Orçamento de8192 novos nós por ordem.
- Primitivas de polinômios, potências afins, sin/cos/exp/ln afins e linearidade; constante de integração zero, restrições conhecidas preservadas.
- Limites finitos por séries exatas até ordem 16, laterais racionais e racionais no infinito. Inexistência ou subconjunto não certificado gera diagnóstico.
- Simpson adaptativo: tolerâncias absoluta/relativa, avaliações16..65536, profundidade1..20, singularidades avaliadas e não convergência explícitas.
- `raizNumerica/findRoot`: bisseção em intervalo balizado, largura e resíduo controlados, continuidade como hipótese.
- `otimizar/optimize.minimo/minimum` e `maximo/maximum`: seção áurea e verificação de extremos. Campo global=false e hipótese de unimodalidade nos avisos.

### Álgebra linear

- Namespace `algebraLinear/linearAlgebra`: sistema exato por RREF até 32×32, classificação unique/infinite/inconsistent, solução particular, base do núcleo e posto.
- LU racional com pivotamento; determinante, inversa por resolução de colunas, multiplicação e transposta exatos.
- QR fina Householder aproximada até 128×64, reconstrução e ortogonalidade verificadas.
- Cholesky real aproximada até 64×64, teste de simetria/positividade e reconstrução.
- Norma de Frobenius aproximada com hypot.

### Matemática aplicada

- Percentis/quartis Hyndman–Fan tipo7, regressão polinomial por QR com base centrada/escalada e intervalo normal com sigma populacional conhecido.
- CDFs binomial/Poisson por log-sum-exp, quantil normal via erfc/bisseção, densidade/CDF exponencial e uniforme. PMFs antigas reutilizam os mesmos serviços.
- Amostragem normal mt19937_64 com seed exata opcional e limite100000; reprodutibilidade na mesma implementação padrão.
- Finanças exatas: valorFuturo/futureValue, valorPresente/presentValue, jurosSimples/simpleInterest, vpl/npv, PRICE/SAC com convenção de centavos e ajuste final.
- TIR convencional por bisseção, resíduo normalizado e exact=false; múltiplas mudanças de sinal são recusadas.
- Unidades em 13 dimensões: aceleração,potência,ângulos e frequência acrescentadas. Ângulos com PI têm exact=false; deg↔turn é exato.

### Integração e ferramentas

- Catálogo `.def` único para nomes/aliases/assinaturas/retornos; FunctionSpec faz o binding existente, inclusive chamadas nomeadas e Flow.
- Limites configuráveis por thread, aplicação transacional e cache LRU imutável. Sem cache de bindings/resultados; limpar/reconfigurar impede reutilizar expressão que viole novos limites.
- Cache: até 64 entradas,131072 bytes de fonte e16384 nós por thread. Tetos independentes para tokens,profundidade,bits e avaliações.
- IntelliSense com categoria, domínio/contrato, precisão, parâmetros, retorno, exemplos, possíveis erros e versão. Hover, autocomplete dos namespaces e ordem opcional da derivada verificados no Extension Host instalado.
- Documentação por área, referência de94 contratos gerada da fonte e7 novos programas `.jls` executados.

## 4. IMPLEMENTADO SEM TESTE

Nenhuma nova API pública foi deixada deliberadamente nesta categoria. Toda entrada tem exemplo executado; propriedades e casos de erro têm testes específicos nos módulos relevantes. Isso não equivale a prova de correção para toda entrada matemática ou a certificação universal de estabilidade numérica.

## 5. PARCIAL

- Domínio simbólico: retém divisão não nula, ln positivo, sqrt não negativo e intervalos asin/acos. Não resolve todas as desigualdades ou ramos complexos/potências/polos trigonométricos.
- Simplificação/fatoração: subconjunto polinomial exato e fatoração univariada limitada; expressões fora do conjunto têm erro explícito ou preservação suportada, sem resultado inventado.
- Equações gerais: raízes racionais/algumas quadráticas são certificadas; raízes numéricas não têm garantia universal nem multiplicidade certificada. Convergência não é exatidão.
- Integração/limites: subconjuntos descritos; Simpson não certifica arbitrárias funções impróprias, descontínuas ou oscilatórias.
- Álgebra linear: novos algoritmos têm limites declarados; APIs matriciais legadas na raiz continuam Number aproximado. Não receberam promessa de precisão racional por transitividade.
- Estatística/probabilidade: distribuições/quantis e hipóteses específicos; não há pacote universal de testes de hipóteses.
- Finanças: datas uniformes e convenções explícitas; TIR restrita a fluxos convencionais. Juros compostos mantém seu contrato antigo de arredondamento.
- Precisão: inteiros/racionais são exatos dentro dos tetos; transcendentes/complexos/decomposições numéricas usam binary64, com alguns intermediários estendidos. Não há precisão arbitrária transcendental.
- Desempenho: cache acelera parsing repetido, porém nem todos os microbenchmarks melhoraram; o custo adicional da precisão/validação precisa de perfil antes de novas otimizações.
- Plataforma: build/execução/instalação comprovados no Windows UCRT64. Linux/Termux não foram compilados nem executados nesta tarefa; este relatório não os declara validados.

## 6. NÃO IMPLEMENTADO

- Fatoração geral multivariada, CAS universal, integração simbólica geral e integração por partes geral.
- Newton–Raphson, secante e Brent; gradiente numérico, otimização multivariada ou com restrições.
- Autovalores/autovetores, SVD e número de condição.
- Intervalos t e testes estatísticos gerais, quantis/amostragem de todas as distribuições.
- Taxas equivalentes gerais, fluxos datados irregulares e TIR não convencional.
- Fatoração rápida de inteiros arbitrariamente grandes e primitivas criptográficas de tempo constante.
- Memoização geral de simplificações, precisão configurável de transcendentes e cancelamento cooperativo cobrindo todas as operações.
- Um orçamento global de memória/tempo compartilhado por todos os módulos. Há tetos locais, não uma promessa de interrupção instantânea.

Não há stubs públicos para esses itens. São pendências, não capacidades declaradas em `calc.info()`.

## 7. Arquitetura, arquivos e dependências

Responsabilidades permanecem dentro de `src/std/calc/`. O runtime chama a fachada e o FunctionSpec existentes; lexer/parser/AST gerais, interpretador, CLI e implementação Flow não foram reescritos.

| Pasta/arquivo | Responsabilidade e alteração |
|---|---|
| core/calc_number.hpp/.cpp | Inteiros/racionais, cancelamento, comparação, raiz certificada, modular |
| core/calc_expression.hpp/.cpp | AST matemática, gramática, derivadas, domínio retido e representação |
| core/calc_resources.hpp/.cpp (novos) | Configuração transacional por thread e cache LRU limitada |
| core/calc_services.cpp | Despacho, compatibilidade, erros e registro FunctionSpec |
| core/calc_engine.hpp/.cpp | Versão Calc e capacidades reais; complete=false |
| calc_module.cpp,calc_functions.def | Fachada existente e catálogo ampliado |
| algebra/calc_algebra.hpp/.cpp (novos) | Polinômios multivariados, fatoração, coleta e equivalência |
| algebra/calc_equations.hpp/.cpp (novos) | Equações, raízes, multiplicidades e convergência |
| calculus/calc_domain.hpp/.cpp (novos) | Restrições conhecidas e validação após transformações |
| calculus/calc_calculus.hpp/.cpp (novos) | Primitivas e limites certificados do subconjunto |
| linear_algebra/calc_linear.hpp/.cpp (novos) | RREF/LU exatos, QR/Cholesky numéricos e least squares compartilhado |
| numerical/calc_numerical.hpp/.cpp (novos) | Bisseção reutilizada pela TIR, seção áurea e Simpson movido da fachada |
| statistics/calc_statistics.hpp/.cpp (novos) | Percentis, regressão usando QR e intervalo normal |
| probability/calc_probability.hpp/.cpp (novos) | PMFs/CDFs compartilhadas, quantil e amostragem |
| finance/calc_finance.hpp/.cpp (novos) | Fluxos exatos, TIR e amortização |
| CMakeLists.txt | Integra a nova suíte e todos os fontes Calc no alvo de teste; dependência do novo metadado |
| tests/unit/calc_metadata_test.cpp | Valida schemas, aliases e aridades dos namespaces ampliados |
| tests/integration/runtime/test_calc_engine.py,test_native_core_flow.py | Atualizam casos legitimamente suportados e versão Calc; preservam regressões |
| tests/integration/runtime/test_calc_engine_v2.py (novo) | Exatidão, identidades, extremos, resíduos, domínio, reconstrutores e exemplos |
| tests/benchmarks/calc_engine_v2.py (novo) | Benchmark local reproduzível com hashes e amostras |
| vscode-extension/scripts/generate-library-metadata.js | Extrai catálogo e versão real |
| vscode-extension/scripts/calc-reference.js (novo) | Complementa contratos com exemplos/categorias/precisão; não duplica assinaturas |
| vscode-extension/scripts/generate-calc-docs.js (novo) | Gera API.md da mesma origem |
| vscode-extension/language/providers/presentation.js | Apresenta metadados adicionais no visual existente |
| tests/editor/metadata.test.js,contextual-language.test.js,host/index.js | Cobertura de catálogo, operações reais e ajuda instalada |
| vscode-extension/generated/library-metadata.json,src/tooling/language/generated/native_completion.hpp | Snapshots regenerados, sem alterações manuais de interface inventada |
| docs/calc/*.md,examples/calc/v2/*.jls | Guias e exemplos de funções existentes |

Dependências reutilizadas: OpenSSL Crypto e biblioteca padrão C++ (incluindo random e complex). Regressão polinomial reutiliza QR; TIR reutiliza bisseção; LU atende determinante/inversa; o registro atende chamadas tradicionais e Flow. Nenhuma dependência pesada ou nova ferramenta de execução foi introduzida.

Alternativa rejeitada: escrever um CAS paralelo ou alterar o parser geral para acomodar a biblioteca. Manter os algoritmos por área evita ampliar ainda mais a fachada; não removeu operações públicas antigas.

## 8. Testes e evidências

Comandos principais, no checkout D:\JLScripter:

```powershell
$env:PATH='C:\msys64\ucrt64\bin;'+$env:PATH
node vscode-extension/scripts/generate-library-metadata.js
node vscode-extension/scripts/generate-calc-docs.js
cmake --build build --parallel 4
ctest --test-dir build --output-on-failure
npm --prefix vscode-extension run lint
npm --prefix vscode-extension test
npm --prefix vscode-extension run package
```

Foi usado o compilador UCRT64/GCC/Ninja já configurado. Warnings-as-errors foi preservado; não houve comentários para excluir código do build nem remoção de funcionalidades para passar teste.

Resultados comprovados:

- Baseline165/165; regressão ampliada166/166, log `ctest-final.log`.
- Após os últimos ajustes de escala, quatro suítes diretamente afetadas passaram novamente, log `tests-final3.log`. A regressão completa do binário entregue também terminou: **166/166 aprovados, zero falhas, 424,60s**, em `ctest-delivered.log`.
- V2 no executável instalado:15 métodos de teste, incluindo96 operações racionais comparadas com Fraction do Python como oráculo independente e92 exemplos públicos executados.
- 7/7 novos exemplos por área executados, `examples-results.json`.
- Validação JS/JSON e testes existentes da extensão aprovados; VSIX empacotado.
- Extension Host real do código-fonte e da extensão instalada aprovados; a instalação passou36 verificações, inclusive o novo teste Calc V2 de namespaces, hover e assinatura de terceira ordem.
- ZIP: todos os hashes do manifesto validados; binário interno igual ao build; nenhuma fonte .cpp/.hpp incluída. `delivery-verification.json`.
- Build, bin local e instalação Windows com hash idêntico, `binary-hashes.json`.
- Comparação dos inventários: nenhum nome público anterior removido.

Falhas transitórias preservadas nos logs: os dois defeitos de precisão anteriores reproduzidos antes do conserto; potência real com resíduo complexo; erro de indentação diagnosticado por -Werror; avisos do compilador resolvidos com transferência explícita de ownership de objetos/listas, sem desabilitar warnings. Testes novos também foram corrigidos quando usavam ternário não existente ou literal científico no lexer geral; a gramática geral não foi alterada para mascarar isso. As versões finais desses testes usam sintaxe real e tolerância numérica onde o algoritmo é declarado aproximado.

## 9. Benchmarks reais

`tests/benchmarks/calc_engine_v2.py`: mesmo programa para baseline e candidato, um aquecimento e cinco amostras, mediana de tempo de parede incluindo criação do processo. Windows local; sem isolamento de frequência/carga do sistema. Arquivo completo: `benchmarks-delivered.json`, com executáveis, hashes e cada amostra.

| Trabalho | Baseline (ms) | Entregue (ms) |
|---|---:|---:|
| 5000 construções da mesma AST | 131,829 | 41,725 |
| 500 avaliações exatas com bindings | 82,375 | 100,755 |
| 500 somas racionais | 43,226 | 45,164 |
| 500 variâncias | 36,763 | 42,271 |

A cache beneficia o caso de parsing repetido observado. Há regressões pequenas e uma maior no teste de avaliação nesta medição; não se declara aceleração universal. Execuções anteriores também estão preservadas e demonstram variabilidade. Próxima otimização deve usar perfil do custo de racionais/validação e medições maiores, preservando garantias de precisão. Nenhum teste de desempenho foi alterado para fingir aprovação de um limite de velocidade.

## 10. Entrega e compatibilidade

- Runtime instalado: `C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe`.
- `jls --version`: **JLScript 3.2.0**. Versão do motor: **2.0.0-dev** via `calc.info().version`.
- SHA256 do binário entregue: `e9e425de1aee165a794ecc6437ac36733f8cd3c697375d3608e7e63fdb70f398`.
- VSIX local: `vscode-extension/dist/jlscripter-3.2.0.vsix`, instalado com `code --install-extension ... --force`. Hashes de metadados/apresentação conferidos com o checkout.
- ZIP privado local: `artifacts/private-distribution/packages/JLScript-3.2.0-windows-x64.zip`, reempacotado e validado.
- Backup do executável anterior: `artifacts/calc-engine-v2/backups/installed-135149c75b8b5cbc2eddc4620d711f09c8ff66818bb628e80cf630a2a99581eb.exe`.

O escopo desta etapa não inclui publicar release, atualizar repositório remoto, instalar Linux/Termux ou treinar IA. Preserva aliases, somas agregadas legadas, matemática do Core, chamadas nomeadas, `mostrar()`, operadores Flow e saída global de valores. O projeto tinha alterações anteriores extensas; nenhuma limpeza/reset indiscriminada foi feita.

## 11. Próximas decisões técnicas

Antes de declarar V2 estável: ampliar cobertura de domínios, políticas de erro/condicionamento numérico e cancelamento integrado ao host; medir e otimizar os caminhos que regrediram; decidir dependência numérica especializada se SVD/autovalores forem priorizados. Implementar esses itens como blocos próprios, com testes e contrato, sem ampliar silenciosamente a capacidade anunciada.

A sincronização final de procedência alterou somente `metadata.provenance.sourceHash`, conforme `metadata-final-diff.json`; nenhuma API mudou. O executável foi relincado, redistribuído e as quatro suítes Calc/Flow repetidas em `tests-synchronized.log`. O benchmark preserva o hash exato do artefato medido antes desse relink.
