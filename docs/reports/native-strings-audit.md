# Relatorio de implementacao — Strings nativas JLScript 3.2.0

Data: 31/10/2026 (America/Sao_Paulo). Projeto: D:/JLScripter. Nenhum commit, push, publicacao, deploy ou envio de fonte para provedor externo nesta tarefa.

## Estado inicial verificado

| Estado | Recurso anterior |
|---|---|
| ✓ | ValueType::STRING em std::string, literais, concatenacao, igualdade, impressao, conversoes globais e JSON |
| ✓ | Decoder UTF-8 estrito em BYTES e navegacao Unicode tolerante no REPL |
| ✓ | Registry central de collections reutilizavel e geracao de metadata para REPL/VS Code |
| ◐ | Conversoes globais int/float: contratos legados parciais, nao equivalentes a conversoes estritas de String |
| ◐ | Escapes de literais: seis escapes comuns, limite de tamanho que podia ser pulado por escapes, sem delimitador triplo |
| ◐ | Backend C++: escalares String, mas literal com newline produzia C++ invalido e NUL nao tinha tamanho explicito |
| ○ | Todos os 54 metodos String solicitados como texto.metodo(), aliases, typed completion e hover |

O baseline foi executado em .jls. `"abc".tamanho()` falhava com "Metodo tamanho nao existe". `str(123)`, `int("123")` e `float("10.5")` ja funcionavam e foram preservados. Logs em artifacts/strings/baseline*.

A analise incluiu Value, List/Object, Builtins, NativeMethods, Interpreter/expressions/functions, Parser/AST, Lexer/Scanner, conversoes, JSON, UTF-8, REPL/completion, modelo e gerador da extensao, CMake, compilador standalone e testes existentes. Nao foi criada uma representacao alternativa de String.

## Contagem final

| Medida | Quantidade |
|---|---:|
| Metodos publicos String existentes antes | 0 |
| Metodos canonicos solicitados, agora implementados | **54** |
| Nomes EN disponiveis | **54** |
| Aliases EN adicionais distintos | **53** |
| Nomes publicos unicos | **107** |
| Metodos String anteriores corrigidos | 0 (nao existiam) |
| Metodos do runtime parciais/ausentes dentre os 54 | **0** |

`substring` e o mesmo nome em ambos os idiomas; por isso 54 + 54 resulta em 107 nomes unicos. Os outros 53 pares selecionam a mesma operacao C++. Nao sao implementacoes PT e EN separadas.

## Status por metodo (runtime interpretado)

✓ significa compilado, executado em .jls real, argumentos/retorno/erros verificados, alias executado, metadata sincronizada e teste aprovado.

| Status | PT-BR | EN |
|---|---|---|
| ✓ | `tamanho` | `length` |
| ✓ | `vazio` | `empty` |
| ✓ | `maiusculo` | `upper` |
| ✓ | `minusculo` | `lower` |
| ✓ | `capitalizar` | `capitalize` |
| ✓ | `titulo` | `title` |
| ✓ | `aparar` | `trim` |
| ✓ | `apararInicio` | `trimStart` |
| ✓ | `apararFim` | `trimEnd` |
| ✓ | `contem` | `contains` |
| ✓ | `comecaCom` | `startsWith` |
| ✓ | `terminaCom` | `endsWith` |
| ✓ | `indiceDe` | `indexOf` |
| ✓ | `ultimoIndiceDe` | `lastIndexOf` |
| ✓ | `contar` | `count` |
| ✓ | `substituir` | `replace` |
| ✓ | `substituirTudo` | `replaceAll` |
| ✓ | `dividir` | `split` |
| ✓ | `fatiar` | `slice` |
| ✓ | `substring` | `substring` |
| ✓ | `caractere` | `charAt` |
| ✓ | `codigo` | `charCodeAt` |
| ✓ | `repetir` | `repeat` |
| ✓ | `preencherInicio` | `padStart` |
| ✓ | `preencherFim` | `padEnd` |
| ✓ | `removerPrefixo` | `removePrefix` |
| ✓ | `removerSufixo` | `removeSuffix` |
| ✓ | `inverter` | `reverse` |
| ✓ | `palavras` | `words` |
| ✓ | `linhas` | `lines` |
| ✓ | `igualIgnorandoCaso` | `equalsIgnoreCase` |
| ✓ | `antesDe` | `before` |
| ✓ | `depoisDe` | `after` |
| ✓ | `entre` | `between` |
| ✓ | `truncar` | `truncate` |
| ✓ | `normalizarEspacos` | `normalizeSpaces` |
| ✓ | `removerEspacos` | `removeSpaces` |
| ✓ | `copiar` | `copy` |
| ✓ | `eNumero` | `isNumeric` |
| ✓ | `eInteiro` | `isInteger` |
| ✓ | `eDecimal` | `isDecimal` |
| ✓ | `eAlfabetico` | `isAlpha` |
| ✓ | `eAlfanumerico` | `isAlphanumeric` |
| ✓ | `eEspaco` | `isWhitespace` |
| ✓ | `eMaiusculo` | `isUpper` |
| ✓ | `eMinusculo` | `isLower` |
| ✓ | `paraInt` | `toInt` |
| ✓ | `paraFloat` | `toFloat` |
| ✓ | `paraBool` | `toBool` |
| ✓ | `formatar` | `format` |
| ✓ | `escapar` | `escape` |
| ✓ | `desescapar` | `unescape` |
| ✓ | `bytes` | `toBytes` |
| ✓ | `unicode` | `codePoints` |

## Arquitetura e integracao

- ValueType::STRING continua em std::string UTF-8 e com semantica imutavel. Metodos retornam valores novos.
- O registry atual de Value/collections foi estendido com receptor STRING e usa string_methods.def como fonte central de nomes, aliases, aridade, retorno, mutabilidade e docs. O namespace Collections foi preservado, sem duplicar a infraestrutura.
- NativeMethods faz a resolucao, verifica aridade antes de avaliar argumentos e encaminha para NativeText. A avaliacao reutiliza o Interpreter e possui orcamento agregado para String.
- O core de texto fica em runtime/text: decoder UTF-8, tabelas Unicode, operacoes e escapes. Nao depende de Win32 ou locale para classificar, converter ou alterar case.
- O decoder estrito foi extraido da infraestrutura BYTES e compartilhado com o REPL; a navegacao de grafemas para exibicao do REPL foi mantida.
- Listas retornadas por split/words/lines/bytes/unicode usam ownership explicito em Value. Copias de Value retêm a lista; a ultima referencia a libera. A fabrica legacy borrowed foi preservada para nao causar dupla liberacao no JsonDocument.
- Parser/AST existentes continuam processando StringNode/MethodCallNode/IndexNode. O lexer ganhou delimitadores triplos; o reader de blocos do REPL utiliza o mesmo lexer oficial. Nao foi criada uma segunda gramatica de execucao.
- O autocomplete nativo consulta o mesmo registry; o VS Code consome metadata gerada, com docs, assinaturas, aliases e inferencia de String, Number, Bool, List<String> e List<Number>.
- Tokenizer tolerante, TextMate, bracket matching e coloring do REPL foram sincronizados para literais triplos.
- CMake incorporou os novos .cpp pelo mecanismo existente e acompanha o arquivo .def como dependencia. Nenhuma dependencia externa nova foi adicionada.

## Corretude, Unicode e seguranca

- UTF-8 e validado estritamente. Tamanho, charAt, codigo, slice e reverse trabalham em code points, preservando sequencias multibyte.
- Tabelas fixas Unicode 16.0.0 incluem upper/lower/title mapping completo por scalar, expansoes e case folding. Lower aplica o contexto de sigma final em tempo linear.
- Classificacao Unicode e locale-independent. Whitespace inclui NBSP, espacos Unicode e separadores C0 definidos pela tabela local do Python/UCD 16.
- Busca, count, replace e split compartilham KMP; casos de prefixos repetitivos foram executados em .jls.
- Inteiros sao validados por formato e limite exato de Number; float usa from_chars com parse integral e resultado finito; bool aceita somente true/false/verdadeiro/falso ignorando case.
- Format suporta {} sequencial, {{ e }} literais, argumentos simples e correspondencia exata. Campos nomeados/indexados permanecem texto literal; nao existe eval.
- Escape/unescape compartilham o decoder de escapes do lexer; sao escapes da linguagem, nao HTML/URL/SQL.
- Entrada/saida por metodo: 8 MiB; argumentos texto agregados: 16 MiB durante a avaliacao; listas produzidas: 65536 itens; format: 256 argumentos. Erros sao controlados antes de expansoes absurdas.
- Strings sao imutaveis inclusive por indice. Indices mantêm base 1, com 0 alias do primeiro, alinhados a collections; fim de slice e exclusivo.

## Bugs e lacunas corrigidos

1. Metodos String nao eram resolvidos pelo runtime nem conhecidos pelo editor.
2. Metodos que precisassem contar/cortar bytes nao tinham uma unidade Unicode central apropriada; decoder existente foi reutilizado em vez de fazer reverse de bytes.
3. O caminho de escapes do lexer saltava a verificacao de 1 MiB. O limite agora e testado com um literal real de escapes acima do limite.
4. Literais triplos eram interpretados como tokens adjacentes; agora constituem uma String multiline e nao contaminam simbolos/brackets do editor.
5. Geracao C++ nao escapava newlines/controle nem preservava NUL. Agora usa octais de largura fixa e construtor std::string com tamanho explicito; um executavel nativo real verifica UTF-8, newline e NUL.
6. Metadata baseada em objetos JavaScript podia confundir Object.prototype.toString/constructor com membros nativos. Registro e resolucao passaram a consultar propriedades proprias.
7. Inferencia de listas produzidas por texto nao conservava o tipo do elemento; agora split()[indice] conserva String.
8. Acumular argumentos de format podia copiar muitos textos grandes antes de verificar o resultado. O limite agregado foi colocado na avaliacao de argumentos.
9. As novas listas de texto nao poderiam simplesmente aumentar o modelo legado de alocacao sem dono; receberam ownership retido e teste de liberacao via weak_ptr.

O primeiro build tambem encontrou um aviso tratado como erro de code point potencialmente nao inicializado no decoder novo. A leitura agora verifica o resultado e inicializa o scalar; nenhuma protecao do compilador foi desativada.

A primeira suite completa aprovou 132/133 e encontrou uma falha transitoria de leitura de controles em ui_v2_native_window. A reexecucao sem mudar o renderer passou. O harness lia a arvore uma unica vez; passou a esperar, por ate 5 segundos, o mesmo estado completo de textos/controles/dimensoes exigido nas assercoes originais, preservando todas as verificacoes. A suite completa foi repetida: 133/133.

Snapshots de metadata ficaram desatualizados durante a iteracao; foram regenerados a partir do fonte e a suite da extensao foi repetida com sucesso.

## Testes criados e executados

- contracts.jls: **107 nomes publicos** executados (PT/EN e substring comum), com retorno comparado por JSON.
- errors.jls: **200 cenarios de erro** capturados em JLScript, incluindo aridade de todos os nomes, tipos, vazios, indices, conversoes, formato, expansoes, limite agregado e escrita em String.
- semantics.jls: imutabilidade, chaining com collections, indices, buscas sobrepostas, count/replace nao sobrepostos, splits, linhas, case, whitespace, formatos, escapes, vazios e lifetime ao retornar listas.
- test_strings.py: **6 testes de integracao** com processos reais, incluindo arquivos UTF-8 invalidos, amostras portugues/japones/emoji/ZWJ/combinantes, referencia Unicode do Python/UCD 16, limites de memoria, busca repetitiva, literal acima de 1 MiB e backend standalone.
- Referencia Unicode: upper/lower/title/casefold cobrem os scalars cujos mapeamentos mudam; nao houve download de dados.
- Escopo/lifetime C++: teste de ultima referencia de lista produzida, preservacao por copia de Value e liberacao observada com weak_ptr.
- JLShell/ConPTY: **4 testes**, incluindo Tab real para aparar, maiusculo e trimStart, mais regressao de variaveis/imports/collections.
- Extensao: contratos e aliases, typed completion, hover, assinatura, List<String>, indexacao, multiline e rejeicao de membros herdados ficticios.

Resultados finais:

| Verificacao | Resultado |
|---|---|
| Build, link e jls --version | ✓ JLScript 3.2.0 |
| CTest completo (segunda rodada) | **✓ 133/133; 0 falhas; 194,67 s** |
| CTest de entrega apos sincronizar catalogo | **✓ 4/4** (Strings, collections, ConPTY e lifetime) |
| npm run compile / npm test | ✓ |
| Snapshot Unicode --check | ✓ |
| VSIX local | ✓ gerado e conferido, sem publicacao |
| Executavel instalado | ✓ testes reais de String e exemplo executados |

Os testes foram executados sem depender de internet externa: integracoes HTTP usam fixtures locais/loopback, verificacao automatica de update foi desativada e clientes Python de regressao receberam um bloqueio de DNS/conexoes externas. Nenhuma chave pessoal foi usada. Nao houve envio de codigo-fonte nem publicacao externa nesta tarefa.

## Build e localizacao

Toolchain Windows existente: C:/msys64/ucrt64/bin/c++.exe + Ninja; C++17. Compilacao em blocos, preservando os warnings como erros configurados.

```powershell
C:/msys64/ucrt64/bin/cmake.exe --build build --target jls -j 3
C:/msys64/ucrt64/bin/cmake.exe --build build -j 3
C:/msys64/ucrt64/bin/ctest.exe --test-dir build --output-on-failure --timeout 90 -j 1
python -X utf8 -B tests/integration/runtime/test_strings.py
```

- Build: D:/JLScripter/build/jls.exe.
- Desenvolvimento: D:/JLScripter/bin/jls.exe.
- Instalado: C:/Users/WIN 10 PRO/AppData/Local/Programs/JLScript/bin/jls.exe.
- VSIX local: D:/JLScripter/vscode-extension/dist/jlscripter-3.2.0.vsix.
- Os executaveis anteriores foram preservados com nome pre-strings; sessoes antigas nao foram encerradas.
- Logs e hashes em artifacts/strings/. A nova sessao do JLShell e o reload do VS Code carregam a nova build/catalogo.

## Exemplo util e saida real

examples/strings/native_strings.jls limpa um nome, interpreta comando, divide CSV simples, valida/converte numero, manipula extensao de arquivo e conta linhas de codigo.

```text
Usuário: Lucas Aguiel
Comando: jls build app.jls
Cadastro: Lucas / Brasilia
Total: 200
Arquivo PDF: relatorio.final
Código: 2 linhas
Unicode: 5 caracteres
```

## Limites e status de native build

| Area | Status |
|---|---|
| 54 metodos no runtime interpretado | ✓ |
| REPL e VS Code | ✓ |
| Literais UTF-8/multiline/NUL em executavel standalone | ✓ |
| Traducao dos metodos String por jls build | **◐ nao implementada; compilacao recusada sem exe incompleto** |

- Unidades sao code points, nao grafemas; NFC/NFD e segmentacao completa UAX #29 nao foram implementadas.
- Regras de case sao padrao Unicode, sem tailoring de idiomas/locale. Title tem os separadores documentados, nao um algoritmo universal de nomes humanos.
- Number permanece double; paraInt protege a faixa inteira exata. Nenhum tipo Int/Float separado foi criado.
- List/Object legados continuam com suas limitacoes de ownership e ciclos. Apenas novas listas produzidas por String receberam retencao explicita; nao foi introduzido GC.
- A representacao interna de Value ganhou retencao de List. Consumidores C++ dessa estrutura precisam recompilar; os modulos do projeto foram recompilados, e os testes reais de providers C/SQLite/PostgreSQL passaram.
- O display historico de List preserva texto sem aspas; json.stringify fornece a representacao JSON com aspas.
- Regex, filesystem, HTTP, processos e outros recursos fora do core de texto nao foram adicionados.

## Arquivos criados

- `src/runtime/text/utf8.hpp`
- `src/runtime/text/string_methods.hpp`
- `src/runtime/text/string_methods.def`
- `src/runtime/text/string_internal.hpp`
- `src/runtime/text/string_core.cpp`
- `src/runtime/text/string_methods.cpp`
- `src/runtime/text/string_operations.cpp`
- `src/runtime/text/string_escape.hpp`
- `src/runtime/text/unicode_data.hpp`
- `scripts/generate_unicode_tables.py`
- `tests/e2e/runtime/strings/contracts.jls`
- `tests/e2e/runtime/strings/semantics.jls`
- `tests/e2e/runtime/strings/errors.jls`
- `tests/integration/runtime/test_strings.py`
- `examples/strings/native_strings.jls`
- `docs/language/native-strings.md`
- `docs/reports/native-strings-audit.md`

## Arquivos modificados

- `CMakeLists.txt`
- `src/runtime/core/value.hpp`
- `src/runtime/core/value.cpp`
- `src/runtime/core/byte_buffer.cpp`
- `src/runtime/collections/collection_methods.hpp`
- `src/runtime/collections/collection_methods.cpp`
- `src/runtime/collections/collection_internal.hpp`
- `src/runtime/interpreter/interpreter.hpp`
- `src/runtime/interpreter/functions.cpp`
- `src/runtime/interpreter/native_methods.cpp`
- `src/runtime/interpreter/completion.cpp`
- `src/frontend/lexer/lexer.cpp`
- `src/frontend/lexer/literals.cpp`
- `src/compiler/cpp_generator.cpp`
- `src/application/cli/repl/line_buffer.cpp`
- `src/application/cli/repl/bracket_matcher.cpp`
- `src/application/cli/repl/syntax_highlight.cpp`
- `vscode-extension/scripts/generate-library-metadata.js`
- `vscode-extension/generated/library-metadata.json`
- `src/tooling/language/generated/native_completion.hpp`
- `vscode-extension/language/model/resolution.js`
- `vscode-extension/language/model/tokenizer.js`
- `vscode-extension/syntaxes/jls.tmLanguage.json`
- `vscode-extension/tests/model.test.js`
- `vscode-extension/tests/metadata.test.js`
- `vscode-extension/tests/contextual-language.test.js`
- `tests/unit/repl_editor_test.cpp`
- `tests/unit/scope_lifetime_test.cpp`
- `tests/integration/runtime/test_completion_windows.py`
- `tests/helpers/run_ui_v2_window.ps1`

Contratos completos, limites e exemplos adicionais: docs/language/native-strings.md. O checkout ja continha alteracoes de outras tarefas; a lista acima descreve somente esta implementacao.
