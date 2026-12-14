# DIAGNÓSTICO DAS BIBLIOTECAS — PARTE 6

Data: 12/11/2026. Projeto: `D:\JLScripter`. Plataforma verificada: Windows x64.
Versão mantida: **JLScript 3.2.0**. Compilador: GCC/UCRT 16.1.0, C++17,
Release com `-Wall -Wextra -Wpedantic -Werror` e hardening existente.
Dependências observadas: OpenSSL 3.6.3, libarchive 3.8.7, zlib 1.3.2.

## Escopo e evidências

- 4 bibliotecas, **25 operações originais / 41 caminhos públicos**, contando aliases.
- **8 arquivos originais das bibliotecas lidos integralmente antes das alterações**;
  outros **36 arquivos de suporte, integração, documentação e testes consultados**.
  Inventário: `artifacts/libraries-part6/audit-inventory.json`.
- 5 arquivos internos adicionados, 2 arquivos de testes adicionados; nenhum comando
  público original removido. O catálogo gerado confirma 41/41 caminhos preservados.
- Após a inclusão de senha, há 27 operações distintas e 49 caminhos públicos nas
  quatro bibliotecas. Os oito novos caminhos são os aliases de `senha/password`
  e `criar/hash`, `verificar/verify` para duas operações.
- **9 falhas reproduzidas na implementação anterior**, discriminadas abaixo.
  O registro separa comportamento observado de riscos identificados por inspeção.
- Código original preservado em `artifacts/libraries-part6/baseline-source.zip`,
  com hashes em `baseline-source.json`. Os testes anteriores usam o executável
  anterior identificado por SHA-256, exclusivamente em diretórios temporários.

Reproduções: `baseline-reproductions.json` e `baseline-supplement.json`, na pasta
`artifacts/libraries-part6`. Nenhum arquivo pessoal foi usado/substituído e nenhum
conteúdo de arquivo compactado foi executado.

## Falhas confirmadas e correções

| ID | Biblioteca / causa confirmada | Correção e validação | Compatibilidade |
|---|---|---|---|
| C1 | `compress.extract` seguia junction preexistente e escrevia fora do destino. A versão anterior retornou sucesso e criou o arquivo no alvo externo controlado. | Rejeição de symlinks/reparse points em componentes, travas de diretórios no Windows sem compartilhamento de exclusão, staging privado e proteções do libarchive. O teste real com junction agora bloqueia e mantém o alvo intacto. | Caminhos redirecionados por links passam a ser rejeitados explicitamente. |
| C2 | GZIP com CRC modificado era aceito e devolvia conteúdo. | Codec zlib verifica CRC e tamanho de cada membro, EOF, truncamento e lixo ao final; testes com corrupção, membros concatenados e destino anterior preservado. | GZIP inválido passa a falhar; membros válidos concatenados continuam aceitos. |
| C3 | Extração sobrescrevia arquivo anterior silenciosamente: `KEEP` virava `REPLACED`. | `overwrite: false` por padrão, preflight completo e publicação após validar todo o arquivo. Sobrescrita explícita usa backup/renomeação e rollback. Teste de arquivo Windows bloqueado verifica restauração real após falha durante publicação. | Para substituir arquivos, informar `overwrite/sobrescrever: true`. |
| C4 | Conversão XML compacta concatenava texto misto, perdendo a ordem: `<r>A<b>B</b>C<i/>D</r>` agrupava `ACD`. | Modo ordenado preserva sequência, atributos, nomes, texto, CDATA, comentários e instruções. Teste compara a árvore antes/depois do roundtrip. Modo antigo emite aviso para conteúdo misto significativo. | Formato compacto mantido; preservação de ordem é opt-in. |
| C5 | Busca textual de DTD bloqueava `<!DOCTYPE` literal em CDATA. | Reconhecimento estrutural: comentários/CDATA aceitam o texto literal; DTD/ENTITY estruturais continuam bloqueados. | Corrige falso positivo sem habilitar entidades externas. |
| C6 | XML aceitava atributos sem separação: `<r a="1"b="2"/>`. | Parser exige espaço entre atributos, mantendo aspas, duplicidade e fechamento estritos. Testes incluem localização no documento. | XML malformado antes aceito agora gera JL003. |
| C7 | CSV aceitava cabeçalho vazio e criava propriedade de nome vazio. | Rejeição de nomes vazios, somente espaços ou duplicados, com contexto de localização. | Corrigir o cabeçalho do CSV; não se inventam nomes silenciosamente. |
| C8 | Exportação CSV descartava chaves adicionais de objetos sem avisar. | Sem seleção explícita, linhas devem ter as mesmas colunas. Com `columns/colunas`, a seleção/ordem é intencional. Teste verifica preservação do arquivo anterior em caso de erro. | Exportação parcial exige seleção explícita. |
| C9 | `xml.save` gravava STRING inválida como `<r>` sem validar. | Validação completa antes da escrita atômica; teste físico confirma que XML anterior permanece intacto. | STRING precisa conter documento XML válido. |

C1 é uma vulnerabilidade de contenção confirmada. C2 é uma falha de integridade
confirmada, relevante ao processamento de conteúdo não confiável. C3/C8 causavam
perda de dados. CRC32 não autentica autoria: um ZIP/GZIP com CRC válido continua
sendo conteúdo não confiável.

## Achados por inspeção e fortalecimento

### `#crypto`

Arquivo de integração: `src/std/crypto/crypto_module.cpp`.
Derivação de senhas: `src/std/crypto/password_hash.cpp/.hpp`.

- Chamadas OpenSSL que recebem `int` têm conversão verificada; AES processa blocos
  de 1 MiB. Entradas criptográficas limitadas a 64 MiB, pacotes Base64 também
  limitados antes da decodificação. Não foi alocado um buffer de vários GiB para
  tentar reproduzir overflow; o caminho público foi limitado antes da conversão.
- O gerador `random` **já tinha limite de 1 MiB**. Essa proteção foi preservada,
  adicionando rejeição explícita de NaN/infinito e mantendo verificações inteiras.
- AES mantém chave de 32 bytes, nonce CSPRNG de 12 bytes e tag de 16 bytes.
  A autenticação antiga já era verificada antes de retornar plaintext; isso foi
  preservado. O novo cabeçalho `JLS-AES:1:A256GCM:12:16:` entra no AAD, impedindo
  remoção/alteração do cabeçalho sem falhar autenticação. Leitura antiga mantida.
- Buffers temporários de chave e plaintext usam `OPENSSL_cleanse` em RAII;
  contexto EVP e recursos OpenSSL têm liberação automática. Não há impressão de
  chaves, senhas ou plaintext de autenticação malsucedida nos diagnósticos.
- Senhas: Argon2id quando disponível, scrypt como fallback do OpenSSL. Salt de
  16 bytes, resultado de 32 bytes, registro versionado e comparação
  `CRYPTO_memcmp`. Custos são validados antes de executar KDF.
- Argon2id: padrão 65536 KiB / 3 iterações / 1 lane; intervalo 19456..131072 KiB,
  2..6 iterações e 1..4 lanes, execução em uma thread. Scrypt fixo N=131072/r=8/p=1,
  teto de memória interno de 160 MiB. Senha limitada a 1 MiB, registro a 256 bytes.
- SHA-1 é preservado por compatibilidade, sem recomendá-lo para senhas ou novas
  aplicações que dependam de resistência a colisões.

Validação: vetores SHA/HMAC, UUID v4, formato aleatório/Base64, AES antigo gerado
independentemente via EVP, vetor GCM vazio, AES novo, Unicode/NUL e entrada acima
  de 2 MiB, chave/nonce/ciphertext/tag/cabeçalho adulterados, limites, hash de senha,
  salt distinto, scrypt e vetor Argon2id conferido com a CLI OpenSSL.

### `#compress`

`compress_module.cpp` mantém os adaptadores públicos. `archive_service.cpp/.hpp`
centraliza limites, nomes, staging, publicação e rollback. `gzip_codec.cpp` separa
a validação GZIP para não depender do filtro que ignorava CRC.

- `..`, caminhos absolutos, drives, UNC, separadores Windows/Linux, ADS, nomes
  reservados/ambíguos e nomes inválidos são tratados antes de escrever.
- Links simbólicos/hard links declarados no arquivo e entradas especiais são
  rejeitados. Hard link já existente no destino não permite sobrescrita implícita;
  sobrescrita autorizada substitui a entrada, mantendo o inode externo intacto.
- Extração usa `SECURE_SYMLINKS`, `SECURE_NODOTDOT`, `NO_OVERWRITE`, `SAFE_WRITES`.
  Não se usa `SECURE_NOABSOLUTEPATHS` no writer porque ele recebe um caminho
  absoluto confiável de staging, construído a partir de nomes relativos validados.
  Não se restaura `PERM`, dono, ACL ou bits privilegiados fornecidos pelo arquivo.
- Entradas são escritas em staging exclusivo com nome criptograficamente
  imprevisível. Libarchive é fechado/verificado antes de publicar. Destino novo
  é publicado por renomeação; mesclagem em destino existente usa preflight e
  rollback. Falha na restauração preserva a pasta de recuperação e a informa.
- Limites padrão: entrada compactada 64 MiB; 10000 entradas; saída total 256 MiB;
  arquivo individual 64 MiB; profundidade 32; expansão 1000; 30000 ms;
  sobrescrita desabilitada. Limites são aplicados durante leitura/escrita, não
  apenas no tamanho anunciado no cabeçalho. Tempo/cancelamento também são
  checados ao enumerar origem e publicar arquivos; rollback prioriza restaurar dados.
- `list` lê/verifica conteúdo, em vez de pular dados e ignorar falha de cabeçalho.
  ZIP precisa ter EOCD completo; padding nulo de até 10240 bytes usado pelo writer
  antigo é aceito. O writer novo evita esse padding. Erros não viram EOF normal.
- Criação preserva estrutura, arquivos/diretórios vazios; impede que a saída fique
  dentro da origem. Unicode Windows usa UTF-8 em locale **da thread**, sem alterar
  o locale global, e caminho wide no writer de disco. Leituras/escritas reutilizam
  FileService. Arquivo de saída só é publicado após fechamento correto.
- Pai do destino deve existir. Arquivos grandes exigem configurar limites
  explicitamente; não se promete compactação ilimitada ou streaming sem buffers.

### `#csv`

Arquivo: `src/std/csv/csv_module.cpp`. Compartilha FileService, FunctionSpec e
UTF-8 do Core. As opções são validadas em um lugar para leitura/escrita.

- Mantidos strings padrão, ordem, campos vazios, aspas escapadas, BOM, EOF sem
  newline, CRLF e conteúdo multilinha; não se atribui esses recursos às correções.
- Parser entrega cada linha lógica internamente ao consumidor, sem construir uma
  segunda tabela completa. A API pública continua retornando lista limitada.
- Conversão de tipos, seleção/ordem de colunas, campos obrigatórios, limite de
  registros e proteção de fórmulas são opcionais e têm aliases PT/EN.
- Exportação limita texto e valida todos os registros antes de escrita atômica.
  Fórmulas não são modificadas por padrão. Quando habilitada, a proteção adiciona
  apóstrofo aos prefixos documentados. Limite padrão: 100000 registros, 1024 colunas,
  texto do Core padrão 8 MiB; valores máximos e semântica em `docs/modules.md`.

### `#xml`

Arquivo: `src/std/xml/xml_module.cpp`. Reutiliza UTF-8 e FileService do Core;
não foi adicionado parser/renderizador externo ou nova dependência XML.

- DTD/XXE **já eram bloqueados**. Não foi demonstrada leitura externa por XXE na
  versão antiga. A correção substitui busca textual imprecisa por reconhecimento
  estrutural e preserva a rejeição de entidades desconhecidas.
- Validação de caracteres e nomes XML 1.0 Unicode; entidades numéricas exatas;
  normalização CR/CRLF; fechamento, raiz única, comentários e instruções estritos.
- Entrada/saída limitadas pelo teto de texto do Core; 128 níveis; padrão 100000
  nós, incluindo atributos/textos/comentários/instruções. Serialização limitada e
  com detecção de ciclos, em vez de recursão sem proteção.
- Modo compacto preservado, com aviso sobre perda de posição no conteúdo misto.
  Modo ordenado preserva estrutura e conteúdo; não promete identidade byte a byte.
  Prefixos e declarações de namespaces são preservados; não há validação XSD nem
  validação semântica de vinculação de namespace.
- Contexto de documento em `JLRuntimeError` é propagado ao diagnóstico oficial.
  A tela apresenta arquivo/linha/coluna do XML/CSV e não apresenta trecho de JLS
  com a posição de um documento externo. `catch` também recebe localização PT/EN.

## Organização e dependências

Arquivos de integração alterados por necessidade do contrato:

- `CMakeLists.txt`: OpenSSL mínimo 3.0 declarado para EVP_KDF, zlib explícita, alvo nativo de testes e teste de integração;
  o teste antigo de autenticação passa a exigir `CryptoAuthenticationError`,
  substituindo o antigo fallback genérico JL010.
- `src/diagnostics/runtime_error.hpp`, `jerror.hpp`, `jerror.cpp`: localização de
  documento de dados, mantendo o renderizador único.
- `src/runtime/interpreter/control_flow.cpp`: campos de localização no `catch`.
- `vscode-extension/generated/library-metadata.json` e snapshot de completion
  nativo: regenerados a partir das APIs reais, preservando aliases e ampliando
  assinaturas com opções/senha. O gerador e a arquitetura do editor não mudaram.
- `docs/modules.md`, `docs/dependencies.md`: interfaces, opções, limites e migração.
- Testes novos: `tests/integration/runtime/test_libraries_part6.py` e
  `tests/unit/libraries_part6_test.cpp`.

O interpretador, parser/AST da linguagem, imports, registro de módulos, dependências
públicas entre bibliotecas, IA e recursos visuais não foram reestruturados.
As bibliotecas continuam independentes de `#fs` no código do usuário: usam o serviço
interno compartilhado. Não é necessário importar `#fs` para abrir um CSV/XML/ZIP.

**Zlib:** já era distribuída como `zlib1.dll`, via libarchive. A dependência direta
agora é explícita porque a reprodução confirmou ausência de verificação de CRC no
caminho GZIP anterior. Não se trocaram OpenSSL/libarchive nem se desabilitou SSL.

## Comandos e validação

```powershell
$env:PATH = 'C:\msys64\ucrt64\bin;' + $env:PATH
cmake --build build --parallel 4
ctest --test-dir build --output-on-failure -j 1
npm --prefix vscode-extension run compile
npm --prefix vscode-extension test
build\jls.exe --version
build\jls.exe --no-color run artifacts\libraries-part6\parte6_demo.jls
```

- Primeira regressão completa: **150/150 suítes CTest aprovadas**, 0 falhas.
- Testes focados após correções: **10/10 aprovados** (incluem integrações existentes,
  bytes, regressões de src e testes novos).
- Suíte Python nova: **43 testes reais** na versão final (resultado final abaixo).
- Alvo nativo: **619 verificações aprovadas**, incluindo 200 ciclos de falhas com
  contador de handles Windows estável. Isso não equivale a uma análise completa de
  vazamento de heap.
- Extensão: compilação/validação JavaScript/JSON e todos os scripts de `npm test`
  aprovados; exemplos e templates reais também verificados pelo teste existente.
- Exemplo físico: `parte6_demo.jls` gerou `demo/dados.csv`, `demo/cartao.xml`,
  `demo/dados.zip` e `demo/extraido/dados.csv`. Saída em `demo-build.log`.
  Mostra Unicode AES, verificação de senha, código `00123` preservado, conversão
  opcional de idade e texto misto XML na ordem original.

### Limitações de execução / não executados

1. **ASan/UBSan:** não executados com este toolchain. A configuração real em
   `artifacts/libraries-part6/sanitizer-probe.log` foi recusada pela regra existente
   do CMake para MinGW. Não se desativou essa proteção nem se trocou compilador.
2. **Linux:** não executado; não foi identificado ambiente Linux/WSL utilizável.
   O código tem caminhos POSIX, mas não se declara compatibilidade testada em Linux.
3. **Disco fisicamente cheio/quebra de energia:** não simulados no computador do
   usuário. Falha real de escrita/publicação por sharing mode Windows foi testada,
   com verificação de rollback e ausência de arquivos parciais.

## Riscos residuais e próximos cuidados

- Não existe promessa de ausência absoluta de vulnerabilidades. Libarchive,
  OpenSSL/zlib e o runtime precisam continuar recebendo atualizações e testes.
- A contenção não transforma operações locais em sandbox contra um processo
  malicioso com os mesmos privilégios. Windows mantém travas dos diretórios
  existentes do destino; no POSIX ainda é necessária validação prática e análise
  de corrida com descritores ancorados (`openat`/equivalentes) antes de garantir
  resistência a substituição concorrente de diretórios.
- Mesclagem de múltiplos arquivos com rollback não é uma transação durável diante
  de desligamento forçado. Locks externos podem impedir recuperação/limpeza; o
  caminho de recuperação é preservado quando restauração falha. Temporários podem
  exigir limpeza manual após interrupção abrupta.
- O cancelamento é cooperativo entre blocos/operações. Uma chamada bloqueante do
  sistema de arquivos ou de uma biblioteca externa pode atrasar sua observação.
- Cifras e hashes em strings do JLScript podem ter cópias imutáveis no runtime.
  A limpeza protege temporários controlados, sem garantir apagar toda cópia de um
  segredo na memória do processo. Salts/nonce não são chaves secretas.
- KDF tem custos limitados, mas não fornece limite global de tentativas por cliente;
  aplicações servidoras precisam controlar concorrência/rate limit.
- Proteção CSV de fórmulas é opt-in e específica à exportação; não é garantia
  universal para todos os programas de planilha e regravações.
- XML compacto continua sendo formato de conveniência, não representação sem perdas.
  Para conteúdo misto use `preserveOrder`; representação ordenada não preserva
  grafia lexical de entidades, aspas ou tag vazia.

## Referências primárias consultadas

- [OpenSSL — EVP_KDF Argon2](https://docs.openssl.org/3.6/man7/EVP_KDF-ARGON2/).
- [Libarchive — writer ZIP](https://github.com/libarchive/libarchive/blob/master/libarchive/archive_write_set_format_zip.c).
- [Libarchive — extração Windows](https://github.com/libarchive/libarchive/blob/master/libarchive/archive_write_disk_windows.c).
- [Zlib — manual oficial](https://zlib.net/manual.html).
- [W3C — XML 1.0](https://www.w3.org/TR/xml/).

As fontes externas orientam contratos. Os resultados de segurança descritos acima
vêm das reproduções e da execução local, não de suposições sobre as dependências.

## Resultado final da entrega

**Concluído e executado no Windows.** A compilação final inclui checagem
cooperativa também durante enumeração/publicação. A última regressão executou
**150/150 suítes CTest aprovadas, 0 reprovadas, em 308,05 s**. Nela estão incluídos
**43/43 testes novos de integração** e **619 verificações nativas**, todos aprovados.
Os três cenários não executados estão discriminados na seção de limitações;
nenhum teste falhou ou foi desabilitado para fazer essa regressão passar.

`jls --version`: **JLScript 3.2.0**.

Executáveis atualizados e com o mesmo SHA-256:

- `D:\JLScripter\build\jls.exe`
- `D:\JLScripter\bin\jls.exe`
- `C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe`

SHA-256: `153a3b7207b259bb4b137e65cd5ca6db7754a435cc95b2572961fdf6c0843ff5`.

O executável instalado executou o exemplo físico `parte6_demo.jls` com saída
verificada (`demo-installed.log`):

```text
ação 😀
true
[{"nome":"Lucas","codigo":"00123","idade":20}]
<cartao>Olá <nome>JLScript</nome>!</cartao>
[{"nome":"Lucas","codigo":"00123","idade":"20"}]
[dados.csv]
```

O pacote `vscode-extension/dist/jlscripter-3.2.0.vsix` foi recompilado e instalado
localmente com sucesso. O catálogo instalado foi comparado byte a byte com o VSIX
e o catálogo do projeto. Recarregar a janela do VS Code carrega o novo catálogo
na sessão do editor já aberta. Não foi feita publicação no Marketplace. Registros completos: `ctest-delivery.log`, `build-delivery.log`,
`editor-delivery.log`, `vsix-package.log`, `delivery-manifest.json` e
`contracts-verified.json`. O binário anterior foi preservado em
`runtime-before-part6.exe` para recuperação; o código original também foi preservado.

Pendências dependentes de outro ambiente: executar ASan/UBSan com toolchain
suportado, validar Linux e ensaiar falha física de armazenamento em ambiente de
falhas controladas. Não há dependência de credenciais ou servidor externo para
usar as quatro bibliotecas corrigidas neste Windows.

Verificação adicional de diff: foram observadas seis linhas de whitespace em regiões preexistentes do CMake (fora das alterações desta tarefa). Não representam erro de compilação; foram mantidas para evitar limpeza alheia ao escopo. A configuração final com OpenSSL mínimo 3.0 foi novamente compilada em `build-contract-check.log`.
