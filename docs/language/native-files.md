# Arquivos nativos da JLScript

`arquivo` e `file` são namespaces do Core e não exigem import. Ambos expõem os
mesmos 47 contratos e aliases PT/EN. Existem 93 nomes distintos, pois `info`
tem a mesma grafia nos dois idiomas. Não são novas palavras-chave do parser.

```jls
arquivo.escrever("dados.txt", "Olá, JLScript!\n")
mostrar(file.read("dados.txt").aparar())
```

## Arquitetura e permissões

`runtime/files/file_service.*` é o backend comum de Core, `#fs` e do alias
deprecated `#file`. `file_platform.cpp` concentra criação exclusiva, substituição
atômica e metadata específica de plataforma. `file_methods.def` contém nomes,
parâmetros, retornos, capacidade e documentação das operações nativas. O runtime
registra `FunctionSpec` a partir dela; a extensão extrai a mesma tabela.

`PermissionBroker` foi movido para `runtime/security/`; o include antigo em
`application/cli/system/` encaminha para a implementação compartilhada. Programa
local explícito usa permissões normais do processo. Solicitações remotas são
negadas; integração não confiável é negada; contexto limitado valida caminhos
canônicos com o broker existente. Não foi criado servidor ou endpoint de arquivos.

O interpretador restrito da IA não recebe os namespaces de arquivos e continua
bloqueando imports de I/O. Esta API não concede autorização automática a agentes.
Validação por caminhos não substitui isolamento do sistema operacional contra
outro processo local que altere diretórios/junctions concorrentemente.

## Métodos

Todos os métodos abaixo existem nos dois namespaces; a tabela mostra a forma
convencional PT em `arquivo` e EN em `file`. Os parâmetros também aceitam aliases
PT, como `caminho`, `origem`, `destino`, `conteudo`, `linhas`, `texto` e `dados`.

| Português | Inglês | Parâmetros | Retorno | Contrato |
| --- | --- | --- | --- | --- |
| `arquivo.existe` | `file.exists` | `path` | `boolean` | Verifica se existe um arquivo regular; ausencia retorna false. |
| `arquivo.criar` | `file.create` | `path` | `boolean` | Cria arquivo vazio exclusivamente; existente retorna false sem truncar. |
| `arquivo.criarSeNaoExiste` | `file.createIfMissing` | `path` | `boolean` | Cria somente se faltar; retorna se foi criado. |
| `arquivo.ler` | `file.read` | `path` | `string` | Le texto UTF-8/UTF-16 validado, preservando espacos e quebras de linha. |
| `arquivo.lerTexto` | `file.readText` | `path` | `string` | Le texto e converte UTF-16 com BOM para UTF-8; remove somente BOM. |
| `arquivo.lerBytes` | `file.readBytes` | `path` | `list<number>` | Le bytes 0..255 em List real, ate 65536 itens no Core. |
| `arquivo.lerLinhas` | `file.readLines` | `path` | `list<string>` | Le linhas LF, CRLF ou CR sem delimitador; newline final nao cria item extra. |
| `arquivo.escrever` | `file.write` | `path,content` | `boolean` | Substitui todo o conteudo; cria pais ausentes. Conteudo deve ser String. |
| `arquivo.escreverBytes` | `file.writeBytes` | `path,bytes` | `boolean` | Grava lista de inteiros 0..255; nao converte valores implicitamente. |
| `arquivo.escreverLinhas` | `file.writeLines` | `path,lines` | `boolean` | Substitui por linhas String separadas e terminadas por LF. |
| `arquivo.adicionar` | `file.append` | `path,content` | `boolean` | Acrescenta sem truncar; cria se faltar. |
| `arquivo.adicionarLinha` | `file.appendLine` | `path,text` | `boolean` | Acrescenta texto e LF se ele nao terminar em CR ou LF. |
| `arquivo.limpar` | `file.clear` | `path` | `boolean` | Esvazia arquivo existente sem remove-lo; ausencia gera erro. |
| `arquivo.remover` | `file.remove` | `path` | `boolean` | Remove arquivo regular; ausencia retorna false; rejeita diretorios e links. |
| `arquivo.copiar` | `file.copy` | `source,destination` | `boolean` | Copia sem sobrescrever destino existente. |
| `arquivo.copiarSeExiste` | `file.copyIfExists` | `source,destination` | `boolean` | Copia sem sobrescrever; origem ausente retorna false. |
| `arquivo.mover` | `file.move` | `source,destination` | `boolean` | Move sem sobrescrever; entre volumes copia, verifica e so entao remove origem. |
| `arquivo.renomear` | `file.rename` | `path,name` | `boolean` | Renomeia no mesmo diretorio; novo nome nao aceita caminho. |
| `arquivo.tamanho` | `file.size` | `path` | `number` | Tamanho em bytes de um arquivo regular. |
| `arquivo.vazio` | `file.empty` | `path` | `boolean` | Verifica tamanho zero de arquivo existente. |
| `arquivo.extensao` | `file.extension` | `path` | `string` | Extensao incluindo ponto; nao exige existencia. |
| `arquivo.nome` | `file.name` | `path` | `string` | Nome final do caminho; nao exige existencia. |
| `arquivo.nomeSemExtensao` | `file.stem` | `path` | `string` | Nome sem a ultima extensao: arquivo.tar.gz resulta arquivo.tar. |
| `arquivo.diretorio` | `file.directory` | `path` | `string` | Diretorio pai do caminho, sem consultar conteudo. |
| `arquivo.absoluto` | `file.absolute` | `path` | `string` | Caminho absoluto com normalizacao lexical. |
| `arquivo.relativo` | `file.relative` | `path,base` | `string` | Caminho relativo a base; erro se volumes forem incompativeis. |
| `arquivo.modificadoEm` | `file.modifiedAt` | `path` | `FileDate` | Data civil local da ultima modificacao, campos PT/EN e epochMs. |
| `arquivo.criadoEm` | `file.createdAt` | `path` | `FileDate|null` | Criacao real quando a plataforma fornece; null quando indisponivel. |
| `arquivo.acessadoEm` | `file.accessedAt` | `path` | `FileDate` | Data local de acesso, sujeita a politica de atualizacao do filesystem. |
| `arquivo.info` | `file.info` | `path` | `FileInfo` | Metadata real com nomes PT/EN; ausencia indicada por exists/existe false. |
| `arquivo.tipo` | `file.type` | `path` | `string` | Retorna file, directory, special ou missing. |
| `arquivo.permissoes` | `file.permissions` | `path` | `FilePermissions` | Capacidades efetivas de leitura, escrita e execucao neste processo. |
| `arquivo.legivel` | `file.readable` | `path` | `boolean` | Verifica se o processo pode abrir o arquivo para leitura agora. |
| `arquivo.gravavel` | `file.writable` | `path` | `boolean` | Verifica abertura para escrita sem alterar conteudo. |
| `arquivo.oculto` | `file.hidden` | `path` | `boolean` | Atributo Hidden no Windows; nome iniciado por ponto no POSIX. |
| `arquivo.comparar` | `file.compare` | `left,right` | `number` | Comparacao binaria lexicografica em blocos; retorna -1, 0 ou 1. |
| `arquivo.igual` | `file.equals` | `left,right` | `boolean` | Compara tamanhos e depois conteudo em blocos, sem carregar tudo. |
| `arquivo.buscarTexto` | `file.findText` | `path,text` | `list<FileOccurrence>` | Ocorrencias sobrepostas com linha/coluna Unicode a partir de 1; busca streaming. |
| `arquivo.substituirTexto` | `file.replaceText` | `path,oldValue,newValue` | `number` | Substitui ocorrencias nao sobrepostas atomicamente, preservando encoding/BOM. |
| `arquivo.contarLinhas` | `file.countLines` | `path` | `number` | Conta linhas em streaming; vazio retorna 0; LF/CRLF/CR sao delimitadores. |
| `arquivo.contarPalavras` | `file.countWords` | `path` | `number` | Conta grupos separados por whitespace Unicode, como String.palavras. |
| `arquivo.contarCaracteres` | `file.countCharacters` | `path` | `number` | Conta pontos de codigo Unicode em streaming, sem contar BOM. |
| `arquivo.codificacao` | `file.encoding` | `path` | `string` | Detecta utf-8, utf-8-bom, utf-16-le, utf-16-be ou unknown/binary. |
| `arquivo.eTexto` | `file.isText` | `path` | `boolean` | Heuristica conservadora: encoding valido sem NUL/controles binarios. |
| `arquivo.eBinario` | `file.isBinary` | `path` | `boolean` | Inverso de isText; nao e detector universal de formatos. |
| `arquivo.temExtensao` | `file.hasExtension` | `path,extension` | `boolean` | Compara extensao ASCII sem diferenciar maiusculas, em todas as plataformas. |
| `arquivo.temConteudo` | `file.contains` | `path,text` | `boolean` | Busca texto em streaming e para na primeira ocorrencia. |

## Criação e alterações

- `create` e `createIfMissing` são exclusivos e retornam `false` se o arquivo já
  existir. Nunca truncam o conteúdo existente.
- `write`, `writeBytes` e `writeLines` substituem conteúdo; `append` cria se
  faltar e acrescenta sem truncar. Pais ausentes são criados, como na biblioteca
  anterior. Listas e textos são validados antes de iniciar a escrita.
- `appendLine` acrescenta LF se o texto não terminar em CR ou LF. Não remove
  espaços nem altera os delimitadores que já pertencem ao texto.
- `writeLines` grava cada String seguida de LF. Se uma String já contiver
  delimitador, ele pertence ao conteúdo e será preservado.
- `clear` exige arquivo existente e o mantém vazio. `remove` retorna `false`
  para ausência; diretórios e symlinks não são removidos por essa operação.
- Cópia e movimentação do Core recusam destino existente. Entre volumes, move
  faz cópia, comparação em blocos e só então remove a origem. Falha pode deixar
  uma cópia de destino; não apaga a origem sem confirmar os dados.
- `rename` aceita somente novo nome, mantendo a pasta. Para outro caminho, use
  `move`. Não há sobrescrita silenciosa no Core.
- Escrita normal não é transacional. `replaceText` usa temporário exclusivo no
  mesmo diretório, sincroniza conteúdo e substitui atomicamente. Preserva BOM,
  encoding e permissões do original quando a plataforma oferece essa operação.

## Texto, linhas e bytes

Leitura de texto aceita UTF-8 válido, UTF-8 com BOM, UTF-16 LE e BE com BOM.
O retorno é String UTF-8, sem BOM, com whitespace e newlines preservados.
UTF-16 sem BOM não é adivinhado. Bytes inválidos, NUL e controles binários geram
`FileEncodingError`, recomendando `readBytes`. Não há detector universal de encoding.

`readLines` aceita LF, CRLF e CR, removendo delimitadores. Arquivo vazio retorna
lista vazia; delimitador final não cria linha extra. `countLines` segue a mesma
regra. Palavras seguem whitespace Unicode de `String.palavras`; caracteres são
pontos de código, não bytes ou grafemas. `findText` retorna ocorrências
sobrepostas com `linha`/`line` e `coluna`/`column`, iniciando em 1. Substituições
são não sobrepostas e retornam a quantidade alterada. Alvo vazio é rejeitado.

Core `readBytes` retorna List real de números inteiros 0..255. Core `writeBytes`
aceita apenas List de inteiros nesse intervalo. `readLines`, buscas e metadata
retornam valores reais com Collections, acesso a propriedades e ownership dos
novos resultados; não são representações JSON.

## Limites

- Texto: 8 MiB de entrada e resultado decodificado, no máximo.
- `JLS_FILE_MAX_READ_BYTES` permite reduzir o limite entre 1 e 8388608 bytes;
  valor inválido gera erro. Não permite aumentar os limites do runtime.
- Listas nativas: 65536 itens. Core `readBytes` respeita esse teto.
- Scan de contagem, encoding e busca: até 32 vezes o limite de leitura, em
  streaming; máximo padrão de 256 MiB. Busca encerra cedo quando aplicável.
- Igualdade e comparação binária trabalham em blocos de 64 KiB, sem carregar
  arquivos inteiros. Valores maiores que a precisão inteira exata do runtime
  não são apresentados como tamanhos exatos pelo Core.
- Para buffers binários maiores, `#fs.readBytes` preserva o ByteBuffer existente
  da biblioteca, limitado a 32 vezes o limite configurado de leitura.

## Metadata e caminhos

`info` possui campos PT/EN: nome/name, caminho/path, tamanho/size, tipo/type,
extensao/extension, pasta/folder, existe/exists, legivel/readable,
gravavel/writable, oculto/hidden, permissoes/permissions e timestamps.
Tipo pode ser `file`, `directory`, `special` ou `missing`; `exists` do Core
considera arquivos regulares, enquanto `info.exists` informa existência do caminho.

Datas usam o mesmo conversor civil de `tempo.agora()`/`time.now()`, com campos
PT/EN e `epochMs` nos resultados de arquivos. Windows fornece criação real;
Linux/POSIX sem birth time retorna `null` para criação, sem confundir com ctime.
Horário de acesso depende da política de atualização do filesystem.

Permissões indicam capacidade de acesso do processo naquele instante, podendo
ser afetadas por locks. Não garantem sucesso de uma operação futura. Hidden usa
atributo real no Windows e ponto inicial do nome no POSIX.

`extension` inclui ponto; `stem` remove só a última extensão. Extensões são
comparadas sem diferenciar ASCII maiúsculo/minúsculo em todas as plataformas.
`absolute` normaliza lexicalmente; `relative` usa a base fornecida e retorna
separador `/`. Helpers de caminho não exigem que o arquivo exista.

Caminho vazio, NUL, UTF-8 inválido, dispositivos, ADS e UNC/rede no Windows são
rejeitados. `.` e `..` não são destruídos por substituição de strings; contexto
limitado usa validação canônica. Leitura local explícita pode seguir symlink de
arquivo; alterações do Core recusam symlinks no destino/arquivo alterado.

## Erros

`FileNotFoundError` mantém JL005. Argumentos/limites/caminhos inválidos usam
JL013, tipos de arquivo e encoding usam JL004. Falhas operacionais de filesystem
usam JL852 com categoria específica: FileExistsError, FilePermissionError,
FileReadError, FileWriteError, FileBusyError ou FileOperationError. O objeto de
erro mantém `category`/`categoria`, função e contexto; não expõe HANDLE ou errno.
Erros de binding seguem `FunctionSpec` existente, inclusive tipo inválido como
erro de argumento. Não são classificados como erro interno da linguagem.

## #fs e compatibilidade

Veja [migração de #file para #fs](../migration/file-to-fs.md). A biblioteca avançada
está em `src/std/fs/fs_module.*`. `#file` resolve para a mesma instância de `#fs`
no registry e avisa uma vez por execução/interpretador. Não existe outra cópia
da biblioteca.

`#fs` preserva ByteBuffer, appendBytes e os métodos de `fs.folder`/`fs.pasta`.
Os métodos de pasta incluem busca e listagem com filtros, criação e remoção
recursiva explícita e `fs.observar` com notificações nativas no Windows. O
FileService é compartilhado com o Core. Consulte [Core e bibliotecas](../LIBRARIES_CORE.md).

`fs.read` preserva leitura bruta com retorno String e `fs.write` preserva
serialização. `fs.copy` só substitui o arquivo quando recebe `{overwrite: true}`.
Use `fs.readText` para decodificar o conteúdo.
`fs.readBytes`/`writeBytes` preservam ByteBuffer; o Core usa List de bytes.

## Compilação e plataforma

O recurso é nativo do runtime C++ e funciona em `.jls` e no REPL. O gerador C++
standalone anterior ainda possui limitações de chamadas de métodos e módulos;
esta fase não apresenta esses métodos como traduzidos para esse backend.
Windows é a plataforma de validação desta entrega; os caminhos POSIX do código
não equivalem a uma certificação de execução em Linux/Termux/macOS.
