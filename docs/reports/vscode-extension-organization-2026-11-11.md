# Organização das extensões do VS Code

## Pacotes

| Pacote | Responsabilidade |
| --- | --- |
| `vscode-extension/` — JLScript Language | Executar e parar arquivos, autocomplete local, informações ao passar o mouse, assinaturas, navegação, realce e diagnósticos. |
| `vscode-extension-tools/` — JLScript Tools | Executar com JLS AI, Copilot por modelo, acompanhamento de arquivo e integração com JLShell e PowerShell. |

A extensão principal foi instalada localmente. JLScript Tools foi empacotada como complemento opcional. Para usar as ferramentas, instale `vscode-extension-tools/dist/jlscript-tools-3.2.0.vsix` junto da extensão principal desta revisão. O complemento depende da API pública da extensão principal para localizar o runtime, validar o documento e executar processos. O pacote complementar guarda sua própria autorização de Copilot por workspace.

## Estrutura

O entrypoint `vscode-extension/extension.js` registra o serviço de linguagem e os comandos de execução. `execution/commands.js` centraliza as validações e os comandos. `execution/runtime-path.js` resolve o executável e respeita caminhos personalizados. `execution/process-result.js` fornece a execução de processo e decodificação de saída compartilhadas.

As implementações de IA, bridge e terminal foram movidas para `vscode-extension-tools/execution/`. O complemento usa uma API versionada exportada pela extensão principal. Os pacotes têm identidades e comandos distintos e incluem seus próprios ícones. O catálogo de bibliotecas continua sendo gerado a partir do runtime.

## Correções do autocomplete

- Aceitar uma sugestão no meio de um identificador substitui o identificador completo.
- Aceitar uma função que já tem parênteses conserva a chamada existente.
- Novas chamadas oferecem a abertura da ajuda de parâmetros.
- Sugestões inline seguem a mesma prioridade das sugestões do menu.
- Desabilitar o IntelliSense também desabilita suas sugestões inline.
- O hover usa o contexto de tokens e mostra métodos em objetos retornados por chamadas, como `database.sqlite(...).executar`.
- Imports, aliases, escopos e tipos de objetos continuam governando as sugestões.

## Comandos

A extensão principal contribui `jls.executar`, `jls.parar` e `jls.ajuda`. Somente `Executar JLS` aparece no título do editor. Os comandos de IA e JLShell pertencem ao complemento. O antigo comando `jls.compilar`, que apenas chamava Executar, foi retirado dessa interface. A compilação pela CLI continua disponível no runtime.

`Ctrl+\` executa, `Ctrl+Space` abre sugestões, `Ctrl+Shift+Space` mostra os parâmetros e `Tab` aceita sugestões inline. O guia da extensão foi reescrito em torno dessas tarefas.

## Verificação

- `npm test` da extensão principal aprovado, incluindo os casos de substituição no meio da palavra e chamadas com parênteses.
- Suíte de ferramentas aprovada, cobrindo sessão de IA, Copilot, JLShell, bridge e limpeza do PowerShell.
- 30 cenários passaram no Extension Host real do VS Code 1.145.2 com a extensão principal isolada.
- O teste real do executor com os dois pacotes passou em Output, PTY com entrada Unicode, `#cli`, interrupção, caminhos com espaço e sessão assistida em terminal separado.
- Os dois VSIX foram abertos e seus manifests e arquivos foram conferidos. O pacote principal exclui os módulos de IA e JLShell.
- A instalação local do entrypoint foi comparada com o fonte e os arquivos antigos de IA foram removidos pela reinstalação do VSIX.

Arquivos gerados em `vscode-extension/dist/jlscripter-3.2.0.vsix` e `vscode-extension-tools/dist/jlscript-tools-3.2.0.vsix`. Recarregue a janela do VS Code para carregar a extensão principal instalada.
