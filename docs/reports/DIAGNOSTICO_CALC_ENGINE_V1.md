# Calc Engine V1 — estado verificável

**Estado: PARCIAL, versão interna 1.0.0-dev. A V1 completa não está concluída.** `calc.info().complete` é false. Runtime JLScript permanece 3.2.0. A fundação anterior era apenas a fachada matemática; não havia lexer/parser/evaluator simbólico para reutilizar.

## Implementado

- `core/calc_number.*`: inteiros BIGNUM até 16384 bits, racionais normalizados, decimais exatos textuais com escala até 4096, reais e complexos aproximados identificados por `exact/exato`. Nenhuma mudança em Number ou mostrar() global.
- OpenSSL Crypto já era dependência obrigatória. Não foi instalado Boost nem outra dependência. Wrapper RAII usa API pública de BIGNUM: [OpenSSL bn.h](https://github.com/openssl/openssl/blob/master/include/openssl/bn.h).
- `core/calc_expression.*`: lexer/parser matemático independente; posições, notação científica, operadores + - * / ^ !, parênteses, funções de uma entrada e igualdade. Potência associativa à direita; -2^2 = -4. Limites de 65536 bytes, 4096 tokens e 128 níveis. Tokens de colchete/ponto e vírgula são reconhecidos para diagnóstico, mas literais matriciais textuais não foram habilitados.
- AST nativa, variáveis explícitas, substituição parcial, avaliação de expressão fechada e comparação estrutural. O escopo JLScript não é acessado pelo avaliador.
- Polinômios univariados até grau 64: simplificação, expansão e coeficientes racionais. Divisores variáveis são recusados, preservando domínios como x/x e 0*(1/x).
- Equações lineares/quadráticas e constantes; resultados estruturados PT/EN com solutions, variables, exact, domain, status e type. Discriminantes com raiz inteira certificada usam soluções exatas; outros resultados são aproximados e rotulados. Nenhuma/infinitas soluções são estados explícitos.
- Álgebra linear anterior reutilizada do Core: vetores, produtos, distância/normalização, matrizes, determinante, inversa e transposta. Não há cópia dos algoritmos.
- Complexos: construção, operações aritméticas, real/imaginário, conjugado, módulo e argumento. Potências complexas são aproximadas no ramo principal.
- Derivada simbólica: constantes, variáveis, soma/subtração, produto, quociente, potência de expoente constante, sin/cos/exp/ln e cadeia. Simplificação polinomial quando aplicável.
- Primitivas polinomiais com constante zero; limite de polinômio por continuidade em ponto finito.
- Simpson adaptativo com tolerância, profundidade 20, até 65536 avaliações e diagnóstico de não convergência. Resultados numéricos são aproximados; não são certificados para funções arbitrárias/oscilatórias.
- Estatística: média/mediana/moda do Core, variância populacional e amostral, desvio populacional, covariância populacional, correlação e regressão linear centradas.
- Probabilidade: fatorial/combinações/permutações exatos até 1000; densidade/CDF normal, PMF binomial e Poisson aproximados via erfc/lgamma, com domínios explícitos.
- Juros compostos com arredondamento monetário half-up no montante final. Taxa é por período informado, sem conversão implícita. Textos/CalcNumber exatos mantêm exatidão; taxas Number fracionárias geram resultado de cálculo explicitamente aproximado.
- Conversões dimensionais em comprimento, massa, tempo, temperatura, área, volume, velocidade, pressão e energia. Celsius/Fahrenheit usam deslocamentos; zero absoluto é validado.
- MDC/MMC exatos, teste determinístico de primalidade e fatores primos para inteiros positivos até 10^12.
- `calc_functions.def` é consumido pelo runtime e gerador do editor. Funções avançadas ficam no namespace Calc e não são copiadas aos builtins globais. Pipeline existente é reutilizado.
- JL-CALC-001 sintaxe, 002 domínio/divisão por zero, 003 tipo/precisão de entrada, 004 subconjunto não suportado, 005 recursos e 006 convergência; renderizador oficial.

## Limites de precisão e compatibilidade

Use texto para números que não podem ser representados exatamente por Number: `calc.decimal("0.1")`, `calc.inteiroGrande("9007199254740993")`. `calc.decimal(0.1)` é rejeitado, não convertido silenciosamente em decimal exato. Decimais finitos são exibidos em base 10; racionais não terminantes como p/q. Não foi criado arredondamento global configurável. Limites se aplicam também a intermediários; operações que ultrapassam a capacidade temporária são recusadas.

As operações exatas usam funções Calc; operadores + de JLScript e builtins do Core não ganharam coerção escondida de CalcNumber. Misturas com aproximados dentro de calc.somar/subtrair/etc produzem resultado aproximado. Chamadas tradicionais com Number/listas continuam usando a matemática do Core. `calc.decimal(min,max)` conserva o sorteio legado; `decimalAleatorio/randomDecimal` continuam disponíveis. #math conserva os nomes anteriores, com aviso de depreciação.

As formulas de derivacao sao condicionais ao dominio da expressao original; esta etapa nao fornece prova simbolica de dominio nem rastreia todas as restricoes apos transformacoes. Use somente pontos do dominio original.

## Não implementado nesta entrega

- Álgebra multivariada geral, fatoração simbólica, cancelamento racional com rastreamento de domínio.
- Sistemas lineares como API própria, resolvedor numérico de raízes por intervalo, posto e decomposição LU adicionais.
- Novas operações específicas de norma/ângulo além da superfície vetorial existente; raízes complexas multivaloradas.
- Integração simbólica trigonométrica/exponencial, limites racionais/descontinuidades ou no infinito.
- CDF binomial/Poisson, quantis e distribuições adicionais.
- Juros simples, VP/VF/VPL/TIR, PRICE/SAC, parcelamentos e conversão periódica de taxas como serviços próprios.
- Divisores, congruências e potência modular como APIs próprias.
- Argumentos nomeados no novo catálogo Calc: uso posicional nesta etapa.
- Compilação Flow para bytecode/C++ (o interpretador executa normalmente).

Esses nomes não são anunciados no IntelliSense como implementados. A entrega não classifica cabeçalhos ou stubs como serviços prontos. Collections V2 foi integrada depois de estabilizar e testar este subconjunto funcional do Calc, sem declarar a evolução matemática completa concluída.

## Arquivos e testes

`src/std/calc/{calc_module.*,calc_functions.def,core/}`, serviço matemático comum em `src/runtime/math/native_math.*`, catálogo de diagnósticos, geração de metadados e tipos CalcNumber/CalcExpression da extensão, `tests/integration/runtime/test_calc_engine.py`, `CMakeLists.txt`, exemplos e `docs/calc/`.

Suíte real Calc: 12 testes passaram, cobrindo os seis resultados obrigatórios (128; 5*x; raízes 2 e 3 com campos estruturados; determinante -2; MDC 6; 5000m) e pipeline com resultado 50. Inclui decimal 0.3 exato, inteiro acima de 2^53, racionais, associatividade, derivadas, integrais, estados de equação, complexos, amostras degeneradas, probabilidade, finanças, reversibilidade de unidades e limites de recursos. Testes da extensão passaram com completion/hover/signature de namespaces e expressões.

Logs, regressão geral e artefatos em `artifacts/native-core-flow-v1/`. Nenhuma chave, modelo ou código-fonte privado foi enviado a serviço externo. O relatório registra a V1 como parcial para impedir que o restante seja confundido com funcionalidade entregue.

## Resultado final desta execução

- Build e link completos: `cmake --build build -j 4`, toolchain Windows existente.
- CTest final: **162/162 passaram**, zero falhas (298,74 s).
- Extensão: compile, lint e suíte completa passaram; 69 arquivos JS/JSON e 67 snippets verificados.
- Runtime instalado: JLScript 3.2.0, mesmo SHA-256 do build; as suítes Flow (16), Calc (12) e Collections V2 (10) passaram novamente usando o executável instalado.
- VSIX 3.2.0 instalado localmente; catálogo, providers e snippets instalados conferidos contra o pacote.
- Backup do executável anterior em `backups/collections-v2-20261114-010851`, dentro da instalação do usuário.
- Recarregue a janela do VS Code para ativar os providers atualizados. Nenhuma publicação externa foi realizada.
- Evidência e hashes: `artifacts/native-core-flow-v1/delivery.json`.
