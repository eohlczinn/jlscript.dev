# Strings nativas da JLScript 3.2.0

O tipo existente `ValueType::STRING` continua armazenando UTF-8 em `std::string`. Os metodos sao imutaveis: sempre retornam um valor; nao modificam a String receptora. Nao e preciso importar uma biblioteca de texto.

```jls
va nome = "   lucas aguiel   "
va limpo = nome.aparar().titulo()
mostrar(limpo) // Lucas Aguiel
mostrar(nome)  // continua com os espacos originais

va arquivo = "foto.png"
se (arquivo.terminaCom(".png")) {
    mostrar("Imagem")
}
```

As condicoes mantem os parenteses exigidos pelo parser atual da JLScript.

## Indices e unidades

- Posicoes em **code points Unicode**, em base **zero**, compartilhada com listas. O indice 0 indica o primeiro code point; 1 indica o segundo. Consulte a [migracao da base um](../migration/zero-based-indices.md) para programas antigos.
- `tamanho` / `length` mede code points, nao bytes nem grafemas visuais: `"ação".length()` retorna 4; `"😀".length()` retorna 1; sequencias com combinantes/ZWJ podem ter varios code points.
- `fatiar(inicio, fim)` / `slice` tem inicio incluso, fim exclusivo. O fim padrao e `tamanho`. `substring` compartilha o mesmo algoritmo. Negativos, fracionarios e limites invalidos geram erro, sem clamp ou inversao silenciosa de limites.
- `caractere` / `charAt` e a leitura `texto[indice]` retornam um code point. `codigo` / `charCodeAt` retorna seu valor Unicode, nao uma unidade UTF-16.
- Atribuicao `texto[indice] = valor` e recusada: atribua o resultado de um metodo a uma variavel.
- `indiceDe` / `ultimoIndiceDe` retornam -1 se ausente. Busca vazia encontra a primeira fronteira (0); a ultima fronteira e `tamanho`.

## Unicode real

O decoder UTF-8 estrito foi compartilhado com BYTES e com a leitura de code points do REPL. Rejeita continuacoes invalidas, overlong, surrogates, sequencias incompletas e valores acima de U+10FFFF. Os metodos rejeitam texto invalido sem substituir ou destruir bytes; o REPL mantem sua politica de substituicao apenas para exibicao/edicao tolerante.

Casing e classificacao usam tabelas **Unicode 16.0.0** verificadas no repositorio. O script local `scripts/generate_unicode_tables.py` regenera a partir do UCD 16 do Python; o executavel nao depende de Python, ICU, Win32 ou locale para essas operacoes. `upper`, `lower`, title mapping e case folding incluem expansoes como `ß -> SS` e `İ -> i + ponto combinante`. O lower implementa o contexto de sigma final grego em tempo linear.

`capitalizar` transforma somente o primeiro code point e preserva o restante. `titulo` capitaliza a primeira letra com case de cada palavra e aplica lower nas restantes; whitespace, hifen ASCII, apostrofo ASCII e apostrofo U+2019 iniciam palavras. Preserva espacos repetidos e pontuacao. Nao implementa segmentacao de palavras UAX #29.

Whitespace usa uma tabela fixa derivada do Unicode 16 do Python, incluindo NBSP, espacos Unicode e separadores C0 U+001C..U+001F. `palavras` elimina tokens vazios entre grupos de whitespace; `removerEspacos` remove todo esse whitespace; `normalizarEspacos` apara e troca grupos por um espaco ASCII.

`eAlfabetico` aceita letras Unicode; `eAlfanumerico` aceita letras e numeros Unicode. Marcas combinantes isoladas nao sao letras. Nao ha normalizacao NFC/NFD/NFKC/NFKD. `igualIgnorandoCaso` usa case folding completo, sem normalizacao: `Straße` e `STRASSE` sao equivalentes; formas canonicas diferentes como `é` e `e + acento` nao sao normalizadas.

`inverter` preserva UTF-8 invertendo code points. **Nao** mantem clusters de grafemas, marcas combinantes ou familias de emoji como uma unidade visual. Essas limitacoes nao devem ser descritas como Unicode completo sem qualificacao.

## Busca, divisao e intervalos

Buscas sao literais e sensiveis a case; nao usam regex. KMP e compartilhado por busca/substituicao/split, evitando pior caso quadratico de prefixos repetidos. `ultimoIndiceDe` considera sobreposicoes; `contar` e `substituirTudo` usam ocorrencias nao sobrepostas. Alvo vazio em count/replace/replaceAll gera erro.

`dividir(separador)` preserva vazios internos e finais. `dividir("")` retorna code points; `dividir()` funciona como `palavras()`. `linhas()` suporta LF, CRLF e CR, preserva vazios internos/finais e retorna [] para texto vazio. Para texto vazio, `split("")` retorna []; `split(",")` retorna [""].

`antesDe` e `depoisDe` retornam o texto original quando o delimitador nao existe. `entre` retorna null se nao encontrar algum dos delimitadores. Delimitadores vazios nessas operacoes geram erro. `removerPrefixo` / `removerSufixo` preservam texto quando ausentes; prefixo/sufixo vazio nao altera nada.

`preencherInicio` / `preencherFim` medem o tamanho final em code points e repetem/truncam o padrao sem cortar UTF-8. O padrao deve ser nao vazio. `truncar` inclui o sufixo no tamanho final; sufixo padrao `...`, truncado se ele proprio ultrapassar o limite. `truncar(0)` retorna texto vazio.

## Validacao e conversao

Formato numerico: sinal ASCII opcional, digitos, ponto opcional e expoente `e/E` opcional com sinal. Pelo menos um digito e obrigatorio; whitespace, virgula decimal, hex, NaN/Infinity e caracteres adicionais nao sao aceitos. Exemplos validos: `10`, `-10`, `10.5`, `.5`, `1.`, `1e10`, `+1.5e-2`.

- `eNumero` valida o formato; `eDecimal` tambem exige ponto. `eInteiro` aceita somente `[+-]?[0-9]+`. Validadores de formato nao prometem que todo numero muito grande caiba em Number.
- `paraInt` exige o texto inteiro e garante o intervalo exato de Number/double: +/- 9007199254740991. O resultado e Number com valor inteiro, nao um tipo Int novo.
- `paraFloat` usa `from_chars`, independente de locale, e exige resultado finito representavel; overflow/underflow nao e silencioso.
- `paraBool` aceita somente true/false/verdadeiro/falso, ignorando case e sem whitespace. Nao usa a regra "qualquer texto nao vazio e true".
- `eMaiusculo` e `eMinusculo` exigem ao menos um caractere com case e verificam todos esses caracteres; numeros/pontuacao nao contam como case. Todos os predicados retornam false para texto vazio.

Os builtins globais `str`, `int`, `float` e `bool` mantem os contratos anteriores por compatibilidade. Os novos metodos de conversao de String sao estritos; nao usam a conversao parcial de `stoi` dos builtins legados.

## Formatacao e escapes

`formatar` / `format` aceita de 0 a 256 argumentos posicionais e substitui `{}` sequenciais. A quantidade deve corresponder exatamente. `{{` e `}}` produzem chaves literais; chaves sem par geram StringFormatError. Campos nomeados ou indexados como `{nome}` / `{0}` sao texto literal, nao acesso a variaveis ou eval.

Argumentos: String, Number finito, Bool, null ou duracao. List, Object, Function, Module e recursos nativos nao sao convertidos magicamente. Formatar nao executa codigo e nao usa varargs/printf.

`escapar` / `desescapar` sao escapes de literal JLScript: `\n`, `\r`, `\t`, `\\`, `\"`, `\'`, e tambem `\b`, `\f`, `\0`. Nao sao escape HTML, URL ou SQL. `desescapar` rejeita escape desconhecido/incompleto. O lexer compartilha o decoder, mas preserva o comportamento legado de manter apenas o caractere de escapes de fonte desconhecidos.

Literais `"""..."""` e tres apostrofos suportam varias linhas e aspas internas. Newlines do conteudo sao preservadas; nao ha dedent/trim automatico. O limite do lexer e 1 MiB por literal, inclusive apos processar escapes. Exemplo:

```jls
va codigo = """va nome = "Lucas"
mostrar(nome)"""
mostrar(codigo.linhas().tamanho()) // 2
```

## Listas, ownership e limites

`dividir`, `palavras`, `linhas`, `bytes` e `unicode` retornam List real, com os metodos de collections. `bytes` / `toBytes` retorna List<Number> com bytes UTF-8 0..255; nao e o tipo BYTES de `file.readBytes`. `unicode` / `codePoints` retorna os escalares Unicode.

Listas produzidas por String possuem ownership explicito retido em Value; copias de Value conservam o armazenamento, que e liberado ao sair a ultima referencia. A fabrica legada borrowed de List foi preservada, evitando dupla liberacao no JsonDocument. Isso nao e um GC para List/Object legados, nem elimina ciclos arbitrarios envolvendo closures.

Limites fixos:

- Entrada e resultado por metodo: 8 MiB.
- Soma dos argumentos String por chamada: 16 MiB, fiscalizada durante a avaliacao, antes de acumular todos na chamada.
- Listas produzidas: 65536 itens.
- Format: 256 argumentos; aridade verificada antes de avaliar argumentos.
- Indices seguem a validacao compartilhada de collections; quantidades de expansao sao inteiros nao negativos e limitados.

Erros usam diagnosticos JL013 para argumentos/indices/tamanhos/formato e JL004 para tipos/conversoes/codificacao. Categorias: StringIndexError, StringValueError, StringTypeError, StringFormatError, StringConversionError, StringSizeError e StringEncodingError. Metodo desconhecido usa JL009.

A apresentacao historica de List em `mostrar` continua sem aspas em elementos texto. Use `json.stringify(lista)` se precisar de uma representacao JSON com aspas; o retorno dos metodos continua sendo List<String> real.

## Catalogo

O contrato central esta em `src/runtime/text/string_methods.def`, consumido pelo registry existente de Value/collections, pelo gerador de metadata e pelo REPL. PT e EN usam a mesma operacao C++; substring e um nome comum aos dois idiomas.

| PT-BR | EN | Parametros | Aridade | Retorno |
|---|---|---|---|---|
| `tamanho` | `length` | `` | 0..0 | number |
| `vazio` | `empty` | `` | 0..0 | boolean |
| `maiusculo` | `upper` | `` | 0..0 | string |
| `minusculo` | `lower` | `` | 0..0 | string |
| `capitalizar` | `capitalize` | `` | 0..0 | string |
| `titulo` | `title` | `` | 0..0 | string |
| `aparar` | `trim` | `` | 0..0 | string |
| `apararInicio` | `trimStart` | `` | 0..0 | string |
| `apararFim` | `trimEnd` | `` | 0..0 | string |
| `contem` | `contains` | `valor` | 1..1 | boolean |
| `comecaCom` | `startsWith` | `valor` | 1..1 | boolean |
| `terminaCom` | `endsWith` | `valor` | 1..1 | boolean |
| `indiceDe` | `indexOf` | `valor` | 1..1 | number |
| `ultimoIndiceDe` | `lastIndexOf` | `valor` | 1..1 | number |
| `contar` | `count` | `valor` | 1..1 | number |
| `substituir` | `replace` | `valor,novoValor` | 2..2 | string |
| `substituirTudo` | `replaceAll` | `valor,novoValor` | 2..2 | string |
| `dividir` | `split` | `separador` | 0..1 | list<string> |
| `fatiar` | `slice` | `inicio,fim` | 1..2 | string |
| `substring` | `substring` | `inicio,fim` | 1..2 | string |
| `caractere` | `charAt` | `indice` | 1..1 | string |
| `codigo` | `charCodeAt` | `indice` | 1..1 | number |
| `repetir` | `repeat` | `vezes` | 1..1 | string |
| `preencherInicio` | `padStart` | `tamanho,preenchimento` | 2..2 | string |
| `preencherFim` | `padEnd` | `tamanho,preenchimento` | 2..2 | string |
| `removerPrefixo` | `removePrefix` | `prefixo` | 1..1 | string |
| `removerSufixo` | `removeSuffix` | `sufixo` | 1..1 | string |
| `inverter` | `reverse` | `` | 0..0 | string |
| `palavras` | `words` | `` | 0..0 | list<string> |
| `linhas` | `lines` | `` | 0..0 | list<string> |
| `igualIgnorandoCaso` | `equalsIgnoreCase` | `outro` | 1..1 | boolean |
| `antesDe` | `before` | `valor` | 1..1 | string |
| `depoisDe` | `after` | `valor` | 1..1 | string |
| `entre` | `between` | `inicio,fim` | 2..2 | string / null |
| `truncar` | `truncate` | `tamanho,sufixo` | 1..2 | string |
| `normalizarEspacos` | `normalizeSpaces` | `` | 0..0 | string |
| `removerEspacos` | `removeSpaces` | `` | 0..0 | string |
| `copiar` | `copy` | `` | 0..0 | string |
| `eNumero` | `isNumeric` | `` | 0..0 | boolean |
| `eInteiro` | `isInteger` | `` | 0..0 | boolean |
| `eDecimal` | `isDecimal` | `` | 0..0 | boolean |
| `eAlfabetico` | `isAlpha` | `` | 0..0 | boolean |
| `eAlfanumerico` | `isAlphanumeric` | `` | 0..0 | boolean |
| `eEspaco` | `isWhitespace` | `` | 0..0 | boolean |
| `eMaiusculo` | `isUpper` | `` | 0..0 | boolean |
| `eMinusculo` | `isLower` | `` | 0..0 | boolean |
| `paraInt` | `toInt` | `` | 0..0 | number |
| `paraFloat` | `toFloat` | `` | 0..0 | number |
| `paraBool` | `toBool` | `` | 0..0 | boolean |
| `formatar` | `format` | `valores...` | 0..256 | string |
| `escapar` | `escape` | `` | 0..0 | string |
| `desescapar` | `unescape` | `` | 0..0 | string |
| `bytes` | `toBytes` | `` | 0..0 | list<number> |
| `unicode` | `codePoints` | `` | 0..0 | list<number> |

## Ferramentas e validacao

O VS Code sugere metodos PT/EN, mostra documentacao/assinaturas e infere String, Bool, Number e List<String>/List<Number>. A leitura de um elemento de split/words/lines preserva o tipo String no modelo. Strings multilinha sao um token e nao geram variaveis ficticias para o texto interno. No JLShell, Tab completa nomes de metodos, preservando o comportamento existente de inserir os parenteses quando desejado.

Execute `python -X utf8 tests_oficioal/integration/runtime/test_strings.py` ou `ctest --test-dir build -R runtime_strings_integration --output-on-failure`. Os testes executam todos os 107 nomes em .jls, Unicode, entradas invalidas de arquivos reais, conversoes, format/escape, limites e build standalone.

O runtime interpretado suporta os 54 metodos. **O backend standalone de `jls build` ainda nao traduz chamadas desses metodos**, e rejeita a compilacao sem produzir executavel incompleto. Seus literais de texto, incluindo UTF-8, varias linhas e NUL, foram corrigidos e testados no executavel gerado. Nao se deve afirmar paridade completa de native build.

Exemplo util: `examples/strings/native_strings.jls`.
