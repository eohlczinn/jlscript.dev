# Auditoria e entrega — arquivos nativos da JLScript

Data da entrega: 01/11/2026. Projeto: `D:\JLScripter`. Runtime mantido em **3.2.0**.
Escopo: implementação local de arquivos no Core e migração da biblioteca oficial para `#fs`.
Este relatório descreve código e execuções reais; não certifica recursos de outros backends/plataformas.

## 1. Análise inicial

Foram inspecionados CMake, Value, módulos/imports, FunctionSpec, interpretador,
coleções, texto, datas, broker de permissões, diagnósticos, REPL, geração de metadata,
extensão e testes. A biblioteca antiga possuía 12 operações de arquivo e seis de
diretório. Não existiam os namespaces nativos solicitados nem a migração canônica
para `#fs`. Leitura sem limite, erros genéricos e caminhos Unicode exigiam atenção.
O checkout já continha alterações de outras etapas; elas não foram revertidas.

## 2. Recursos anteriores de #file

Preservados leitura/escrita de texto, opções antigas de leitura, leitura/escrita/
append de ByteBuffer, serialização da escrita antiga, cópia com overwrite e os
seis contratos de diretório: criar, listar, excluir, existir, copiar e mover.
`folder` e `pasta` continuam apontando para o mesmo submódulo. Helpers C++ usados
por mídia continuam acessíveis pelo header de compatibilidade.

## 3. Arquitetura criada e reutilizada

- `runtime/files/FileService`: backend comum de filesystem e erros.
- `file_platform.cpp`: criação exclusiva, replace atômico e metadata de plataforma.
- `FileCoreModule`: adaptação de Value/FunctionSpec para os contratos nativos.
- `std/fs/FsModule`: contratos avançados e adaptações legadas, usando o serviço comum.
- `file_methods.def`: fonte dos 47 contratos públicos, aliases, parâmetros e documentação.
- `runtime/security/PermissionBroker`: broker existente compartilhado; o include antigo encaminha para ele.
- `runtime/time/civil_time.*`: conversão civil compartilhada com tempo/time.

As chamadas reutilizam Module e a AST existente; não foram inventadas palavras-chave
ou uma gramática paralela. Novos Object de metadata têm ownership compartilhado.
O Value emprestado anterior permanece disponível; não houve reescrita global do GC.
A divisão mantém I/O, adaptação da linguagem e catálogo separados. Alternativa
descartada: outra implementação para cada namespace, que duplicaria correções e política.

## 4. Migração #file → #fs

`#fs` é o nome canônico. `#file` é alias da **mesma instância**, com
`DeprecatedModuleWarning` uma vez por interpretador, em stderr.
Imports explícitos antigos podem substituir o binding nativo correspondente;
bindings definidos pelo programa continuam protegidos contra colisão.
O aviso é intencional; consumidores que tratam qualquer stderr como erro devem
migrar o import ou tratar o status de saída corretamente.
Ver [guia de migração](../migration/file-to-fs.md).

## 5. Core arquivo/file

Ambos estão disponíveis sem import em execução normal e REPL e compartilham o
mesmo módulo. Texto retorna String, bytes do Core retornam List de números,
linhas retornam List de String; metadata e ocorrências retornam Object reais.
Retornos compõem com métodos nativos de String/List/Object e acesso a propriedades.
O interpretador restrito da IA não recebe esses namespaces.

## 6. Lista completa dos métodos e status individual

Os 47 contratos abaixo foram executados por seus nomes PT e EN (94 invocações
positivas), além de 293 verificações de argumentos/erros. Status refere-se aos
contratos no runtime Windows, respeitando as limitações da seção 21.

| Português | Inglês | Parâmetros | Retorno | Contrato | Status |
| --- | --- | --- | --- | --- | --- |
| `arquivo.existe` | `file.exists` | `path` | `boolean` | Verifica se existe um arquivo regular; ausencia retorna false. | Validado PT/EN |
| `arquivo.criar` | `file.create` | `path` | `boolean` | Cria arquivo vazio exclusivamente; existente retorna false sem truncar. | Validado PT/EN |
| `arquivo.criarSeNaoExiste` | `file.createIfMissing` | `path` | `boolean` | Cria somente se faltar; retorna se foi criado. | Validado PT/EN |
| `arquivo.ler` | `file.read` | `path` | `string` | Le texto UTF-8/UTF-16 validado, preservando espacos e quebras de linha. | Validado PT/EN |
| `arquivo.lerTexto` | `file.readText` | `path` | `string` | Le texto e converte UTF-16 com BOM para UTF-8; remove somente BOM. | Validado PT/EN |
| `arquivo.lerBytes` | `file.readBytes` | `path` | `list<number>` | Le bytes 0..255 em List real, ate 65536 itens no Core. | Validado PT/EN |
| `arquivo.lerLinhas` | `file.readLines` | `path` | `list<string>` | Le linhas LF, CRLF ou CR sem delimitador; newline final nao cria item extra. | Validado PT/EN |
| `arquivo.escrever` | `file.write` | `path,content` | `boolean` | Substitui todo o conteudo; cria pais ausentes. Conteudo deve ser String. | Validado PT/EN |
| `arquivo.escreverBytes` | `file.writeBytes` | `path,bytes` | `boolean` | Grava lista de inteiros 0..255; nao converte valores implicitamente. | Validado PT/EN |
| `arquivo.escreverLinhas` | `file.writeLines` | `path,lines` | `boolean` | Substitui por linhas String separadas e terminadas por LF. | Validado PT/EN |
| `arquivo.adicionar` | `file.append` | `path,content` | `boolean` | Acrescenta sem truncar; cria se faltar. | Validado PT/EN |
| `arquivo.adicionarLinha` | `file.appendLine` | `path,text` | `boolean` | Acrescenta texto e LF se ele nao terminar em CR ou LF. | Validado PT/EN |
| `arquivo.limpar` | `file.clear` | `path` | `boolean` | Esvazia arquivo existente sem remove-lo; ausencia gera erro. | Validado PT/EN |
| `arquivo.remover` | `file.remove` | `path` | `boolean` | Remove arquivo regular; ausencia retorna false; rejeita diretorios e links. | Validado PT/EN |
| `arquivo.copiar` | `file.copy` | `source,destination` | `boolean` | Copia sem sobrescrever destino existente. | Validado PT/EN |
| `arquivo.copiarSeExiste` | `file.copyIfExists` | `source,destination` | `boolean` | Copia sem sobrescrever; origem ausente retorna false. | Validado PT/EN |
| `arquivo.mover` | `file.move` | `source,destination` | `boolean` | Move sem sobrescrever; entre volumes copia, verifica e so entao remove origem. | Validado PT/EN |
| `arquivo.renomear` | `file.rename` | `path,name` | `boolean` | Renomeia no mesmo diretorio; novo nome nao aceita caminho. | Validado PT/EN |
| `arquivo.tamanho` | `file.size` | `path` | `number` | Tamanho em bytes de um arquivo regular. | Validado PT/EN |
| `arquivo.vazio` | `file.empty` | `path` | `boolean` | Verifica tamanho zero de arquivo existente. | Validado PT/EN |
| `arquivo.extensao` | `file.extension` | `path` | `string` | Extensao incluindo ponto; nao exige existencia. | Validado PT/EN |
| `arquivo.nome` | `file.name` | `path` | `string` | Nome final do caminho; nao exige existencia. | Validado PT/EN |
| `arquivo.nomeSemExtensao` | `file.stem` | `path` | `string` | Nome sem a ultima extensao: arquivo.tar.gz resulta arquivo.tar. | Validado PT/EN |
| `arquivo.diretorio` | `file.directory` | `path` | `string` | Diretorio pai do caminho, sem consultar conteudo. | Validado PT/EN |
| `arquivo.absoluto` | `file.absolute` | `path` | `string` | Caminho absoluto com normalizacao lexical. | Validado PT/EN |
| `arquivo.relativo` | `file.relative` | `path,base` | `string` | Caminho relativo a base; erro se volumes forem incompativeis. | Validado PT/EN |
| `arquivo.modificadoEm` | `file.modifiedAt` | `path` | `FileDate` | Data civil local da ultima modificacao, campos PT/EN e epochMs. | Validado PT/EN |
| `arquivo.criadoEm` | `file.createdAt` | `path` | `FileDate|null` | Criacao real quando a plataforma fornece; null quando indisponivel. | Validado PT/EN |
| `arquivo.acessadoEm` | `file.accessedAt` | `path` | `FileDate` | Data local de acesso, sujeita a politica de atualizacao do filesystem. | Validado PT/EN |
| `arquivo.info` | `file.info` | `path` | `FileInfo` | Metadata real com nomes PT/EN; ausencia indicada por exists/existe false. | Validado PT/EN |
| `arquivo.tipo` | `file.type` | `path` | `string` | Retorna file, directory, special ou missing. | Validado PT/EN |
| `arquivo.permissoes` | `file.permissions` | `path` | `FilePermissions` | Capacidades efetivas de leitura, escrita e execucao neste processo. | Validado PT/EN |
| `arquivo.legivel` | `file.readable` | `path` | `boolean` | Verifica se o processo pode abrir o arquivo para leitura agora. | Validado PT/EN |
| `arquivo.gravavel` | `file.writable` | `path` | `boolean` | Verifica abertura para escrita sem alterar conteudo. | Validado PT/EN |
| `arquivo.oculto` | `file.hidden` | `path` | `boolean` | Atributo Hidden no Windows; nome iniciado por ponto no POSIX. | Validado PT/EN |
| `arquivo.comparar` | `file.compare` | `left,right` | `number` | Comparacao binaria lexicografica em blocos; retorna -1, 0 ou 1. | Validado PT/EN |
| `arquivo.igual` | `file.equals` | `left,right` | `boolean` | Compara tamanhos e depois conteudo em blocos, sem carregar tudo. | Validado PT/EN |
| `arquivo.buscarTexto` | `file.findText` | `path,text` | `list<FileOccurrence>` | Ocorrencias sobrepostas com linha/coluna Unicode a partir de 1; busca streaming. | Validado PT/EN |
| `arquivo.substituirTexto` | `file.replaceText` | `path,oldValue,newValue` | `number` | Substitui ocorrencias nao sobrepostas atomicamente, preservando encoding/BOM. | Validado PT/EN |
| `arquivo.contarLinhas` | `file.countLines` | `path` | `number` | Conta linhas em streaming; vazio retorna 0; LF/CRLF/CR sao delimitadores. | Validado PT/EN |
| `arquivo.contarPalavras` | `file.countWords` | `path` | `number` | Conta grupos separados por whitespace Unicode, como String.palavras. | Validado PT/EN |
| `arquivo.contarCaracteres` | `file.countCharacters` | `path` | `number` | Conta pontos de codigo Unicode em streaming, sem contar BOM. | Validado PT/EN |
| `arquivo.codificacao` | `file.encoding` | `path` | `string` | Detecta utf-8, utf-8-bom, utf-16-le, utf-16-be ou unknown/binary. | Validado PT/EN |
| `arquivo.eTexto` | `file.isText` | `path` | `boolean` | Heuristica conservadora: encoding valido sem NUL/controles binarios. | Validado PT/EN |
| `arquivo.eBinario` | `file.isBinary` | `path` | `boolean` | Inverso de isText; nao e detector universal de formatos. | Validado PT/EN |
| `arquivo.temExtensao` | `file.hasExtension` | `path,extension` | `boolean` | Compara extensao ASCII sem diferenciar maiusculas, em todas as plataformas. | Validado PT/EN |
| `arquivo.temConteudo` | `file.contains` | `path,text` | `boolean` | Busca texto em streaming e para na primeira ocorrencia. | Validado PT/EN |

## 7. Aliases PT/EN

São 47 nomes PT e 47 mapeamentos EN. `info` tem a mesma grafia, portanto existem
93 nomes distintos por módulo, não 94 métodos independentes. Parâmetros aceitam
aliases declarados no adaptador, como caminho/path, origem/source e destino/destination.
Imports continuam aceitando `como` e `as`. A extensão lê os nomes reais do contrato.

## 8. Segurança

RequestContext explícito no serviço e broker compartilhado. Solicitação remota e
extensão não confiável são negadas. IA só tem leitura autorizada no workspace
quando explicitamente usada via contexto limitado; escrita é negada pelo broker.
Validação léxica e canônica evita saída por `..` e prefixo semelhante. Windows
rejeita NUL, UTF-8 inválido, dispositivos, ADS, UNC/rede e componentes reservados.
Alterações do Core recusam symlink no arquivo/destino; cópia recursiva para dentro
da própria origem é rejeitada antes de criar o destino.

Não foi adicionado endpoint de arquivos, autorização remota, dependência externa,
publicação ou upload de código. Os testes novos de arquivos são offline. A suíte
legada completa inclui serviços **loopback temporários** para testes de API/banco;
assim, não seria correto afirmar que nenhuma porta foi aberta por toda a regressão.
Não houve serviço público/persistente novo nem teste de rede externa.

## 9. Integrações e dependências entre componentes

Value ganhou ownership explícito para novos Object. O registry reconhece aliases
deprecated; imports preservam compatibilidade; diagnósticos distinguem erros de
arquivo; o conversor de datas é compartilhado. ByteBuffer permanece no módulo
avançado e nos consumidores C++ existentes. CMake inclui os novos .cpp, e o alvo
unitário do REPL foi atualizado para o broker movido. Não foi alterada a sintaxe
de funções, return, strings ou coleções para implementar arquivos.

## 10. Autocomplete

Metadata é extraída do código e da tabela real, incluindo retornos FileInfo,
FilePermissions, FileOccurrence e FileDate. Resolução distingue `file` nativo de
`import #file` legado. Sugestões de imports priorizam `#fs` e marcam `#file`
deprecated, sem excluir código antigo. Testes cobrem shadowing e retorno encadeado.

## 11. REPL

Tab usa os métodos reais do módulo, incluindo `arquivo.lerLinhas` e `file.readText`.
Import Tab prefere `#fs`. Testes reais de editor/ConPTY, execução, Ctrl+C,
clear, histórico e retorno de confirmação foram executados na regressão.
O ajuste final do harness impede reconhecer um prompt anterior como término da execução.

## 12. VS Code

Atualizados catálogo, resolução, completion/hover e três snippets de arquivos
(`jls-file-pt`, `jls-file-en`, `jls-fs`). O catálogo final tem 29 imports,
31 tipos de retorno/interfaces e 24 builtins; são totais do catálogo, não recursos
adicionados exclusivamente por esta tarefa. Compilação/validação JS/JSON e
21 suítes da extensão passaram. Guia contém 15 exemplos e snippets totalizam 59,
todos verificados pelo parser real.

VSIX empacotado e instalado **somente localmente**. Conferidos README, snippets e
metadata contra o pacote. Em package.json, o VS Code acrescenta somente
`__metadata` de instalação. Nenhum .env ou GGUF foi incluído.

## 13. Documentação

- [Contratos, permissões, encoding e limites](../language/native-files.md).
- [Migração e diferenças intencionais de compatibilidade](../migration/file-to-fs.md).
- [JL852](../errors/JL852.md).
- Apresentação e exemplos da extensão em `vscode-extension/README.md`.

## 14. Exemplos reais

`examples/files/native_files.jls` executa Core sem import, compõe String/List,
grava log, copia dados e lê bytes. `examples/files/fs_advanced.jls` usa diretórios
e ByteBuffer. Ambos foram executados com o **exe instalado**, e os bytes dos
arquivos foram comparados independentemente em Python. O exemplo anterior
`examples/files/text_file.jls` foi migrado para o Core.

Evidência física desta execução: `D:\JLScripter\artifacts\files\installed-examples-7263c3d9a252445f844aee55ae88b2ce`.
Resultados e hashes: `artifacts/files/installed-examples.json`.

## 15. Arquivos modificados nesta etapa

Lista das alterações diretas de arquivos existentes, incluindo gerados. Não é
uma lista de todas as mudanças preexistentes no checkout.

- `CMakeLists.txt`
- `src/runtime/core/value.hpp`
- `src/runtime/core/value.cpp`
- `src/runtime/modules/module_registry.hpp`
- `src/runtime/modules/module_registry.cpp`
- `src/runtime/modules/official_modules.cpp`
- `src/runtime/interpreter/interpreter.cpp`
- `src/runtime/interpreter/imports.cpp`
- `src/runtime/interpreter/completion.cpp`
- `src/std/time/time_module.cpp`
- `src/std/file/file_module.hpp`
- `src/application/cli/system/permission_broker.hpp`
- `src/diagnostics/jerror.hpp`
- `src/diagnostics/jerror.cpp`
- `vscode-extension/scripts/generate-library-metadata.js`
- `vscode-extension/language/model/resolution.js`
- `vscode-extension/language/providers/completion.js`
- `vscode-extension/tests/contextual-language.test.js`
- `vscode-extension/tests/metadata.test.js`
- `vscode-extension/generated/library-metadata.json`
- `src/tooling/language/generated/native_completion.hpp`
- `vscode-extension/README.md`
- `vscode-extension/snippets/jls.json`
- `tests/integration/runtime/test_completion_windows.py`
- `tests/integration/runtime/test_repl_editor_windows.py`
- `tests/integration/runtime/test_registry_shell.py`
- `tests/integration/packages/test_confirmation_windows.py`
- `tests/e2e/runtime/function_specs.jls`
- `tests/e2e/runtime/function_spec_missing_error.jls`
- `tests/e2e/runtime/function_spec_encoding_error.jls`
- `tests/e2e/runtime/functions/function_return_bilingual_test.jls`
- `tests/integration/run_function_specs.ps1`
- `examples/files/text_file.jls`

## 16. Arquivos criados ou recebendo implementação movida

- `src/runtime/files/file_service.hpp`
- `src/runtime/files/file_service.cpp`
- `src/runtime/files/file_platform.cpp`
- `src/runtime/files/file_core_module.hpp`
- `src/runtime/files/file_core_module.cpp`
- `src/runtime/files/file_methods.def`
- `src/runtime/security/permission_broker.hpp`
- `src/runtime/security/permission_broker.cpp`
- `src/runtime/time/civil_time.hpp`
- `src/runtime/time/civil_time.cpp`
- `src/std/fs/fs_module.hpp`
- `src/std/fs/fs_module.cpp`
- `tests/e2e/runtime/files/contracts.jls`
- `tests/e2e/runtime/files/errors.jls`
- `tests/integration/runtime/test_files.py`
- `tests/unit/file_security_test.cpp`
- `docs/language/native-files.md`
- `docs/migration/file-to-fs.md`
- `docs/errors/JL852.md`
- `docs/reports/native-files-audit.md`
- `examples/files/native_files.jls`
- `examples/files/fs_advanced.jls`

Movimentos: `src/std/file/file_module.cpp` → `src/std/fs/fs_module.cpp`;
`src/application/cli/system/permission_broker.cpp` →
`src/runtime/security/permission_broker.cpp`. Headers antigos permanecem como
compatibilidade. Não se removeu funcionalidade para compilar.

Helpers locais não distribuídos: `artifacts/files/generate_cases.py`,
`generate_docs.py` e `finalize_delivery.py`. Os demais arquivos em artifacts/files
são logs, fixtures e evidências geradas, não bibliotecas de produção.

## 17. Bugs e inconsistências encontrados

Leituras sem limite adequado, tratamento inconsistente de encoding/caminhos,
erros genéricos, criação com risco de truncamento, cópia recursiva para dentro
da origem, perda do erro de compartilhamento do Windows, resultado Object sem
ownership explícito e catálogo incapaz de distinguir módulo legado de Core.
Na integração: expectativas antigas `file.ler`, stderr de depreciação tratado
como falha por PowerShell, waits curtos de inicialização e corrida do teste Ctrl+C.

## 18. Correções realizadas

Limites explícitos; decoding validado; caminhos UTF-8/Win32; criação exclusiva;
replace atômico preservando BOM/encoding; movimento entre volumes com verificação
antes de remover a origem; leitura/busca em streaming; FileBusyError para locks;
rejeição de cópia recursiva para dentro de si; metadata com ownership; catálogo
extraído da fonte compartilhada e alias canônico preservado.

Fixtures passaram a usar `#fs` quando não testam depreciação. O aviso legado continua
testado. Cold-start waits de Registry e launch ConPTY ficaram limitados a 25s,
com cleanup dos filhos do harness. No teste de confirmação, a espera agora começa
depois da saída real do comando, não de um prompt anterior. Assert de `^C` mantido.
Uma falha transitória de lock na cópia do exe de UI passou ao repetir sem mudança
na implementação de UI; não foi apresentada como bug corrigido por novo código.

## 19. Comandos e testes executados

Toolchain existente: UCRT64 GCC, C++17, Ninja, Release, warnings-as-errors habilitado.
Build e link completos realizados; sem troca de compilador ou desativação de checks.

```powershell
& C:\msys64\ucrt64\bin\cmake.exe --build build -j 3
$env:JLS_NO_UPDATE_CHECK = '1'
$env:PYTHONIOENCODING = 'utf-8'
$env:PYTHONPATH = 'D:\JLScripter\artifacts\strings\offline-hook'
& C:\msys64\ucrt64\bin\ctest.exe --test-dir build --output-on-failure --timeout 180 -j 1
& C:\msys64\ucrt64\bin\ctest.exe --test-dir build -R '^package_confirmation_conpty_real$' --output-on-failure --repeat until-fail:3
$env:JLS_TEST_EXE = 'C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe'
python tests/integration/runtime/test_files.py
node vscode-extension/tests/visual.test.js
# Na pasta vscode-extension:
npm run compile
npm test
npm run package
```

Também executados teste unitário de segurança, contratos .jls, cinco verificações
de regressão que falharam inicialmente e os dois exemplos instalados. Os testes
geram texto, binários, PNG real copiado, UTF-8/UTF-16 e caminhos Unicode; não
substituem I/O por mocks. O PNG tem SHA-256 comparado ao original.

## 20. Resultados e entrega local

| Verificação | Resultado real |
| --- | --- |
| Build nativo completo e link | PASS |
| Primeira rodada CTest | 130/135; cinco falhas investigadas |
| Reexecução corretiva incluindo arquivos/UI/Registry/REPL/args/return | 6/6 PASS |
| Última rodada completa | 134/135 em 440,04s; falhou o harness de confirmação/Ctrl+C |
| Após corrigir a sincronização desse harness | 3 execuções consecutivas PASS, 18,53s |
| Cobertura final dos 135 testes registrados | Todos possuem resultado PASS após as correções; não foi uma única rodada 135/135 |
| Novos testes de arquivos no exe instalado | 13 executados, 12 PASS e um skip de privilégio de symlink |
| Contratos PT/EN | 94 invocações positivas PASS |
| Erros/argumentos | 293 verificações PASS |
| Segurança/ownership | Unitário PASS; fixture de symlink indisponível no host |
| Extensão | compile e 21 suítes PASS |
| README e snippets finais | 15 exemplos e 59 templates validados com jls.exe real |
| Exemplos no exe instalado + verificação independente dos bytes | PASS |
| VSIX local e instalação | PASS; sem publicação |
| `jls --version` instalado | JLScript 3.2.0 |

Build: `D:\JLScripter\build\jls.exe`.
Cópia de desenvolvimento: `D:\JLScripter\bin\jls.exe`.
Instalação: `C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe`.
Todos os três têm SHA-256 **`06308961ED69EC9B5D0E05A5C3328E2A41EA14E63445793F60B21785806A00EA`**.
VSIX: `D:\JLScripter\vscode-extension\dist\jlscripter-3.2.0.vsix`.

A sessão JLShell anterior (PID 9116) foi preservada. O exe antigo foi renomeado
para `C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.pre-files-20261101-193130.exe` antes da troca, sem encerrá-la. Reabrir o
JLShell inicia o novo binário. Para ativar a nova extensão nas janelas abertas,
executar **Developer: Reload Window** depois de salvar os arquivos.

O empacotador informou ausência de LICENSE dentro do pacote; é uma condição
preexistente. A licença declarada da extensão e a do repositório divergem;
esta tarefa não alterou termos de licença nem publicou o pacote. A instalação
também emitiu aviso DEP0169 de dependência do VS Code, sem erro de instalação.

Logs locais: `artifacts/files/build-final.log`, `build-corrections.log`,
`ctest-full.log`, `ctest-corrections.log`, `ctest-final.log`,
`ctest-confirmation-final.log`, `extension-compile-final.log`,
`extension-tests-final.log`, `visual-final.log`, `installed-files-tests.log`,
`package-final.log`, `vsix-install.log`, `installation.json`.

## 21. Limitações restantes e decisões de compatibilidade

- Texto: limite padrão de 8 MiB para payload lido/resultado decodificado. BOM é
  removido no decoding. `JLS_FILE_MAX_READ_BYTES` só reduz o limite.
- List nativa tem teto de 65536 itens; bytes do Core respeitam esse teto.
- Scan/ByteBuffer legado limitado a 32 vezes o limite de leitura: padrão 256 MiB.
- UTF-16 exige BOM. Detecção texto/binário é conservadora, não reconhece todo
  encoding ou formato do mercado. Extensão compara letras ASCII sem case.
- Creation time depende da plataforma; POSIX sem birth time devolve null.
  Datas seguem representabilidade do runtime/plataforma. Atime pode ser adiado pelo SO.
- Permissões são observações no instante da consulta, não garantia de abertura futura.
- Windows foi executado de verdade; Linux, Termux e macOS não foram certificados aqui.
- O host não permitiu criar symlink: o teste específico foi pulado, não marcado
  como PASS. Validações canônicas não são sandbox contra trocas concorrentes de
  junctions por outro processo local.
- Movimento entre volumes faz copy/verify/remove; não é uma transação que isola
  escritores concorrentes. Overwrite legado de fs.copy permanece intencional.
- `fs.read` bruto, `fs.write` serializador e ByteBuffer preservam contratos antigos;
  para decoding estrito usar Core ou fs.readText. São adaptações distintas do mesmo backend.
- Novos Object têm ownership; esta entrega não elimina todos os padrões legados de memória.
- O gerador C++ standalone tem limitações anteriores de métodos/módulos. Não se
  afirma suporte completo de arquivos nesse backend apenas porque o interpretador passou.
- Nenhum watcher, lock público ou stream foi inventado para aumentar a contagem.

## 22. Quantidade total de recursos

| Medida | Quantidade |
| --- | ---: |
| Contratos canônicos do Core | 47 |
| Nomes PT / mapeamentos EN | 47 / 47 |
| Aliases EN adicionais distintos | 46 (info é compartilhado) |
| Nomes de método por módulo nativo compartilhado | 93 |
| Nomes de método na raiz de fs | 97 |
| Propriedades folder/pasta na raiz de fs | 2, mesma instância |
| Operações canônicas de diretório preservadas | 6 (12 nomes PT/EN) |
| Famílias canônicas: Core + appendBytes + diretórios | 54 |
| Backend de filesystem para Core e biblioteca | 1 |

`#file` herda os mesmos 97 métodos e dois aliases de pasta de `#fs`, sem outra
implementação. `arquivo`/`file` e aliases não são contados como novos algoritmos.

## 23. Status final por componente

| Componente | Status |
| --- | --- |
| 47 contratos do Core | Implementados; status individual na seção 6 |
| Alias PT/EN, argumentos e composição | Validados no runtime Windows |
| Fs avançado e compatibilidade #file | Implementados e testados; aviso legado intencional |
| Permissões e erros | Implementados; testes locais e limites explicitados |
| REPL / autocomplete / VS Code | Integrados; regressão e pacote local verificados |
| Docs / exemplos / snippets | Criados/atualizados e exemplos executados |
| Build, link, execução e instalação local | Concluídos |
| Publicação remota | Não realizada, conforme escopo |
| Symlinks privilegiados / outras plataformas / standalone | Limitações explícitas; sem certificação alegada |

Esta etapa entrega arquivos nativos utilizáveis no interpretador e REPL Windows,
com compatibilidade avançada preservada. Não declara o restante da linguagem
perfeito nem encobre os skips e a reexecução do teste de confirmação.
