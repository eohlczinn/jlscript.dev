# Core, JSON, filesystem e CLI

Array, Object e String oferecem seus métodos diretamente sobre o valor. `#json` converte e valida JSON, `#fs` trata arquivos e diretórios, `#cli` monta comandos e interfaces de terminal e `#whatsapp` trata conversas e sessões. Os contratos alimentam as sugestões do JLShell e do VS Code.

## Array, Object e String

```jls
va numeros = [1, 2, 3]
va copia = numeros.clonar()
copia.adicionar(4)
mostrar(numeros.tem(2))
mostrar(copia.reduzir(func(total, valor) { retorne total + valor }))

va pessoa = {nome: "Lucas"}
mostrar(pessoa.nome)
mostrar(pessoa["nome"])
mostrar("Olá mundo".indice("mundo"))
```

`tem/has` consulta a lista. `clonar/clone` cria outra lista com os mesmos valores. `reduzir/reduce` usa o primeiro elemento como acumulador quando o valor inicial é omitido. Lista vazia precisa de um valor inicial. `mapear/map`, `filtrar/filter`, `encontrar/find`, `algum/some` e `todos/every` recebem callbacks síncronos. `indice/index` retorna a posição a partir de 0, ou `-1` quando o texto não é encontrado. Listas e Strings usam índices a partir de 0; veja [migração de índices](migration/zero-based-indices.md).

## JSON

`json.ler/read` converte texto em valor JLScript. `json.texto/stringify` aceita `{formatado: true, indentacao: 2, ordenarChaves: true}`, ou `{pretty: true, indent: 2, sortKeys: true}`. `json.formatar/format` e `json.minificar/minify` aceitam valores ou texto JSON.

`json.valido/isValid` devolve Boolean. `json.validar/validation` devolve um objeto com `valido`, `erro`, `linha` e `coluna`, e os aliases `valid`, `error`, `line` e `column`. Para migrar uma condição que usava `json.validar(texto)` como Boolean, use `json.valido(texto)` ou `json.validar(texto).valido`. `json.validate` mantém o retorno Boolean.

`obter/get`, `definir/set`, `remover/remove` e `tem/has` operam sobre chaves de objetos com caminhos como `usuario.nome`. Para acessar arrays, use os índices a partir de 0 do valor retornado pelo parser. O exemplo `examples/libraries/json_config.jls` lê e grava um arquivo temporário e remove o arquivo ao terminar.

`json.ler/read` rejeita controles sem escape, pares substitutos Unicode inválidos, UTF-8 malformado e números fora do intervalo finito. Erros de sintaxe JSON incluem posição, linha e coluna e usam o diagnóstico `JL013`. A serialização rejeita estruturas circulares, texto/chaves UTF-8 inválidos e valores não serializáveis; não converte essas falhas silenciosamente em `null`. Os números continuam usando o tipo numérico da linguagem (double), sem um tipo inteiro arbitrário.

## Filesystem

`#fs` usa o mesmo serviço nativo de arquivos do Core. `fs.criarPasta/mkdir`, `fs.removerPasta/rmdir` e `fs.listar/list` aceitam `{recursivo: true}` ou `{recursive: true}`. `listar` aceita filtro `extensao/extension`. `buscar/find` procura a partir de uma pasta e `glob` aceita `*`, `?` e `**`. `pasta/folder(caminho)` retorna o diretório pai e `pasta.criar/folder.create` continua disponível.

`fs.copiar/copy(origem, destino)` protege arquivos existentes. Para substituir o arquivo, forneça `{sobrescrever: true}` ou `{overwrite: true}`. `fs.pasta.copiar` exige um destino novo. A remoção recursiva exige opção explícita em `removerPasta/rmdir`, `fs.pasta.apagar/folder.delete` e `system.pasta.apagar/folder.delete`: `{recursivo: true}` ou `{recursive: true}`. Sem essa opção, só uma pasta vazia pode ser removida. As operações rejeitam raízes, diretórios protegidos e árvores com links ou junctions. Programas antigos que apagavam pastas não vazias devem declarar a intenção recursiva. `fs.temporario/tempFile` e `fs.pastaTemporaria/tempDirectory` criam caminhos exclusivos. Cabe ao programa limpar o que criar.

`fs.observar/watch` usa notificações nativas no Windows. O callback recebe `tipo/type`, `caminho/path` e `anterior/previous` em renomeações. Use `pausar/pause`, `continuar/resume` e `parar/stop` no watcher. O watcher mantém o programa ativo até ser encerrado. `parar/stop` é idempotente e libera os handles do sistema imediatamente. Streams e watchers fora do Windows ficam para uma etapa futura.

O contrato binário avançado é `fs.lerBytes/readBytes(caminho) → BYTES`; `fs.escreverBytes/writeBytes(caminho, dados)` recebe esse mesmo tipo e devolve Boolean. Uma lista numérica não é convertida implicitamente em BYTES. Os namespaces nativos `arquivo/file` conservam `readBytes → list<number>` por compatibilidade; veja [arquivos nativos](language/native-files.md). `fs.ler/read` conserva leitura de bytes em String, enquanto `file.read/readText` valida e decodifica texto. Para texto com BOM, prefira `fs.readText`. O alias legado `#file` aponta para `#fs` e emite `DeprecatedModuleWarning` uma vez por execução.

## CLI

```jls
import #cli

va app = cli.criar({nome: "saudacao", versao: "1.0.0"})
va dizer = app.comando({nome: "dizer", aliases: ["say"]})
dizer.arg("nome", {obrigatorio: true, tipo: "texto"})
dizer.flag("--maiusculo", {alias: "-m"})
dizer.executar(func(ctx) {
    va texto = "Olá, " + ctx.args.nome
    se (ctx.flags.maiusculo) { texto = texto.maiusculo() }
    cli.escrever(texto)
})
app.iniciar()
```

Execute `jls run examples/libraries/cli_app.jls -- say Lucas -m`. `--help` mostra comandos e argumentos. `--version` imprime a versão informada. Use `comando.opcao/option` para opções com valor, `comando.flag` para flags e `comando.executar/action` para callbacks. `ctx.args`, `ctx.opcoes/options` e `ctx.flags` separam os valores. O callback pode ser `fluxo func` quando precisar usar `aguarda`.

O código inteiro retornado pelo callback, inclusive depois de `aguarda`, é devolvido por `app.iniciar/start` e `app.executar/run`; os valores permitidos vão de 0 a 255. Callbacks sem retorno numérico continuam devolvendo 0. Isso não encerra o interpretador automaticamente: o programa decide como usar esse resultado. Flags respeitam `valorPadrao/defaultValue`, opções rejeitam aliases repetidos e os nomes de ajuda `--help`, `-h` e versão `--version` são reservados. Inteiros de entrada precisam ser representáveis com precisão, entre -9007199254740991 e 9007199254740991.

O terminal oferece `perguntar/ask`, `senha/password`, `confirmar/confirm`, `selecionar/select` e `selecionarVarios/selectMany`. Para apresentar resultados, use `escrever/write`, `sucesso/success`, `erro/error`, `aviso/warning`, `info`, `titulo/title`, `cor/color`, `tabela/table`, `loading` e `progresso/progress`. A execução de processos pertence a `#process`. A forma antiga `app.comando(nome, callback)` conserva o contexto plano.

## Integração com WhatsApp

`examples/libraries/whatsapp_envio.jls` abre uma conversa pelo sistema. `examples/libraries/whatsapp_cli.jls` lê a configuração do filesystem, converte JSON, filtra os destinatários ativos no Array e usa o comando `link` ou `enviar`. O comando `link` usa `{numero, mensagem}`. `enviar` usa `{mensagem, clientes: [{numero, ativo}]}` e uma sessão local autenticada. Veja [WhatsApp no JLScript](WHATSAPP.md).


## Matemática

`math.subtrair/subtract`, `math.somar/add` e `math.multiplicar/multiply` aceitam pares de números. Soma/subtração também operam sobre vetores e matrizes de dimensões compatíveis; multiplicação conserva o produto de matrizes. `produtoEscalar/dot` e `produtoVetorial/cross` exigem vetores; `transposta/transpose`, `determinante/determinant` e `inversa/inverse` exigem matrizes. Estatísticas como `media/mean`, `mediana/median`, `variancia/variance` e `desvioPadrao/standardDeviation` recebem listas numéricas não vazias.

```jls
import #math
va resultado = math.subtrair(10, 2)
mostrar(resultado) // 8
```

Argumentos não finitos, domínios inválidos (como logaritmo de zero), dimensões incompatíveis e inversão de matriz singular produzem `JL013`. Resultados não representáveis não retornam silenciosamente NaN ou infinito. O determinante usa eliminação com pivoteamento em tempo cúbico; não usa expansão recursiva de cofatores. As operações continuam sujeitas à precisão de ponto flutuante.

## Relógio e temporizadores

`tempo` e `time` são namespaces globais, sem necessidade de import. `tempo.agora()` e `time.now()` devolvem data/hora local estruturada; os campos numéricos continuam numéricos. `tempo.agora(hr)` e `time.now(hr)` continuam devolvendo a hora como número. A apresentação é separada dos valores usados em cálculos:

```jls
mostrar(tempo.formatarHora())                     // exemplo: 09h05min03s
mostrar(time.formatHour("HH:mm:ss"))              // exemplo: 09:05:03
mostrar(tempo.formatarHora("HH'h'mm'min'ss's'"))  // exemplo: 09h05min03s
va hora = tempo.agora(hr)
mostrar(hora + 1)
```

`HH`, `mm` e `ss` usam dois dígitos. Texto literal no padrão deve estar entre aspas simples; padrões inválidos produzem `JL013`. O horário real vem do relógio e fuso local do sistema.

`tempo.depois/time.after` agenda uma execução e `tempo.cada/time.every` agenda repetições. Os nomes PT/EN compartilham a implementação. Guarde o timer para cancelá-lo com `cancelar/cancel`; `ativo/active` informa se ainda está agendado. O cancelamento é idempotente. Não há garantia de tempo real: a entrega de callbacks ocorre no loop do runtime, sujeita ao trabalho síncrono em execução.

## Sistema e processos

`system.so/os`, `system.arquitetura/architecture`, `system.arquiteturaMaquina/hostArchitecture` e `system.usuario/username` consultam dados reais do sistema. A arquitetura do executável pode ser diferente da arquitetura do computador. O usuário é consultado nas APIs do sistema antes das variáveis de ambiente. `system.arquivo/file` e `system.pasta/folder` conservam a superfície legada e usam os mesmos serviços internos de arquivos e diretórios de `#fs`. Seus retornos históricos são preservados: por exemplo, `system.file.write` retorna `null`, enquanto `fs.write` retorna Boolean; `system.folder.create` informa se criou a pasta, não se ela já existia.

Prefira execução direta com argumentos separados:

```jls
import #process
va resultado = process.executar("jls", ["--version"], {timeout: 5 segundos})
mostrar(resultado.saida)
mostrar(resultado.codigo)
mostrar(resultado.expirou)
```

`process.run` é alias de `executar`. A saída preserva `saida/output`, `erro/error` e `codigo/code`; os campos `expirou/timedOut`, `cancelado/cancelled` e `saidaTruncada/outputTruncated` indicam os estados adicionais. A captura limita stdout e stderr a 1 MiB cada. Timeout usa código 124 e cancelamento usa 130. Sem opção de timeout, não há prazo automático. A execução direta não interpreta metacaracteres como comandos do shell.

Use `process.shell(texto[, {timeout: ...}])` quando a interpretação pelo shell for intencional. A forma antiga `process.executar(texto)` continua disponível com aviso de obsolescência. Não concatene entradas não confiáveis em comandos de shell.

No Windows, aspas dentro do comando são preservadas, incluindo caminhos de scripts com espaços. O shell explícito usa o `cmd.exe` do diretório do sistema; um arquivo `cmd.exe` na pasta do projeto não substitui esse interpretador. A execução direta com lista de argumentos continua usando seu próprio contrato de argv.

`process.iniciar/start(programa, argumentos)` retorna um handle com `pid`, `ativo/active`, `esperar/wait` e `encerrar/terminate`. `wait` aceita timeout opcional em milissegundos ou duração; quando o prazo expira, informa `ProcessTimeoutError` sem encerrar o processo automaticamente. `terminate` é idempotente. Feche ou aguarde os processos que seu programa criou.

Se o Windows recusar um arquivo existente por não ser um executável válido, `start/iniciar` informa `ProcessLaunchError` com diagnóstico `JL013` e o código do sistema operacional. Essa falha de lançamento não é classificada como erro interno `JL010`.
