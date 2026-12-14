# Contrato de gramática da Fase 1 (subconjunto auditado)

Este recorte descreve o parser existente; não é uma gramática executável e não substitui o Lexer ou Parser. A produção atom deixa fora as formas contextuais que não foram auditadas aqui. EBNF: [item] é opcional, {item} é repetição, | é alternativa; literais aparecem entre aspas.

~~~ebnf
expression      = assignment ;
assignment      = pipeline [ "=" assignment ] ;
pipeline        = logicalOr { ">>" call } ;
logicalOr       = logicalAnd { ("||" | "ou" in condition) logicalAnd } ;
logicalAnd      = equality { ("&&" | "e" in condition) equality } ;
equality        = comparison { ("==" | "!=") comparison } [ "?" in condition ] ;
comparison      = shift { (">" | "<" | ">=" | "<=") shift } ;
shift           = term { ("<<<" | ">>>") term } ;
term            = factor { ("+" | "-") factor } ;
factor          = suffix { ("*" | "/" | "%") suffix } ;
suffix          = unary [ duration-unit | attached-style-unit ] ;
unary           = ("!" | "-") unary | call ;
call            = atom { arguments | "." identifier [ arguments ] | "[" expression "]" } ;
arguments       = "(" [ expression { "," expression } ] ")" ;
atom            = number | string | identifier | "(" expression ")" | arrow ;
arrow           = "(" [ identifier { "," identifier } ] ")" "->" expression ;
extract         = ("va" | "let" | "ins") pattern "<<" expression { "<<" identifier } ;
pattern         = "{" names "}" | "[" names "]" ;
names           = identifier { "," identifier } ;
~~~

As produções call/arguments/atom são deliberadamente um subconjunto (não enumeram argumentos nomeados, literais adicionais, métodos especiais, await contextual, nem todas as expressões admitidas). Repetições binárias associam à esquerda. Atribuição associa à direita e exige variável, propriedade ou índice no destino. Parênteses mudam o agrupamento. O Lexer distingue >>> de >> e <<< de << antes do Parser. O % anexo pode ser unidade visual; use espaços no operador aritmético.

- **Pipeline:** entrada mais forte que >> inclui ||. Depois de >> o Parser limita as formas do alvo a identificador, chamada, membro, método, função expressão ou índice. Uma única etapa pode ficar na linha da entrada ou em uma nova linha. Em cadeias cada >> fica em linha posterior à entrada, em linha distinta e na mesma coluna. O AST mantém a entrada e a lista ordenada de etapas. Sintaxe válida não garante alvo chamável no runtime.
- **Extração:** << é sintaxe de declaração, não expressão binária. O primeiro << introduz a fonte; cada << adicional seleciona uma propriedade simples dessa fonte. Nomes do padrão são distintos, sem aliases ou aninhamento. Em cadeia, cada << fica em linha distinta depois do padrão e na mesma coluna. Limites atuais: 4096 nomes e 256 propriedades adicionais.
- **Arrow:** o Parser reconhece apenas a forma parentetizada desse recorte, com nomes simples (inclusive nenhum parâmetro); o corpo é uma expressão retornada implicitamente. Não se confunde com grupo parentetizado seguido de operador binário.
- **Marcador ?:** não é ternário, não é coalescência e não altera o valor lógico. Válido no contexto de condição, depois de igualdade/comparação com próximo token ), ;, &&, ||, e ou ou. O contexto não se propaga automaticamente a listas, objetos, argumentos de chamada ou corpo de arrow. Fora do contexto, o marcador é erro.

Fontes: src/frontend/lexer/operators.cpp; src/frontend/parser/{expressions,declarations,calls,primary,statements}.cpp; o formato observado de AST/tokens é o serializador de src/tooling/language/inspector_ast.cpp.

Conformidade: tests_oficioal/integration/runtime/test_phase1_grammar_contract.py roda o Inspector real e o runtime selecionado por JLS_EXECUTABLE. Verifica AST, diagnósticos, lexical longest match e resultados determinísticos de um conjunto gerado. Não infere compatibilidade com Bytecode, C++, WASM ou IntelliSense e não promete que textos não enumerados sejam inválidos.
