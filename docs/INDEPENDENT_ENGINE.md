# JLScript Independent Engine

A receita C++ usa o executor do Universal Build 08 para localizar fontes, agendar tarefas, ler depfiles do GCC, reutilizar objetos e publicar os executáveis. No Windows x64, a receita atende aos alvos `jls` e `jls_sqlite`. O JLShell oficial inicia ao executar `jls` sem argumentos. O catálogo de completions versionado permite gerar o executável sem Node.js.

## Preparação no Windows

Use um `jls.exe` que já inclua o Independent Engine, com suas DLLs, como executável de bootstrap. O bootstrap deve estar fora de `build-native/` do checkout que ele vai compilar. Instale MSYS2 UCRT64 com GCC, binutils, OpenSSL, libarchive, zlib e libcurl. O projeto usa SQLite e o SDK WebView2 versionados em `third_party/`.

```powershell
$env:JLS_NATIVE_TOOLCHAIN = 'C:\msys64\ucrt64\bin'

jls -r build --independent --all --parallel auto
jls -r build --independent --target jls --status
jls -r build --independent --target jls --profile debug
jls .\src\ run build --independent --target jls
```

Se o checkout tiver um plano importado, `jls run build` continua aproveitando o plano e os artefatos existentes. Em um checkout sem plano, a CLI seleciona a receita pelo conjunto de arquivos oficiais. No Windows, `--all`, `--target jls_sqlite` e monitoramento contínuo escolhem a receita C++ quando ela está disponível. Passe `--independent` para selecioná-la explicitamente.

Os artefatos da receita ficam em `build-native/release/`, `build-native/debug/` ou `build-native/development/`. Use `--parallel auto` para limitar os processos pela CPU e RAM disponível. O estado, os diagnósticos de cada tarefa e os caches ficam em `.jls-native/` dentro de cada perfil. O link publica o PE após o linker terminar e mantém a versão anterior se falhar. As regras da receita podem produzir objetos incompatíveis com os de um plano importado, por isso as duas saídas têm diretórios próprios.

`jls run build auto --independent --target jls` monitora as fontes. No Windows, adicione `--background` para iniciar um build único e obter o PID e o caminho do log. Quando combinar com `auto`, indique `--once`.

## Aplicações e distribuição

`jls -r build --disc` e `jls -r build --dist` continuam usando os backends existentes do Universal Build. A seção `jlscript` do `package.json` configura a entrada, o identificador, o ícone declarado e o perfil. A distribuição acrescenta nome, versão, descrição, autor, entrada, plataforma e perfil ao arquivo `jls-app.json`. A plataforma opcional em `jlscript.platform` é `windows-x64` para DISC ou `wasm` para DIST. Um bloco `security` com permissões personalizadas continua sendo rejeitado enquanto o runtime empacotado não puder aplicá-las.

A receita nativa Windows precisa de GCC e binutils. A receita CMake continua atendendo às outras plataformas, à construção inicial de um bootstrap e aos alvos internos de teste. DIST WebAssembly requer Clang e wasm-ld. As rotinas legadas de importação e distribuição ainda usam as ferramentas Python correspondentes. O instalador Windows existente usa Inno Setup. Self-hosting continua experimental.

```powershell
.\installer\scripts\Build-WindowsInstaller.ps1 -BuildDirectory .\build-native\release
```

O instalador usa a mesma lista de DLLs que as receitas C++ e CMake.

## Teste de regressão

```powershell
python tests_oficioal/native_build/test_independent.py .\build\jls.exe
```

O teste cria um checkout temporário, compila o runtime oficial (que também abre o JLShell) e verifica binário, execução, cache, mudança de cabeçalho, adição e remoção de fonte e recuperação após erro. O Python executa o teste, enquanto a compilação é feita pela receita C++.

O teste histórico do build isolado antecede a unificação. A receita atual usa apenas jls.exe para CLI e JLShell, além de jls_sqlite.a. O build logo em seguida executou zero tarefas e reutilizou as 301. A revisão do cabeçalho de teste recompilou a unidade dependente e refez o link. Uma falha de compilação preservou o SHA-256 do executável.

O teste de distribuição executou um aplicativo DISC e gerou uma PWA com WebAssembly em segundo plano. Também validou o cache e a restauração da distribuição anterior após uma falha. O Inno Setup empacotou o runtime compilado pela receita C++.

## Universal Evolution V2

O executor preenche cada vaga de compilação assim que uma tarefa termina e suas dependências permitem iniciar outra. Uma tarefa demorada pode continuar em paralelo com várias tarefas curtas. Após uma falha, o executor espera as tarefas já iniciadas terminarem e preserva o estado das que concluíram com sucesso.

O build incremental usa as dependências registradas pelo compilador. A leitura global de conteúdo dos cabeçalhos fica reservada para tarefas sem um conjunto de dependências conhecido. O cache mantém as assinaturas compatíveis e evita regravar carimbos e hashes idênticos.

```powershell
$env:Path = 'C:\msys64\ucrt64\bin;' + $env:Path
$runner = '.\artifacts\independent-engine\runner-v2'
& "$runner\jls.exe" build --strict --fast-cache --parallel auto
& "$runner\jls.exe" build --stats
& "$runner\jls.exe" build --resume --strict --fast-cache --parallel auto
```

`build arquivo.jls` continua compilando aplicações. No checkout da linguagem, `build` aceita as opções do motor usadas por `run build`. `--stats` lê o último build concluído para o alvo e perfil informados. `--resume` usa o cache incremental das tarefas concluídas.

A cópia do runner fica fora do diretório de saída para que o Windows possa substituir `build/jls.exe` após o link. Prepare-a com `jls.exe` e as DLLs do build. Se o `jls` no PATH já contém esta versão e está em outra pasta, execute `jls build` diretamente.

Quando for necessário recuperar um plano legado a partir dos metadados de um build configurado, o importador aceita um destino alternativo e leitura somente do grafo. Por exemplo, `python tools/import_native_build.py --graph-only --output artifacts/plano-revisado.plan`. No Windows, as cópias reconhecidas do pós-link tornam-se tarefas nativas, e o linker publica o executável por troca atômica. Use o backend `--independent` em checkouts preparados para a receita C++.

O teste `python tests_oficioal/native_build/test_scheduler.py .\build\jls.exe` verifica a liberação de uma vaga antes de uma tarefa demorada terminar, a ordem das dependências, o cache, a retomada e as estatísticas.

No Windows, o teste controlado com dois processos passou de 5,39 s para 0,86 s. Com o cache quente no checkout do JLScript, a mediana de três execuções passou de 1,98 s para 1,76 s, com 284 tarefas reaproveitadas e zero recompilações. As medições registram o tempo de parede nesta máquina.

O teste `python tests_oficioal/native_build/test_publish_graph.py .\build\jls.exe` usa GCC e o linker reais para conferir a inclusão e a remoção de fontes num plano legado com publicação atômica.

## Compilar o SRC com a receita em JLScript

Execute a partir da raiz com um `jls.exe` de bootstrap que esteja fora do
diretório de saída. Assim o Windows pode substituir o executável no fim do link.

```powershell
$runner = (Get-Command jls -CommandType Application).Source
$env:JLS_BUILD_RUNNER = $runner
& $runner run .\src\selfhost\tools\build_src.jls -- compilar
```

A receita em JLScript usa o Native Build com modo estrito, cache e paralelismo
automático. Aceita `--jobs N`, `--status`, `--verify` e `--independent`.
O mesmo fluxo padrão pode ser executado com
`jls build --strict --fast-cache --parallel auto`.

As assinaturas do build agora usam o conteúdo de fontes, dependências e
artefatos. O modo rápido reutiliza o hash quando tamanho e data coincidem.
Com `--verify-cache`, o motor relê os arquivos e inclui dependências de
preprocessamento como arquivos `.def`. Um arquivo de entrada cujo conteúdo
continua igual pode mudar de data sem provocar recompilação.

O primeiro build rápido pode reaproveitar assinaturas anteriores válidas.
A primeira verificação por conteúdo recompila as tarefas herdadas desse
formato, porque alguns dos hashes de conteúdo ainda não existiam. A adição ou remoção
de um cabeçalho mantém a invalidação conservadora para cobrir buscas do
pré-processador, incluindo `__has_include`. O compilador C++ continua sendo
o GCC da toolchain configurada para o checkout.

Em um teste Windows com GCC real, tocar na data de um `.cpp` e de seu
cabeçalho, mantendo os bytes, passou de **0,720 s** e duas tarefas para
**0,083 s** e zero tarefas. Cada tempo é a mediana de três execuções.
No próprio checkout, o roteiro em JLScript concluiu em **2,12 s**,
com **283 tarefas em cache** e zero recompilações. A regressão também
alterou um `.def` preservando tamanho e data e confirmou que
`--verify-cache` refez o executável com o valor novo.
