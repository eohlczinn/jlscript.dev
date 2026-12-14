# JLScript Language

![JLScript](images/brand-banner.png)

[Site oficial](https://blog-jlscript.netlify.app/)

Suporte oficial a JLScript no Visual Studio Code. Escreva arquivos `.jls` com autocomplete contextual, informações do código e execução pelo editor. A extensão acompanha o JLScript 4.2.0.

## Começar

Instale o runtime JLScript e verifique `jls --version` no terminal. Se o executável estiver em outro local, configure **JLScript › Compiler Path** (`jlscript.compilerPath`).

Crie `ola.jls`, escreva o programa e clique em **Executar JLS**, no canto superior do editor.

```jls
mostrar("Olá, JLScript!")
```

## Executar e interromper

- **Executar JLS** salva o arquivo e usa a sessão oficial do JLShell. Se o app #ui declara motor web, inicia o fluxo WASM.
- **Run Code** do plugin Code Runner é opcional. Neste workspace, usa jls run para .jls; é um atalho para execução direta, não usa a sessão oficial e não substitui Executar JLS para WASM.
- **Executar com JLS AI** vem da extensão Tools e encaminha a ação de IA ao JLShell, sem criar outro motor de terminal.

Use **Parar execução JLS** para interromper o programa. Configure `jlscript.runMode` como `terminal` para sempre executar no terminal, ou `auto` para usar a detecção de recursos.

## Autocomplete

Digite o nome de uma variável ou função, ou use `Ctrl+Space` para abrir as sugestões. Depois do ponto, a lista mostra os membros do objeto, texto, lista ou biblioteca naquele local do código. As sugestões acompanham os imports, aliases e o escopo das variáveis.

```jls
import #json como dados

va usuario = dados.ler("{\"nome\":\"Lucas\"}")
mostrar(usuario.nome)
```

Ao digitar `dados.`, aparecem as operações de `#json`. Ao mudar o import ou seu alias, as sugestões são atualizadas. Métodos de bibliotecas importadas também podem ser encontrados pelo prefixo e são inseridos com o alias correto.

```jls
va nomes = ["Lucas", "Ana"]
va maiusculos = nomes.mapear(func(nome) {
    retorne nome.maiusculo()
})
mostrar(maiusculos)
```

O autocomplete completa o identificador inteiro e conserva parênteses de chamadas já escritas. Sugestões inline podem ser aceitas com `Tab` e dispensadas com `Esc`. Desative `jls.intellisense.inline.enabled` para usar somente o menu.

## Informações do código

Passe o mouse sobre um símbolo para consultar tipo, assinatura e documentação. Durante uma chamada, use `Ctrl+Shift+Space` para ver os parâmetros. Use `F12` para navegar às declarações do projeto.

```jls
func somar(a, b) {
    retorne a + b
}

mostrar(somar(10, 5))
```

Os diagnósticos aparecem no painel **Problems**, com o trecho relacionado ao problema. Arquivos, funções, referências e nomes locais usam a análise do projeto e os metadados públicos do runtime.

Nas interfaces, as sugestões também funcionam dentro de `app.ui({...})`:
elementos, atributos e aliases em português respeitam o elemento e os filhos
permitidos. Nos estilos, as propriedades e os aliases são extraídos do esquema
validado pelo runtime. Passe o mouse sobre um elemento, atributo ou propriedade
para consultar sua função. As cores seguem o tema ativo do editor.

## Developer Engine e CLIs

O runtime oferece ferramentas estáticas para verificar um projeto sem executar
o arquivo analisado:

```powershell
jls check src/main.jls --deep
jls inspect src/main.jls --ast
jls explain JL002
jls fix src/main.jls --dry-run
```

`jls fix --apply` só aplica correções seguras depois da prévia e mantém textos
e comentários intactos. Para uma CLI declarada em JLScript, use `#cli`:

```jls
import #cli

va app = cli.criar({nome: "saudacao", versao: "1.0.0"})
va dizer = app.comando({nome: "dizer", descricao: "Mostra uma saudação"})

dizer.executar(func(ctx) {
    va nome = ctx.texto("nome", "visitante")
    ctx.escrever("Olá, " + nome + "!")
})

app.executar()
```

Dentro do callback, o IntelliSense mostra `CliContext`: `texto/text`,
`numero/number`, `flag`, `ler/read`, `escrever/write`, `erro/error`,
`sair/exit`, `cancelar/cancel` e `codigoSaida/setExitCode`. Esses métodos não
são globais; só existem no contexto recebido pelo comando.

Para registrar uma CLI já validada no projeto, use `jls cli register`, depois
`jls cli list`, `jls cli inspect` e `jls cli run`. O registro é explícito e
nunca procura scripts executáveis automaticamente.

## Atalhos

| Ação | Atalho |
| --- | --- |
| Executar JLS | `Ctrl+\` |
| Parar execução | `Ctrl+Alt+Shift+Enter` |
| Abrir este guia | `Ctrl+Alt+J` |
| Mostrar sugestões | `Ctrl+Space` |
| Mostrar parâmetros | `Ctrl+Shift+Space` |
| Aceitar sugestão inline | `Tab` |
| Dispensar sugestão | `Esc` |
| Ir à declaração | `F12` |
| Paleta de comandos | `Ctrl+Shift+P` |

## Configurações

| Configuração | Uso |
| --- | --- |
| `jlscript.compilerPath` | Caminho do executável JLScript. |
| `jlscript.runMode` | Destino da execução, com detecção automática ou terminal. |
| `jls.intellisense.enabled` | Menu de sugestões, hover e assinaturas. |
| `jls.intellisense.inline.enabled` | Sugestões inline locais. |
| `jls.intellisense.backend` | `auto` (padrão) detecta apps #ui com motor(web); `native` e `wasm` permitem selecionar o catálogo por projeto. |
| `jls.intellisense.inlayHints` | Tipos inferidos nas declarações, exibidos quando habilitado. |
| `jls.intellisense.codeLens` | Atalhos Executar JLS e Verificar acima do código. |
| `jls.diagnostics.enabled` | Diagnósticos do código. |
| `jls.semanticHighlighting.enabled` | Realce semântico. |
| `jls.trace.server` | Registro de análise no canal de saída do serviço de linguagem. |

## Ferramentas complementares

**JLScript Tools** integra o JLScopilot, a JLS AI e o JLShell. **JLScript JLB** usa o catálogo da extensão Language para editar manifestos `.jlb` e executá-los no terminal integrado.

Na paleta de comandos, busque **JLScript: Abrir Preview Studio**, **Compilar arquivo**, **Verificar arquivo** ou **Listar dependências instaladas**. Para web, use **Gerar distribuição WASM / PWA** e depois **Visualizar distribuição WASM**, mantendo o mesmo projeto aberto. Os modos de dispositivo e o hot reload são controlados pelo Preview Studio do runtime.

## Desenvolvimento da extensão

`extension.js` registra os componentes. `execution/` contém os comandos e o executor. `language/` contém análise, sugestões, documentação e diagnósticos. `generated/library-metadata.json` é gerado a partir dos contratos do runtime e distribuído no VSIX.

Execute `npm run compile`, `npm test` e `npm run package` dentro desta pasta. O pacote é salvo em `dist/`. A suíte complementar está disponível por `npm run test:tools`. Para inspecionar diferenças de bibliotecas e assinaturas antes de regenerar, execute `node scripts/generate-library-metadata.js --report`. A geração padrão lê o `src` e grava somente artefatos da extensão.

O comando explícito de execução no Output mostra a saída em **Output → JLScript**. Ele não substitui o botão **Executar JLS**, que reutiliza o terminal oficial.
