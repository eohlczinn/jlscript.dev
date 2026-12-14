# Diagnostic Engine V2 e JLShell

O exemplo `examples/web-engine/app.jls` produzia JL802 em `width = "min(100%, 760px)"`. O esquema de estilos aceitava dimensões simples e uma forma limitada de `clamp()`. A expressão perdia sua posição antes de chegar à apresentação do erro.

## Implementação

| Componente | Arquivos | Comportamento |
| --- | --- | --- |
| Estilo e renderização | `src/std/style/style_schema.{cpp,hpp}`, `src/std/ui/ui_renderer.cpp` | O parser valida `min`, `max`, `clamp`, `calc`, precedência, argumentos, unidades e tipos. O backend web resolve as unidades relativas. O Win32 informa JL904 para matemática CSS que ele não consegue aplicar. |
| Origem | `src/frontend/parser/{ui_style.cpp,parser.hpp}`, `src/frontend/ast/ast.hpp`, `src/runtime/interpreter/{style.cpp,expressions.cpp,functions.cpp}` | O diagnóstico guarda o intervalo da expressão, a propriedade e o seletor quando disponíveis. Erros tipados em chamadas síncronas podem carregar a pilha de funções. |
| Modelo e saídas | `src/diagnostics/{jerror.cpp,jerror.hpp,runtime_error.hpp}`, `src/compiler/bytecode_compiler.{cpp,hpp}`, `src/tooling/language/inspector.cpp` | Interpretador e bytecode têm modos compacto, detalhado, texto simples e JSON. O Inspector preserva os campos de compatibilidade na saída JSON. |
| CLI e sessão | `src/application/cli/{jls_cli.cpp,jls_cli_build.cpp,terminal.cpp,terminal.hpp}`, `repl/diagnostic_renderer.cpp`, `bridge/local_bridge.{cpp,hpp}` | O runtime envia o diagnóstico na resposta autenticada da execução. O comando de projeto libera o estado ocupado antes de confirmar o término ao editor. |
| VS Code | `vscode-extension/execution/{commands.js,execution-policy.js,jls-runner.js,smart-runner.js,runtime-diagnostics.js}`, `vscode-extension/extension.js`, `vscode-extension-tools/{extension.js,execution/local-bridge.js,execution/jlshell-manager.js}` e manifestos | O editor converte colunas UTF-8 para UTF-16, mostra o código, a causa e a documentação. Para uma soma de dois valores literais em pixels, o Quick Fix pode inserir os espaços de `calc(10px + 2px)` após seleção do usuário. |

Os intervalos usam linhas e colunas de base 1, offsets em bytes de base 0 e fim exclusivo no texto sem BOM. Uma origem desconhecida fica sem intervalo. O parser dimensional limita tamanho e profundidade e distingue unidade desconhecida, expressão inválida e incompatibilidade do renderer. A captura da pilha depende do caminho de exceção. Erros legados que chegam como texto conservam a interpretação de compatibilidade.

## Executar no checkout

```powershell
.\build\jls.exe run examples/web-engine/app.jls --diagnostic compact
.\build\jls.exe run app.jls --diagnostic detailed
.\build\jls.exe run app.jls --diagnostic plain
.\build\jls.exe run app.jls --diagnostic json
.\build\jls.exe compile app.jls -o app.jlb --diagnostic json
.\build\jls.exe check app.jls --format json
```

Em `run` e `compile`, os erros JSON saem em `stderr`. O Inspector escreve o relatório em `stdout`. Somente campos conhecidos aparecem no diagnóstico. O Output e o terminal usam o mesmo formato estruturado para informar erros ao editor.

No VS Code, configure `jlscript.compilerPath` para o caminho absoluto de `build/jls.exe`. Ative as extensões do checkout no Extension Host. A paleta oferece **Executar no JLShell**, **Executar no Output**, **Executar projeto web**, **Executar aplicativo desktop**, compilação WASM, testes, interrupção, reinício e limpeza. O perfil **JLShell** utiliza o próprio `jls.exe`. O checkout atual adota um terminal único, conforme a [auditoria de integração](../AUDITORIA_TERMINAL_UNICO.md). A mudança do perfil padrão é uma escolha do usuário nas configurações do VS Code.

Para recompilar localmente, aponte `$jlsBootstrap` para uma cópia funcional do runtime fora da pasta de saída. O build atualiza o executável do checkout. Para validar sem alterar a instalação global, use o runtime compilado nos testes abaixo.

```powershell
& $jlsBootstrap build --strict --fast-cache --parallel auto
$env:JLS_EXECUTABLE = (Resolve-Path build/jls.exe).Path
python -B tests_oficioal/integration/runtime/test_diagnostic_engine_v2.py
.\vscode-extension\scripts\test-smart-runner.ps1 -Diagnostics
.\vscode-extension\scripts\test-smart-runner.ps1 -JLShell
```

## Resultados de validação no Windows

- Native Build estrito concluído com sucesso, usando o runner preservado e o cache. A publicação foi repetida após a liberação do executável em uso.
- Os nove testes de integração de diagnósticos passaram com `build/jls.exe`, incluindo localização Unicode, bytecode, Inspector, terminal estreito e abertura e fechamento da janela WebView2. O renderer Win32 informou JL904 para uma expressão que não consegue resolver.
- O teste real do Extension Host confirmou a reutilização do JLShell após comandos de projeto, o diagnóstico JL802 no trecho correto, entrada interativa Unicode, cancelamento e limpeza. A ordem da confirmação do comando de projeto foi corrigida para evitar que a execução seguinte encontrasse a sessão ocupada.
- O teste de diagnósticos no Extension Host confirmou JSON e intervalo Unicode no editor. As suítes das duas extensões também terminaram com sucesso.
- O Chromium executou o exemplo WASM e os eventos da aplicação. A largura de `.painel` foi 760 px em desktop e 342 px na viewport de 390 px. O campo e o botão atualizaram o estado.
- `jls test --all --json` passou 14 testes, com 10 arquivos ignorados pelo descobridor. Os arquivos ignorados não representam testes executados.

## Limitações e distribuição

Os resultados acima são de Windows. A pilha estruturada cobre os caminhos tipados implementados, enquanto erros legados ainda podem depender de compatibilidade textual. O Win32 não resolve matemática CSS relativa e retorna um diagnóstico de incompatibilidade. A validação não demonstra paridade completa entre renderizadores.

O checkout atual unificou o terminal em `jls.exe` e seu instalador remove o antigo `jlshell.exe`. A solicitação original de distribuir também um executável independente permanece pendente de definição, pois o projeto atual possui uma verificação que proíbe esse artefato. O runtime recompilado está em `build/jls.exe`; a instalação global e as extensões instaladas não foram atualizadas por esta validação.
