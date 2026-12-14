# Contratos atuais do nucleo

Estes contratos descrevem o parser e o runtime atuais; nao sao promessas de
paridade do compilador standalone. Veja tambem [DIAGNOSTICO_SRC.md](../../DIAGNOSTICO_SRC.md).

## Variaveis e escopos

`va`, `let` e `ins` sao aliases mutaveis. Todos exigem `nome = expressao`.
Nenhum deles declara uma constante. Redeclaracao no mesmo escopo substitui o
binding; uma declaracao dentro de funcao cria um binding local que pode sombrear
o global. Atribuicao procura o binding mais proximo e falha com JL001 se ausente.

Blocos de condicoes e loops compartilham o escopo da funcao/global; nao criam um
escopo de bloco novo. Catch/capture cria um escopo para o erro. Essa semantica
existente foi preservada. Closures retidas compartilham bindings de atribuicao;
uma redeclaracao cria outro binding e nao reescreve retroativamente o capturado.

## Funcoes e controle de fluxo

Funcoes nomeadas e anonimas usam Function/FunctionNode e o mesmo binder.
Parametros duplicados, obrigatorios apos opcionais, argumentos ausentes,
excedentes e nomes desconhecidos sao erros. Valores padrao sao avaliados a cada
chamada, na ordem dos parametros; podem acessar parametros anteriores.
Nao ha hoisting: a declaracao precisa executar antes da chamada.
Chamadas sincronas aninhadas, incluindo callbacks e parametros padrao, tem limite
de 128 niveis. Exceder o limite produz JL013/RecursionLimitError e permite catch;
o contador e restaurado ao sair, inclusive quando uma chamada falha.

`return`/`retorne` atravessa loops e finally, carregando o valor; sem expressao
retorna null. Uma funcao que termina sem return produz o valor interno sem-retorno.
`break`/`pare` exige loop ou switch na mesma funcao; `continue`/`continuar` exige
loop na mesma funcao. Esses erros sao detectados tambem por `jls lint`.

Switch/escolha seleciona o primeiro caso correspondente, sem fallthrough.
Default/padrao e fallback, independentemente da sua posicao. Apenas um e permitido.
Break encerra a selecao, e nao o loop externo; continue pode seguir ao loop externo.

Condicoes usam a conversao booleana existente de Value. `&&` e `||` tem
curto-circuito. As palavras PT/EN compartilham implementacao; pares de estruturas
como `if/else`, `se/senao`, `try/catch/finally` e `tente/capture/finalmente`
continuam sujeitos a validacao de idioma do parser.

## Async e erros

`async`/`fluxo` agenda uma funcao no AsyncContext. `await`/`aguarda` exige contexto
assincrono e valor assincrono real. O runtime conserva resultados e rejeicoes;
nao transforma toda funcao em thread paralela. Callbacks de `#thread` usam
interpretador isolado e nao herdam automaticamente as variaveis do chamador.

Try/catch/finally e tente/capture/finalmente preservam os erros reais. Finally
executa tambem em return/break/continue e pode substituir o resultado/erro pendente.
Throw/lanca pode lancar valores: catch recebe esse mesmo valor; nao presuma que
uma string lancada tenha a propriedade `.message`. Erros internos do runtime
exponem codigo, mensagem, funcao e campos de contrato quando disponiveis.

## Imports

Imports simples, multiplos e aliases `as/como` usam ModuleRegistry/ModuleResolver.
Repetir o mesmo modulo com o mesmo nome e idempotente; importar sobre uma variavel
ou outro modulo e erro. `#fs` e oficial; `#file` e alias temporario, com um aviso
de obsolescencia por runtime. Nenhuma biblioteca oficial foi removida.

Imports de arquivos compartilham o escopo, sao resolvidos em relacao ao arquivo
importador e executados uma vez. Eles nao aceitam alias. Ciclos sao erros de import;
arquivos ausentes sao erros de arquivo, sem fallback JL010.

## Colecoes e limites

Consulte [listas/objetos](native-collections.md) e [texto](native-strings.md).
Indices sao base zero. Freeze e superficial e afeta a mesma instancia; copiar
e clonar sao superficiais e mutaveis; deepClone copia descendentes de colecoes.
As escritas publicas recusam ciclos. Transformacoes usam snapshots quando
callbacks podem modificar o receptor. Ordenacao por chave e estavel.

Unicode tem limites de bytes, pontos de codigo e grafemas explicitamente distintos.
Nao ha um teto uniforme de memoria/GC para todas as listas legadas. Essa limitacao
de ownership nao foi disfarçada nem substituida por uma refatoracao nesta correcao.
