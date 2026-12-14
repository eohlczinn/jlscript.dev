# Diagnostico do nucleo JLScript

Data: 12/11/2026. Checkout: `D:\JLScripter`. Versao de trabalho: 3.2.0.

## Resumo e alcance

- Inventario estrutural de **404 arquivos**: 201 `.cpp`, 198 `.hpp` e cinco `.def`.
  Os 201 arquivos C++ estao presentes na base real de compilacao do CMake.
- Auditoria de **147 contratos nativos**, com **293 nomes publicos distintos por
  tipo**: listas 55/110, objetos 37/74 e strings 55/109 (operacoes/nomes PT-EN).
  Sem colisao de nomes por receptor; todas as operacoes possuem dispatch real.
- **12 grupos de inconsistencias confirmados e tratados**, detalhados na tabela:
  runtime/parser/imports, contratos, cobertura e metadados. **14 arquivos de
  source alterados**, incluindo o snapshot gerado; sem nova unidade C++.
- **Tres limitacoes estruturais pendentes/documentadas:** source spans universais,
  ownership/orcamento uniforme de memoria e paridade do backend standalone.
  A unidade Unicode em pontos de codigo e um contrato preservado, nao bug pendente.
- Leitura dirigida do lexer/tokens, parser/AST, Scope/Function/Value,
  interpretador, imports/registro, colecoes, Unicode, diagnosticos e backends.
  Inventariar todos os arquivos nao equivale a provar todas as combinacoes de
  comportamento de cada biblioteca; as correcoes e evidencias estao delimitadas abaixo.
- O fluxo existente foi mantido: Lexer → Parser/AST → Interpreter → Scope/Value,
  Collections/NativeText e ModuleRegistry. Nenhuma biblioteca oficial foi removida.
- Backup anterior das fontes e hashes em
  `artifacts/core-consistency-2026-11-12/baseline-source.zip` e `baseline-source.json`.
  As alteracoes anteriores do usuario no Git foram preservadas.

**Concluido:** build e link estritos passaram; a rodada final executou **146/146
testes CTest, zero falhas**, em 374,70 s. O runtime e o VSIX locais foram atualizados
e conferidos contra o build/pacote. Nenhuma regressao conhecida ficou sem registro.

## Comportamento anterior registrado

`baseline-corrected-tests.log` registra 24 testes, com 31 falhas de assercao/subcasos
antes das correcoes. Entre os comportamentos reproduzidos:

- `[10,20,30][0]` e `[10,20,30][1]` retornavam ambos 10; buscas e callbacks usavam
  base um; uma posicao igual ao tamanho ainda lia o ultimo elemento.
- `break` e `continue` isolados encerravam o processo com uma excecao C++ nao
  tratada. Return fora de funcao podia cair em JL010. `jls lint` aceitava varios
  desses casos sem detectar a falha.
- Default anterior a um case correspondente executava indevidamente; break de
  um switch escapava para o loop externo.
- Imports repetidos de `#math` falhavam; `#system` podia sobrescrever uma variavel
  homonima; ciclos de fontes chegavam ao fallback JL010.
- Erros de indices expunham a funcao generica `collections` ou `string`.
- Uma chamada recursiva de 10.000 niveis terminou com **3221225725 / 0xC00000FD**,
  sem stdout/stderr. Registro separado: `recursion-before.json`.

## Correcoes e validacao de cada problema

| Problema / causa | Arquivos e solucao | Compatibilidade | Evidencia |
| --- | --- | --- | --- |
| Indices 0 e 1 eram aliases no helper compartilhado | `runtime/collections/collection_methods.cpp/.hpp`: posicao e o inteiro informado; leitura/escrita exige `< tamanho`; insercao/fim exclusivo aceita `== tamanho` | Mudanca intencional para base zero; nomes, rejeicao de negativos/fracionarios e fim exclusivo mantidos | `test_core_consistency.py`: get/colchetes, mutacao, fronteiras, intervalos e entradas invalidas |
| Buscas e callbacks ainda retornavam base um | `runtime/collections/list_methods.cpp`: indexOf, lastIndexOf, findIndex, map/filter/reduce/forEach/sortBy/groupBy usam o indice base zero do snapshot | Callback `(valor,indice,lista)` e reduce mantidos; somente a base muda; -1 permanece ausencia | Suites de collections e indices de callbacks/mutacao no teste do nucleo |
| Buscas de texto e fronteiras vazias usavam base um | `runtime/text/string_operations.cpp`: resultado convertido de byte para ponto de codigo sem +1; busca vazia retorna 0 ou tamanho | UTF-8 e unidade Unicode preservados; slice/substring/charAt reutilizam o mesmo helper de indices | Suite strings e casos com acentos, combinantes, emoji ZWJ, bytes e code points |
| Controle de fluxo invalido escapava como excecao C++ | `frontend/parser/parser.hpp`, `declarations.cpp`, `statements.cpp`: contexto RAII de funcao/loop/switch, restaurado ao sair; funcoes aninhadas nao herdam loops externos | Codigos invalidos agora falham com JL003 em run/lint; comandos validos e aliases preservados | Testes run/lint de break/continue/return invalidos e positivos de loops/finally/closures |
| Default executava antes de procurar cases e podia repetir | `runtime/interpreter/control_flow.cpp`: default e fallback; parser rejeita segundo default | Mantida selecao do primeiro case sem fallthrough | Casos PT/EN com default antes do case; default repetido |
| Break de switch encerrava loop externo | `control_flow.cpp`: switch consome seu BreakException; continue ainda segue ao loop externo | Correcao do destino do break; return/finally continuam propagando | Switch dentro de for, break e continue, com saida exata |
| Imports repetidos e colisoes inconsistentes | `runtime/interpreter/imports.cpp`: repetir o mesmo modulo e binding e idempotente; outras colisoes sao JL008, inclusive system | `#fs` oficial; `#file` preservado com aviso uma vez; alias de arquivo nativo mantido | Arquivo real lido/escrito por fs/file/aliases; import repetido e colisao com variavel |
| Ciclos/arquivos importados usavam excecoes genericas e path.string | `imports.cpp`: JL008 para ciclo/contrato, JL005 para arquivo ausente; caminho UTF-8 | Imports de fonte continuam compartilhando escopo, uma vez, sem alias | Ciclo real a.jls↔b.jls; imports simples/multiplos/aliases e suites CLI/compilador |
| Contexto de erro de colecoes generico | `collection_methods.cpp`: enriquece JLRuntimeError com receptor e nome efetivamente chamado, preservando erros de callbacks | Codigos e categorias mantidos; sem engolir excecoes | Catch verifica `list.pegar`, `string.caractere` e JL013 |
| Recursao sem limite derrubava a pilha nativa | `runtime/interpreter/interpreter.hpp`, `functions.cpp`: contador por Interpreter e guarda RAII, limite 128 chamadas sincronas | Recursao normal mantida; excesso gera JL013/RecursionLimitError capturavel, sem encerrar o processo | Recursao normal, direta profunda, mutua e nova chamada depois de catch |
| Contratos novos nao estavam no teste exaustivo original | Suites de collections/strings agora cobrem tambem clone/clonar, has/tem, index/indice; conferem o conjunto de nomes contra o `.def` | Nenhum comando criado ou retirado | 110 nomes de listas, 74 de objetos, 109 de strings, com assercoes de valor |
| Editor/REPL ainda ensinavam base um | `.def` de collections/text e gerador existente da extensao atualizados; catalogo e snapshot derivados regenerados | Mesma fonte unica; sem segunda lista de comandos | Teste de metadados exige base zero e igualdade deterministica entre source/catalogo/snapshot |

Todos os caminhos de source da tabela sao relativos a `src/`, exceto o gerador
`vscode-extension/scripts/generate-library-metadata.js` e os testes em `tests/`.
Nao foram criadas novas unidades C++ nem alteradas as dependencias externas.

## Contratos preservados e documentados

- **Variaveis:** `va`, `let` e `ins` sao aliases mutaveis. Redeclaracao e permitida
  no mesmo escopo. Atribuicao procura o binding mais proximo; ausencia e JL001.
  Blocos if/loops compartilham escopo da funcao/global; catch tem escopo proprio.
  Sombreamento local, atribuicao global e closures foram executados e comparados.
- **Funcoes:** nomeadas/anonimas compartilham binder, padroes avaliados na chamada,
  recursao e retorno antecipado. Duplicidade de parametros, obrigatorios depois
  de opcionais, ausencia/excesso/nome invalido continuam erros. Sem hoisting:
  chamar antes da declaracao nao e suportado, e nao foi habilitado por preferencia.
- **Async:** `async/fluxo`, `await/aguarda`, rejeicoes e finally preservados no
  AsyncContext; nao e uma troca por threads paralelas. API e testada em loopback real.
- **Condicoes/loops:** aliases PT/EN, curto-circuito, else-if, aninhamento, break e
  continue; blocos falsos nao executam seus efeitos. Mantida a truthiness de Value.
- **Listas:** snapshot para callbacks que alteram o receptor; sortBy e seletor de
  chave estavel; copy/clone superficiais; operacoes numericas rejeitam tipos errados
  e resultados nao finitos; vazios e ausencia tem retornos/erros explicitos.
- **Objetos:** null difere de chave ausente. Ordem de insercao, paths validados,
  copias profundas e merges com validacao antes do commit. Freeze/readOnly e
  **superficial, na mesma instancia**; descendentes continuam mutaveis; copias
  sao mutaveis. Escritas publicas que criariam ciclos sao recusadas.
- **Texto:** imutavel, UTF-8 estrito, contagem/indexacao em pontos de codigo;
  grafemas compostos nao sao uma unidade de indexacao. Conversao numerica exata,
  substituicao/divisao e limites de texto existentes preservados.
- **Erros:** try/catch/finally e aliases PT; finally roda em retorno e controle de
  loop. Throw/lanca conserva o valor lancado; uma string lancada nao vira objeto
  artificial de erro. Erros estruturados conservam codigo/parametro/tipos/contexto.

Detalhes oficiais: [core-semantics](docs/language/core-semantics.md),
[collections](docs/language/native-collections.md), [strings](docs/language/native-strings.md).

## Migracao e arquivos consumidores

**Base zero e uma alteracao de compatibilidade que exige revisao dos programas
antigos.** Consulte [zero-based-indices.md](docs/migration/zero-based-indices.md).
Nao foi mantido o alias ambiguo 0/1. O guia distingue posicoes de tamanhos,
valores, chaves, linhas/colunas e buffers BYTES (que ja eram base zero).

Fixtures oficiais de collections, strings, files, database, XML, thread,
compiler/LDK, aliases e testes HTTP foram migradas individualmente. Os resultados
esperados do negocio foram preservados; resultados de busca/callback mudaram
para a nova base. Exemplos de texto e WhatsApp CLI foram ajustados, incluindo
loops de 0 ate `< tamanho`. Rascunhos pessoais como `server.jls` nao foram migrados
automaticamente. Arquivos iniciais das fixtures estao preservados em
`artifacts/core-consistency-2026-11-12/fixture-baseline/`.

`CMakeLists.txt` registra `runtime_core_consistency`, reutilizando Python/unittest
e o runtime construido. Os testes permanecem nas pastas consolidadas
`tests/integration/runtime/` e `tests/e2e/runtime/`, sem outra infraestrutura.
README, changelog e documentacao sinalizam a mudanca antes da distribuicao.

## Resultados dos testes

Resultados efetivamente executados com o codigo final:

| Verificacao | Resultado | Evidencia em `artifacts/core-consistency-2026-11-12/` |
| --- | --- | --- |
| Configuracao/build/link com warnings como erros | PASS | `configure.log`, `build-recursion-guard.log` |
| Suite CTest completa, incluindo a protecao final de recursao | **146/146 PASS, 374,70 s** | `ctest-complete.log` |
| Novos testes do nucleo | **25 casos PASS**, incluidos no CTest; fronteira de recursao 128 validada na rodada final | `core-final.log`, `ctest-complete.log` |
| Contratos nativos PT/EN | **147 operacoes / 293 nomes**, valor/erros e cobertura por nome | suites collections/strings no CTest; `audit-contracts.json` |
| Compilacao/lint e suite da extensao | PASS, 67 arquivos JS validados; catalogo/snapshot deterministico | `editor-compile.log`, `editor-tests.log` |
| Pacote VSIX e instalacao | PASS, 34 arquivos JS/JSON identicos entre source, pacote e instalacao (manifesto sem metadados internos do VS Code) | `vsix-audit.json`, `installed-verification.json` |
| Dois exemplos oficiais e programa com arquivo JSON UTF-8 real | PASS, saidas exatas e arquivo conferido em disco | `real-programs.json` |
| Programa real pelo executavel instalado | PASS: 10, 20, 30, 15 e ação, em linhas separadas | `installed-smoke.txt` |
| Integridade do executavel | SHA-256 identico entre build, bin e instalacao Windows | `installed-runtime-hashes.json` |

O teste interno `test_symlink_mutation_does_not_change_the_target` **nao foi
executado**: o Windows recusou criar o link simbolico com **WinError 1314**, falta
de privilegio. A suite de arquivos terminou com 12 casos aprovados e um skipped.
O bloqueio esta em `files-detail.log`; nao se desativou protecao do Windows para
forcar sua execucao. Os demais testes CTest nao foram omitidos.

Comandos usados:

```powershell
cmake -S . -B build -D CMAKE_EXPORT_COMPILE_COMMANDS=ON -D JLS_WARNINGS_AS_ERRORS=ON
cmake --build build --parallel 4
ctest --test-dir build --output-on-failure -j 1
npm --prefix vscode-extension run compile
npm --prefix vscode-extension test
python -B artifacts/core-consistency-2026-11-12/audit-contracts.py
```

Toolchain existente: MinGW/UCRT64, C++17, Ninja. Nenhuma troca de compilador,
desativacao de warning ou exclusao de arquivo para fazer o build passar.

As primeiras rodadas identificaram fixtures base um de files/API/WhatsApp e uma
enumeracao incompleta de HWNDs na inicializacao do teste UI. Fixtures corrigidas;
o helper espera controles finais, com timeout e erro real se faltarem. Nao se
alterou o renderer para esconder a falha. Logs das rodadas conservados em
`artifacts/core-consistency-2026-11-12/`.

### Artefatos instalados e uso

- Build: `D:\JLScripter\build\jls.exe`.
- Copia do projeto: `D:\JLScripter\bin\jls.exe`.
- Instalacao usada por `jls`: `C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe`.
- `jls --version`: **JLScript 3.2.0**.
- SHA-256 do runtime final: `0da055171d11f0645632b54697a0d69f210c13b508d2942a7c34354059ada876`.
- VSIX: `vscode-extension/dist/jlscripter-3.2.0.vsix`, instalado localmente.
- A extensao recebeu somente os metadados necessarios para acompanhar o nucleo;
  nao se acrescentou uma segunda extensao, botao ou publicacao no Marketplace.

Salve os arquivos e execute **Developer: Reload Window** no VS Code para carregar
o catalogo atualizado na janela ja aberta. A instalacao nao descartou nem
recarregou automaticamente documentos nao salvos do usuario.

## Limitacoes e proximas melhorias justificadas

1. O AST geral nao guarda source spans em todos os nos. Diagnosticos do parser
   incluem linha/coluna; erros nativos preservam arquivo/funcao/contrato quando
   disponivel, mas nao ha linha/coluna universal em toda falha runtime. Isso exige
   propagacao coordenada de localizacao no AST e execucao; nao foram inventadas
   coordenadas nem reescrita a arquitetura nesta tarefa.
2. O ownership legado de algumas listas/objetos ainda usa ponteiros emprestados.
   Limites locais de texto/profundidade e snapshots nao substituem GC nem um
   orcamento uniforme de memoria. A auditoria nao afirma que alocacoes arbitrarias
   sao ilimitadas ou seguras em sessoes longas. Melhorias exigem plano proprio de
   lifetime e testes de consumo antes de mudar Value.
3. O backend C++ standalone nao tem paridade integral com o interpretador para
   colecoes, metodos de texto e async. Ele deve rejeitar recursos nao suportados;
   o caminho funcional dessas operacoes permanece `jls run`/runtime. A suite de
   strings verifica a rejeicao sem executavel incompleto e executa literais reais.
4. Texto usa pontos de codigo, nao segmentacao de grafemas. E uma unidade
   documentada/testada, nao um erro a corrigir com cortes arbitrarios de bytes.
   Uma futura API de grafemas deve ser explicita, preservando os metodos atuais.

Servicos externos sao exercitados por transportes locais/controlados. Estes
resultados nao afirmam entrega real em conta WhatsApp nem OAuth de producao.
Nenhuma publicacao remota, push ou nova biblioteca faz parte desta correcao.
