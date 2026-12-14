# Bibliotecas oficiais JLScript

Bibliotecas oficiais usam `import #nome`. O alias pode ser declarado com
`como` ou `as`, inclusive em importações múltiplas:

```jls
import [#file como arquivo, #database como db, #env, #log]
import [#csv as table, #json as data]
```

Quando há alias, somente o alias é criado no escopo. Os valores retornados são
valores JLScript reais (objeto, lista, número, booleano ou texto), não JSON
disfarçado de string. Falhas entram no diagnóstico oficial JLScript.

As bibliotecas estabilizadas convergem os nomes PT/EN para a mesma função
nativa. Exemplos: `file.ler/read`, `database.buscar/query`,
`process.executar/run`, `thread.esperar/wait` e
`crypto.aes.criptografar/encrypt`. O teste `official_library_aliases_en`
exercita esses aliases pela CLI real; não existem duas implementações por idioma.

## Entrada nativa

`chat(prompt)` e `ler(prompt)` não exigem import. A chamada exibe o prompt
exatamente como recebido, faz flush, lê uma linha e retorna uma String real.
Espaços são preservados; somente o terminador de linha é removido. EOF gera
diagnóstico de entrada. `mostrar` apenas exibe o valor já armazenado.

```jls
va senha = "12345"
va resposta = chat("Digite a senha: ")
se (resposta == senha) { mostrar("certa") } senao { mostrar("errada") }
```

## `#math`

Métodos com retorno podem ser usados diretamente ou guardados em variáveis.
Os aliases PT/EN compartilham a implementação. `PI` e `E` são constantes numéricas.
`subtrair/subtract(a, b)` recebe dois números, vetores ou matrizes compatíveis;
`subtrair(10 - 2)` contém apenas um argumento e gera erro de assinatura.
`exibir/display` é um procedimento de saída; use `formatar/format` para obter texto.
`identidade/identity` aceita dimensões inteiras de 1 a 1024.

```jls
import #math
va raiz = math.raiz(81)
va media = math.media([5, 10, 15, 20])
va produto = math.produtoEscalar([1, 2, 3], [4, 5, 6])
va determinante = math.determinante([[1, 2], [3, 4]])
mostrar(raiz, media, produto, determinante)
```

## Tempo nativo

`tempo.agora()` e `time.now()` retornam o objeto de data/hora local. O seletor
nativo `hr`, sem aspas, seleciona a hora: `va hora = tempo.agora(hr)` retorna
NUMBER integral de 0 a 23. `time.now(hr)` oferece o mesmo comportamento em inglês.
Strings como `"hr"` não são seletores. A sintaxe de duração `1 hr` permanece.

## `#file`

Arquivos: `ler`, `escrever`, `adicionar`, `existe`, `copiar`, `mover`,
`excluir`, `tamanho` e `info`. Diretórios ficam em `file.pasta`: `criar`,
`listar`, `excluir`, `existe`, `copiar` e `mover`.

```jls
import #file como arquivo
arquivo.escrever("dados.txt", "Olá")
mostrar(arquivo.info("dados.txt").tamanho)
```

`ler/read` devolve o conteúdo de um arquivo existente; não abre janela ou
seletor e não cria arquivos. O exemplo `file.ler(".../nao-existe.txt")` deve
gerar `JL005` se esse caminho estiver ausente. Testes chamados `*_error.jls`
incluem falhas intencionais, não são exemplos de programas sem erro.
Use `examples/files/text_file.jls` para criar/escrever/ler um arquivo real.

Os caminhos relativos partem do diretório de execução. Nomes com espaços,
acentos e emoji são preservados em UTF-8 no Windows. `lerBytes/readBytes`,
`escreverBytes/writeBytes` e `adicionarBytes/appendBytes` operam dados binários
sem conversão em texto.

## `#database`

`database.sqlite(caminho)` continua abrindo SQLite embutido. A API comum
`database.conectar/connect(uri)` escolhe o driver: `sqlite://app.db` não exige
pacote; `postgresql://...` e `postgres://...` usam o provider real instalado
por `jls install postgresql` (Windows x64 nesta distribuição).

O banco oferece `executar/execute`, `buscar/query`, `buscarUm/queryOne`,
`iniciar/begin`, `confirmar/commit`, `cancelar/rollback`, `ultimoId/lastId`,
`alterados/changes`, `fechar/close` e `capacidades/capabilities`. Use `?` e uma
lista para binding seguro. PostgreSQL também aceita `$1`, `$2`, etc.; obtenha
IDs por `INSERT ... RETURNING id`, pois `lastId` não é suportado nesse driver.
MySQL, MariaDB e SQL Server ainda não têm adaptadores implementados. Falhas SQL
entram em `JL860`; provider ausente em `JL881` e incompatível em `JL882`.
Veja [pacotes/providers e testes reais](PACKAGE_MANAGER.md).

```jls
import #database como db
va banco = db.sqlite("app.db")
banco.executar("INSERT INTO itens(nome) VALUES (?)", ["Livro"])
mostrar(banco.buscar("SELECT * FROM itens"))
banco.fechar()
```

## `#crypto`

Preserva SHA-1/256/512, UUID v4, aleatoriedade, Base64, HMAC-SHA256 e AES-256-GCM.
Chaves AES continuam sendo Base64 de 32 bytes. Novas cifras usam
`JLS-AES:1:A256GCM:12:16:` seguido de Base64(nonce de 12 bytes + ciphertext + tag de
16 bytes). O cabeçalho é autenticado; o leitor também aceita o pacote antigo sem
prefixo. Falha de autenticação nunca devolve plaintext. Entradas criptográficas
são limitadas a 64 MiB; `random` mantém o limite de 1 MiB. `base64.decode` preserva
seu retorno STRING; para conteúdo binário use `decodeBytes`.

Hash de senha: `crypto.senha.criar/verificar` ou `crypto.password.hash/verify`.
O padrão disponível neste Windows é Argon2id (64 MiB, 3 iterações, 1 lane);
OpenSSL sem Argon2id usa scrypt. Cada hash contém salt aleatório, versão e custos.

```jls
import #crypto
va registro = crypto.senha.criar("senha de exemplo", {
    memoriaKiB: 19456, iteracoes: 2, paralelismo: 1
})
mostrar(crypto.password.verify("senha de exemplo", registro))
```

Opções PT/EN: `algoritmo/algorithm`, `memoriaKiB/memoryKiB`, `iteracoes/iterations`,
`paralelismo/parallelism`. Argon2id aceita 19456..131072 KiB, 2..6 iterações e
1..4 lanes; a implementação usa uma thread. Scrypt usa N=131072, r=8 e p=1,
com memória interna limitada a 160 MiB. Custos fora desses limites são erros.
O formato de persistência é `$jls$1$algoritmo$memoria$iteracoes$lanes$salt$hash`.
Os três números do formato scrypt significam N/r/p. Registros inválidos geram erro;
senha diferente retorna `false`. SHA-1 e SHA-256 simples não substituem hash de senha.

## `#process`

`executar(comando)` usa o shell e retorna `{saida, erro, codigo}`. Para evitar
concatenação insegura, `iniciar(programa, argumentos)` preserva cada argumento
e retorna processo com `pid`, `ativo()`, `esperar()` e `encerrar()`.
`listar()` e `existe(pid)` consultam processos reais.

## `#env`

`get`, `tem`, `set`, `remover` e `carregar`. O leitor `.env` aceita comentários,
valores simples e valores entre aspas; nunca imprime segredos automaticamente.

## `#net`

`dns`, `ping`, `hostname` e `ipLocal`. `net.tcp.conectar` retorna cliente com
`enviar`, `receber`, `on("dados", callback)` e `fechar`. `net.tcp.servidor`
escuta loopback e entrega conexões por `on("conexao", callback)`. UDP oferece
`net.udp.criar().enviar(host, porta, dados)`. `#net` não gerencia dispositivos;
isso continua sendo responsabilidade de `#connector`/`#mobile`.

## `#thread`

`thread.criar(callback)` cria uma tarefa com `iniciar`, `esperar`, `ativa` e
`finalizada`; `thread.executar(lista)` inicia todas e aguarda os resultados.
Cada callback roda em um interpretador isolado. Variáveis mutáveis externas não
são compartilhadas, evitando data races; passe dados por retorno/argumentos em
vez de depender do escopo chamador.

`tarefa.esperarResultado(timeout?)` / `waitResult(timeout?)` distingue `false`,
`null`, falha e timeout. Retorna `finalizado/finished`, `concluido/completed`,
`timeout`, `cancelado/cancelled`, `falhou/failed`, `valor/value` e `erro/error`.
O timeout não cancela a tarefa. O método antigo `esperar/wait` mantém seu contrato
de retornar `false` no timeout e propagar exceções do callback.

`cancelar/cancel` solicita cancelamento cooperativo; loops JLS e esperas nativas
observam a solicitação. Uma operação nativa bloqueante precisa retornar antes de
o cancelamento surtir efeito. No descarte da tarefa há 1 segundo de tolerância
para conclusão normal; depois é solicitado cancelamento. Se uma operação nativa
continuar bloqueada, o terminal avisa e aguarda, sem destruir seu AST.
O encerramento aguarda o callback para preservar
o AST; não há término forçado de threads. Retornos são copiados como dados;
callbacks, módulos e handles de outro interpretador são rejeitados.

O pool limita workers com `JLS_MAX_THREADS` (1..64, padrão até 8) e fila com
`JLS_THREAD_QUEUE_LIMIT` (1..8192, padrão 1024). Configure essas variáveis antes
de iniciar o processo. `thread.limites/limits()` informa os limites efetivos.
Tarefas aninhadas executam seus filhos no worker atual, até 16 níveis.

## `#test`

O módulo é chamável: `teste("nome", func() { ... })`. Assertions: `igual`,
`diferente`, `verdadeiro`, `falso`, `maior`, `menor`, `nulo`, `naoNulo`,
`contem` e `erro`. `jls test` procura `tests/**/*.test.jls` que importem `#test`, executa os testes e
retorna código diferente de zero se algum falhar.

`test.erro/throws(callback, filtro?)` aceita código como `"JL001"` ou objeto
com `codigo/code`, `categoria/category`, `tipo/type`, `mensagem/message`.
A comparação de mensagem procura um trecho; código, categoria e tipo são exatos.
`igual/equal` compara listas e objetos estruturalmente e indica o caminho diferente.
`test.relatorio/report()` retorna resultados da sessão; testes incorretos não
são contabilizados como aprovados. Callbacks assíncronos são aguardados.

```text
jls test --filter soma --group unit --timeout 5000 --json
```

O terceiro argumento de `test(nome, callback, {grupo: "unit"})` define o grupo.
O timeout por teste é cooperativo, padrão 5000 ms, máximo 120000 ms. Não interrompe
à força uma operação nativa bloqueante. Relatórios incluem arquivo e duração;
`line` é `null` quando o AST não fornece a localização, em vez de inventar uma linha.

## `#log`

`debug`, `info`, `aviso`, `erro`, `arquivo`, `nivel` e `formato`. Contexto é
objeto JLScript; formatos disponíveis: `texto` e `json`.

`log.configurar/configure` valida e aplica opções conjuntamente:

```jls
import #log
log.configurar({arquivo: "app.log", nivel: "info", formato: "json",
                tamanhoMaximo: "10MB", arquivosMaximos: 5})
log.info("Aplicação iniciada", {servico: "demo"})
```

Aliases EN: `file`, `level`, `format`, `maxSize`, `maxFiles`. Timestamps usam UTC
com sufixo `Z`. Rotação é opcional (tamanho zero a desativa); retenção significa
quantidade de backups, além do arquivo ativo. O diretório privado
`app.log.jls-rotation` registra os backups pertencentes à rotação; arquivos
desconhecidos não são apagados. Configuração inválida preserva o destino anterior.
Campos sensíveis conhecidos e credenciais em URLs são minimizados. A filtragem
não reconhece todo segredo possível: evite registrar dados confidenciais.

## `#compress`

Preserva `criar/create`, `listar/list`, `extrair/extract`, `gzip`, `gunzip`,
`gzipBytes/compactarBytes` e `gunzipBytes/descompactarBytes`.
A criação preserva arquivos e diretórios vazios. Listagem e extração validam dados,
CRC e encerramento do arquivo; caminhos absolutos, `..`, links do arquivo,
symlinks/junctions no destino e entradas especiais são rejeitados.

`create(origem, destino, opcoes?)`, `extract(arquivo, pasta, opcoes?)`,
`list(arquivo, opcoes?)`, `gzip(origem, destino?, opcoes?)` e
`gunzip(origem, destino?, opcoes?)` aceitam o mesmo objeto de limites:

| PT / EN | Padrão | Máximo configurável |
|---|---:|---:|
| `maximoCompactado` / `maxArchiveBytes` | 64 MiB | 1 GiB |
| `maximoEntradas` / `maxEntries` | 10000 | 100000 |
| `maximoBytes` / `maxBytes` | 256 MiB | 1 GiB |
| `maximoArquivo` / `maxFileBytes` | 64 MiB | 1 GiB |
| `profundidadeMaxima` / `maxDepth` | 32 | 128 |
| `expansaoMaxima` / `maxRatio` | 1000 | 10000 |
| `tempoLimite` / `timeout` (ms) | 30000 | 120000 |
| `sobrescrever` / `overwrite` | `false` | booleano |

Os limites numéricos desse objeto são inteiros positivos. `gzipBytes` mantém o
limite de 512 MiB; `gunzipBytes(dados, maxBytes?)` aceita 0..512 MiB, com padrão
64 MiB e limite de expansão de 1000. GZIP valida CRC e tamanho de cada membro,
inclusive membros concatenados; lixo ao final é erro. GZIP aninhado em arquivo
compactado exige descompactação explícita, para não ignorar CRC intermediário.

**Mudança de segurança:** destinos existentes exigem `overwrite: true`.
A extração valida em staging e publica somente depois de validar o arquivo todo.
Falha durante publicação tenta restaurar arquivos anteriores; se a recuperação
falhar, o diagnóstico informa a pasta preservada para recuperação manual.
O diretório pai do destino deve existir. Não se executa conteúdo extraído e não se
restauram permissões privilegiadas, executáveis, donos ou ACLs vindas do arquivo.

```jls
import #compress
compress.extract("pacote.zip", "extraido", {
    maxBytes: 16777216, maxEntries: 1000, overwrite: false
})
```

## `#csv`

`ler/read(arquivo, opcoes?)` retorna lista de objetos; campos continuam STRING por
padrão. `escrever/write(arquivo, registros, opcoes?)` valida tudo antes da escrita
atômica. Cabeçalhos vazios/duplicados, aspas inválidas, divergências de colunas e
codificação inválida geram erros com localização no arquivo.

Opções PT/EN:

- `separador/separator`: caractere ASCII, padrão vírgula; exclui aspas, CR, LF e NUL.
- `converterTipos/convertTypes`: padrão `false`. Converte números finitos, booleanos
  `true/false` e `null`; preserva códigos com zeros à esquerda e números maiores
  que a precisão inteira segura do runtime.
- `colunas/columns`: lista de nomes para seleção e ordem explícita.
- `obrigatorias/required`: lista de colunas obrigatórias com campos não vazios.
- `maxRegistros/maxRecords`: padrão 100000, intervalo 0..1000000; excesso gera erro.
- `maxColunas/maxColumns`: padrão 1024, intervalo 1..4096.
- `protegerFormulas/protectFormulas`: padrão `false`; na exportação, prefixa apóstrofo
  em campos/cabeçalhos iniciados por `=`, `+`, `-`, `@`, tab, CR ou LF (após espaços).
  Isso altera o campo explicitamente quando habilitado; não é garantia universal
  para todo aplicativo de planilha ou regravação posterior.

Sem `columns`, objetos com chaves extras são rejeitados para evitar perda silenciosa.
Com seleção explícita, somente as colunas selecionadas são exportadas. A leitura
processa uma linha lógica por vez internamente, mas a API retorna uma lista limitada;
não é uma API pública de streaming. Entrada/saída seguem o limite de texto do Core
(padrão 8 MiB). BOM, UTF-8, aspas escapadas, CRLF e quebras em campos são preservados.

```jls
import #csv
va registros = csv.read("dados.csv", {
    separator: ";", convertTypes: true, columns: ["nome", "codigo"]
})
csv.escrever("saida.csv", registros, { protegerFormulas: true })
```

## `#xml`

Preserva `parse`, `ler/read`, `criar/create` e `salvar/save`, agora com objeto de
opções opcional no último argumento. O formato compacto continua usando raiz única,
`@atributos`, `#texto` e listas para elementos repetidos. Espaços externos de texto
são aparados nesse formato; `xml:space="preserve"` é respeitado. Conteúdo misto com
filhos emite um aviso porque o formato compacto agrupa texto e perde sua posição.

Use `{ preservarOrdem: true }` ou `{ preserveOrder: true }` nas duas direções para
preservar sequência de elementos/textos, CDATA, comentários, instruções e declaração:

```jls
import #xml
va opcoes = { preserveOrder: true }
va documento = xml.parse("<r>A<b>B</b>C</r>", opcoes)
mostrar(xml.create(documento, opcoes))
```

O documento ordenado é `{ "#documento": [nos...] }`. Elementos usam
`{ "#nome": "r", "@atributos": {}, "#conteudo": [nos...] }`; os outros nós usam
`#texto`, `#cdata`, `#comentario`, `#declaracao` ou
`{ "#instrucao": { alvo: "nome", texto: "conteudo" } }`.
O roundtrip preserva a estrutura e o conteúdo, não a grafia original de entidades,
tipo de aspas ou distinção entre `<vazio/>` e `<vazio></vazio>`.

`maxDepth/profundidadeMaxima`: 1..128 (padrão 128).
`maxNodes/maximoNos`: 1..1000000 (padrão 100000), contando também atributos,
textos, comentários e instruções. Entrada/saída seguem o limite de texto do Core.
A serialização rejeita ciclos, nomes/caracteres inválidos e valores não escalares
em texto/atributos. `save` valida também STRING antes de substituir o destino.

DTD e entidades externas são bloqueados estruturalmente; conteúdo literal em CDATA
ou comentários é aceito. Somente entidades predefinidas e referências numéricas
válidas são decodificadas. Nomes Unicode XML 1.0 e prefixos/atributos de namespace são
preservados; não se oferece validação XSD nem resolução/validação semântica de URIs
de namespace. A entrada é Unicode UTF-8 ou texto decodificado pelo Core; declarações
aceitas: XML 1.0, encoding UTF-8/UTF-16. CRLF/CR normalizam para LF conforme XML 1.0.
Erros usam o diagnóstico oficial, indicando arquivo/linha/coluna do documento, sem
mostrar trecho do programa JLS como se fosse XML. Em `catch`, use `e.file`, `e.line`
e `e.column` (também `arquivo`, `linha`, `coluna`).

## `#cli`

`cli.criar(nome)` retorna app com `comando`, `arg`, `flag`, `versao` e
`executar`. Argumentos chegam após o arquivo: `jls run app.jls ola --nome Lucas`.
Ajuda e versão são automáticas via `--help`/`--version`.

## `#email`

`email.smtp(config)` cria cliente SMTP com `enviar`. Suporta texto, HTML e
anexos MIME. TLS, hostname e certificado são verificados por padrão. SMTP sem
TLS só é permitido em loopback para testes locais. Senhas não são registradas.

`enviar/send` aceita destinatário único ou lista em `para/to`, `cc` e `cco/bcc`;
BCC participa do envelope sem aparecer nos cabeçalhos da mensagem.
Endereços são caixas ASCII simples (`pessoa@example.com`), sem nomes de exibição;
assunto, corpo e nomes de anexos suportam Unicode. Texto e HTML são partes MIME
alternativas. Anexos vazios são válidos; arquivo ausente produz erro.
`timeout/tempoLimite` e `connectTimeout/tempoConexao` aceitam milissegundos ou
durações, entre 1 e 120000 ms. Credenciais devem vir de `#env`, não do código.

## SQL: precisão e transações

SQLite e PostgreSQL preservam inteiros SQL de 64 bits. Valores no intervalo
`-9007199254740991..9007199254740991` continuam `NUMBER`; fora dele o retorno é
um valor nativo imutável `SqlInteger`, exibido como decimal exato.

```jls
import #database
va banco = database.sqlite(":memory:")
va grande = database.int64("9223372036854775807")
va linha = banco.buscarUm("SELECT ? AS valor", [grande])
mostrar(linha.valor)
mostrar(linha.valor.igual(grande))
banco.fechar()
```

`int64/inteiro64`, `paraTexto/toString`, `paraNumero/toNumber`, `igual/equals` e
`comparar/compare` compõem o contrato. `toNumber` rejeita perda de precisão;
JSON usa `{"$int64":"9223372036854775807"}`. A comparação genérica de handles
não é comparação numérica; use `equals/compare` ou parâmetros SQL. Números grandes
já arredondados como `NUMBER` são rejeitados no bind de inteiros: forneça texto
decimal a `database.int64`. Isso não adiciona aritmética BigInt à linguagem.

Erros em comandos/consultas ou commit de uma transação iniciada por
`iniciar/begin` provocam rollback. Se o rollback também falhar, a conexão é
fechada. SQL manual `BEGIN` não atualiza o controle transacional do handle.
SQLite mantém espera por lock de até 5000 ms; PostgreSQL usa conexão com timeout
e permite `statement_timeout` do servidor. Datas continuam texto; `NUMERIC`
PostgreSQL não ganha precisão decimal arbitrária nesta mudança. Placeholders
`?` e `$1` são traduzidos pelo adaptador PostgreSQL, não por concatenação de dados.
MySQL/MariaDB/SQL Server exigem um provider com adaptador implementado; registrar
um pacote não torna esses drivers disponíveis automaticamente.

## `#connector` e `#mobile`: estados e capacidades

Chamadas antigas `connector.usb()`, `ip(...)`, `adb(...)` e `bluetooth(...)`
continuam disponíveis. Namespaces oferecem `usb.listar/list`,
`usb.conectar/connect`, `ip.conectar/connect` (TCP), `ip.parear/pair` (ADB) e
`ip.adb/conectarAdb/connectAdb` (conexão Android ADB explícita).
Bluetooth possui descoberta; transporte mobile Bluetooth não implementado
retorna estado não suportado, sem simular conexão.

`estado/state`, `conectado/connected`, `erro/error`, `capacidades/capabilities`,
`desconectar/disconnect` e `fechar/close` expõem o estado real. `close` é terminal;
autorização ADB pode recuperar capacidades após ser aceita no Android.
`mobile.atualizar/refresh` invalida consultas em cache. Propriedades estáticas
ficam em cache por 30 s e métricas por 250 ms; o estado é sondado a cada 200 ms
nas consultas internas. `state()` explícito força nova sondagem.
`armazenamento.usado`, `memoria.usada` e aliases `used` são preservados.

## `#compiler`: geração segura de definições

`criar/create` e `linguagem/language` reutilizam a mesma implementação. Nomes,
extensões, precedências inteiras, palavras-chave e aliases são validados antes
da publicação. Alterar uma definição invalida seu estado `BUILT`.
`build/construir` protege a pasta de linguagens contra nomes com traversal e
controla sobrescrita; gerar configuração não significa implementar toda uma
linguagem. `capacidades/capabilities` e `estadoRecurso/featureStatus` distinguem
o que é configurável do que realmente está implementado.

## Servidor `#api`

`api.servidor/createServer` cria o servidor. Rotas e métodos PT/EN compartilham
o mesmo backend. `app.iniciar/listen([porta], [callback])` aceita a porta
opcional, ou apenas um callback. A porta deve ser inteira de 1 a 65535.
`app.endereco/url()` retorna o endereço; `app.abrirNavegador/openBrowser()`
solicita abertura no navegador padrão após iniciar.

O runtime permanece ativo após o script. Ctrl+C, fechar o terminal ou
`app.parar/stop()` encerra o servidor. Fechar uma aba do navegador não o encerra,
assim como em um servidor Node. Veja `examples/libraries/api_browser.jls` e
[a auditoria com limites de validação](TESTER_READINESS_2026-10-15.md).

## `#style`

Style V3 guarda metadata imutável em valores JLScript e aplica ANSI somente no
renderer terminal; UI traduz a mesma metadata para o `StyleObject` existente.
O método `.style{}` é nativo, enquanto a factory genérica `style(valor){}` e as
APIs `style.juntar/merge`, `style.tema/theme` e `style.class/type/id` exigem
`import #style`. A forma V2 `style({...})` continua compatível, e temas mantêm
tokens livres como `primaria`. A registry central normaliza aliases em
português/inglês. Efeitos declarativos são armazenados, mas animações ainda não
são executadas. As capacidades do Win32 permanecem limitadas à matriz atual.
Consulte [STYLE.md](STYLE.md) e
[UI_COMPATIBILITY.md](UI_COMPATIBILITY.md).

## `#ui`

`ui.janela()`/`ui.window()` cria uma janela nativa Windows sem abri-la
imediatamente. A UI declarativa V2 oferece contêineres, títulos, texto,
formulários, listas e tabelas; atributos PT/EN; medidas `px`, `%`, `vw`, `vh`,
`rem` e `em`; estilos por tipo, classe, ID e estilo direto; e controles Win32
reais. `app.abrir()`/`app.open()` mantém o processo ativo até o fechamento.
Consulte [UI.md](UI.md).

## Modos de execução

- `jls run`: todos os módulos acima usam o runtime oficial.
- `jls compile`: preserva imports, aliases, chamadas e argumentos nomeados no
  `.jlb`; ainda não há executor de bytecode neste projeto.
- `jls build`: o backend C++ atual cobre o subconjunto básico da linguagem e
  não liga módulos nativos. Ele deve rejeitar programas que dependem deles em
  vez de gerar executável incorreto.
