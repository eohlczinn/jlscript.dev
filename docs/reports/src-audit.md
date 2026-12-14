# Auditoria do src — JLScript 3.2.0

Entrega local em 02/11/2026, no checkout `D:\JLScripter`.

## Escopo verificado

Inventário de **385 arquivos**, 62994 linhas na fotografia inicial:
192 unidades .cpp, 187 headers .hpp e seis arquivos auxiliares. Todos os .cpp estão
registrados na base de compilação do CMake. Includes locais e de dependências foram
conferidos; sqlite3 e stb foram encontrados em third_party.

A varredura cobre estrutura, includes, compilação, diagnósticos e regressão em todos
os componentes: frontend, runtime, bibliotecas, network, CLI/IA, plataforma, compiler
e tooling. A revisão semântica concentrou-se nas rotas de risco e casos reproduzidos;
não se afirma revisão manual linha por linha das 62994 linhas.

Não havia erro de compilação no baseline. As falhas encontradas eram principalmente
de comportamento, perda de dados e validação. A suíte nova inicialmente apresentou
42 falhas/subcasos em 15 testes antes das correções; depois recebeu dois testes extras.
Logs e inventário com hashes ficam em `artifacts/src-audit/`.

## Correções e comportamento final

| Área | Correção |
| --- | --- |
| Lógicos | false && expressão e true || expressão não executam o lado direito; efeitos colaterais executam só quando necessários. |
| Incremento/decremento | ++/-- exigem NUMBER; String, Boolean, null, List e Object geram JL004 em vez de alteração silenciosa. |
| Conversão int | Sem cast indefinido para int32. Truncamento explícito e limite inteiro exato de Number (+/- 9007199254740991). |
| Conversão float/int de texto | Reutiliza String.trim/toInt/toFloat e exige texto completo; não aceita silenciosamente 12abc, nan ou inf. |
| Formatação científica | Zeros são removidos apenas da mantissa, preservando 1.2e+30 e 1.25e-30. |
| Literal numérico | from_chars com validação integral/finita; overflow gera diagnóstico JL003, não exceção stod exposta como erro interno. |
| Profundidade do parser | Guarda RAII em primários, unários, atribuição, statements e blocos; orçamento de 256 níveis deixa margem de pilha. Casos com 600 parênteses, blocos, ifs e funções são recusados sem crash; código válido com 128 parênteses e 100 blocos também é executado. |
| Diagnóstico no lint | Preserva JLRuntimeError e seu código/contexto, em vez de convertê-lo para erro interno ao capturá-lo como std::exception. |
| XML: entidades | Consumo integral dos dígitos e validação Unicode; rejeita sufixos, sinal, espaços e entidades fora do intervalo XML. |
| XML: CDATA | Mantido como texto literal, sem decodificar & ou &amp; dentro do bloco; texto comum é decodificado uma vez. |
| XML: estrutura | Rejeita atributos duplicados, < literal em atributo e profundidade acima de 128; parser emite erro de sintaxe estruturado. |
| XML: ownership | Resultados e intermediários usam shared ownership, inclusive quando o parse falha; nenhuma mudança global de GC. |
| CSV: registros | Preserva campo vazio entre aspas, inclusive sem newline final; lê CR, LF e CRLF e preserva newlines dentro de aspas. |
| CSV: aspas e colunas | Rejeita aspas malformadas, conteúdo após fechamento, separador inválido e nomes de coluna duplicados. |
| CSV: gravação | Valida e serializa antes de alterar o destino; substituição atômica evita truncar arquivo existente quando uma linha é inválida. |
| CSV/XML: arquivos | Reutilizam FileService para caminhos Unicode, pais ausentes, leitura limitada e escrita atômica sem import adicional. |
| criarApi | Valida aridade, tipo, faixa 1..65535 e porta inteira antes de qualquer conversão/operação de socket. |
| Tempo | Valida NaN, int64 e prazo representável no steady_clock; espera consulta cancelamento em fatias de até 25 ms. |
| Ferramentas de IA | Reutilizam PermissionBroker::within; recusam caminho vazio, NUL, saída do workspace e prefixo semelhante; resolução de entrada usa UTF-8. |
| Gerador C++ | Emite NUMBER com max_digits10 e tipo double explícito, preservando literais pequenos que std::to_string arredondava para zero. |

## Onde cada mudança pertence

- `frontend/parser`: representação e limites dos literais/expressões; Lexer/AST
  públicos continuam os mesmos. Nenhuma sintaxe nova foi criada.
- `runtime/interpreter/expressions.cpp`: avaliação lógica e exigência de tipo para ++/--.
- `runtime/core`: conversões e apresentação de Value; a formatação corrigida se aplica
  também aos consumidores de toString/toJson já existentes.
- `std/csv` e `std/xml`: interpretação dos formatos e adaptação dos valores da linguagem.
  I/O reutiliza `runtime/files/FileService`, sem backend duplicado nem exigir #file.
- `runtime/time`: validação do relógio e cancelamento cooperativo; timers preservam API PT/EN.
- `application/ai/tools`: confinamento de caminhos reutiliza o broker de segurança existente.
  Nenhuma ferramenta remota ou nova permissão foi criada.
- `compiler/cpp_generator.cpp`: precisão do código emitido, mantendo o backend atual.
- `CMakeLists.txt`: dois novos testes registrados, sem remover alvos ou fontes.
- Metadata gerada: regenerada da fonte real para manter completion/hover e proveniência.

Os módulos se mantêm separados. As dependências novas são internas: CSV/XML →
FileService; ferramentas de IA → PermissionBroker; builtin → conversões nativas
de String já existentes. Não há dependência de terceiros nova nem alteração da arquitetura.

## Compatibilidade e decisões

O retorno dos operadores lógicos continua Boolean; apenas a avaliação indevida do
lado direito foi corrigida. Regras PT/EN existentes permanecem disponíveis.

Conversão numérica incompleta, como `int("12abc")`, agora falha explicitamente.
Espaços no início/fim são aparados; int(Number) trunca em direção a zero e recusa
valores fora do intervalo inteiro exato de double. É uma correção intencional de
aceitação silenciosa/overflow, não uma mudança do tipo NUMBER da linguagem.

CSV agora lê/escreve texto dentro do limite configurado do FileService: padrão
8 MiB, redutível por JLS_FILE_MAX_READ_BYTES. Aspas malformadas e cabeçalhos
duplicados são recusados para evitar dados ambíguos. CSV e XML recusam caminhos
que o backend comum proíbe, incluindo UNC/dispositivos no Windows. Não há fallback
que contorne essas validações. Listas vazias ainda permitem gravar um CSV vazio.

XML mantém seu modelo existente de Object com @atributos/#texto; esta revisão não
o apresenta como implementação completa de todos os recursos da especificação XML.
Limite de 128 níveis evita estouro de pilha. Resultados agora têm ownership.

## Build e verificações reais

Toolchain existente preservado: UCRT64 GCC, C++17, Ninja, Release. O alvo principal
compila com -Wall -Wextra -Wpedantic -Werror. O build foi incremental completo dos
alvos configurados; não se afirma que a pasta build foi apagada nesta auditoria.

```powershell
& C:\msys64\ucrt64\bin\cmake.exe --build build -j 3
python tests/integration/editor/audit_cpp_config.py --build build
python tests/integration/editor/audit_cpp_config.py --build build --headers --jobs 2
& C:\msys64\ucrt64\bin\ctest.exe --test-dir build --output-on-failure --timeout 180 -j 1
# Em vscode-extension:
npm run compile
npm test
npm run package
```

A regressão usa JLS_NO_UPDATE_CHECK=1, PYTHONIOENCODING=utf-8 e o hook offline
local dos testes anteriores. Há sockets loopback temporários em testes legados
de API/banco; nenhum serviço público ou teste de serviço externo foi adicionado.
Não foram lidos/expostos .env ou chaves de API.

| Verificação | Resultado |
| --- | --- |
| Build, link e execução | PASS |
| Registro dos fontes/configuração do IntelliSense | 192 unidades PASS; C++17/toolchain alinhados |
| Headers isolados com warnings-as-errors | 187/187 PASS |
| Regressão completa CTest | 137/137 PASS, 247.06 segundos |
| Nova suíte de regressões do src | 17 testes PASS, com subcasos de tipo, erro e arquivos reais |
| Segurança das ferramentas de IA | Unitário real PASS; fixture privilegiada de symlink pode estar indisponível |
| REPL/ConPTY | PASS, incluindo Ctrl+C em espera de 60 segundos e prompt utilizável depois |
| Execução C++ gerada | Programa compilado e executado, preservando 0.0000001 |
| Extensão | Compile e 21 suítes PASS |
| Exemplos e snippets da extensão | 15 exemplos / 59 templates verificados com jls.exe |
| Instalação local | Hash do build, bin e instalado conferidos; 17 regressões repetidas no exe instalado |

O teste de arquivos nativos existente continua informando um skip de criação de
symlink por falta de privilégio no host. Não se transformou esse skip em aprovação
do comportamento privilegiado. Os testes novos usam arquivos reais CSV/XML em
pastas temporárias, Unicode e verificação independente de preservação do conteúdo.

Durante a implementação, o compilador detectou falta do include function_spec.hpp
no novo uso de NativeValidation. O include foi adicionado e o build repetido; não
se desativaram warnings nem se comentou código para passar.

## Arquivos alterados nesta auditoria

- `CMakeLists.txt`
- `src/application/ai/tools/tool_manager.cpp`
- `src/application/cli/jls_cli_source.cpp`
- `src/compiler/cpp_generator.cpp`
- `src/frontend/parser/parser.hpp`
- `src/frontend/parser/primary.cpp`
- `src/frontend/parser/declarations.cpp`
- `src/frontend/parser/expressions.cpp`
- `src/frontend/parser/statements.cpp`
- `src/runtime/core/builtin.cpp`
- `src/runtime/core/value.cpp`
- `src/runtime/interpreter/expressions.cpp`
- `src/runtime/time/time_runtime.cpp`
- `src/std/csv/csv_module.cpp`
- `src/std/xml/xml_module.cpp`
- `tests/integration/runtime/test_repl_editor_windows.py`
- `tests/security/run_parser_limits.ps1`
- `vscode-extension/generated/library-metadata.json`
- `src/tooling/language/generated/native_completion.hpp`

Criados:

- `tests/integration/runtime/test_src_regressions.py`
- `tests/unit/tool_workspace_test.cpp`
- `docs/reports/src-audit.md`

Arquivos em artifacts/src-audit são helpers e evidências locais. A lista acima
não inclui todas as alterações preexistentes do checkout e nenhum trabalho anterior
foi revertido. A geração da metadata foi reutilizada; não houve catálogo paralelo.

## Instalação e artefatos

- Build: `D:\JLScripter\build\jls.exe`.
- Desenvolvimento: `D:\JLScripter\bin\jls.exe`.
- Instalado: `C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe`.
- Versão verificada: **JLScript 3.2.0**.
- SHA-256 dos três executáveis: `77B5703C2CE2DE8576095C70709D578F226B818AFC9E852259F9A162D648D4BF`.
- VSIX local: `D:\JLScripter\vscode-extension\dist\jlscripter-3.2.0.vsix`.
- Backup anterior: `C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.pre-src-audit-20261101-200325410.exe`.

A sessão antiga do JLShell foi preservada; nenhuma sessão do usuário foi encerrada.
Reabrir o JLShell carrega o exe novo. Salvar os arquivos e usar **Developer: Reload
Window** carrega a extensão atualizada nas janelas existentes.

Nenhum commit, push, publicação de Marketplace, deploy ou envio de fonte foi feito.
O pacote manteve o aviso preexistente de LICENSE ausente no VSIX; os termos de
licença não foram alterados nesta tarefa.

## Limites da conclusão

Build, headers e regressões foram executados no Windows. Não certificam Linux,
Termux, macOS, hardware Android, todos os dispositivos de áudio ou provedores
externos. O backend C++ standalone continua com suas limitações anteriores de
métodos/módulos; a correção de precisão não acrescenta suporte não implementado.
Validação canônica não é sandbox contra troca concorrente de junctions por outro
processo local. Não se usou sanitizador ou analisador estático dedicado nesta rodada.

Uma rodada intermediária aprovou 136/137 testes: o restante revelou stack overflow
real no parse de 600 parênteses, antes do diagnóstico de profundidade. O limite
comum foi reduzido de 512 para 256 para deixar margem de pilha ao construir e
desempilhar o erro. O teste de segurança agora exige exit 1 e JL003/256 níveis,
em vez de aceitar qualquer saída não zero. A regressão completa da tabela acima
foi repetida após essa correção. Log anterior: ctest-before-depth-fix.log.

Os erros reproduzidos desta auditoria estão corrigidos e protegidos pelos testes
descritos. Isso não equivale a uma prova de ausência de qualquer defeito futuro.
