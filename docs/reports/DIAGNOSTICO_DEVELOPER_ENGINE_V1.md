# Diagnóstico — Developer Engine V1

## Escopo e resultado

Esta etapa entrega ferramentas de desenvolvimento reais para o runtime
JLScript, sem transformar a inspeção estática em execução de código do usuário.
O foco foi o contrato público de inspeção, correção segura, CLIs declaradas em
JLScript, registro explícito de comandos e artefatos Windows executáveis.

## Arquitetura adotada

| Camada | Local | Responsabilidade |
| --- | --- | --- |
| Inspeção | `src/tooling/language/inspector*.cpp` | Lexer, parser, AST, escopos, imports e diagnósticos estáticos. |
| Correções | `src/tooling/language/inspector_fixes.cpp` | Planeja e aplica somente correções verificadas. |
| CLI de desenvolvimento | `src/application/cli/jls_cli_inspector.cpp` e `jls_cli_custom.cpp` | Expõe `check`, `inspect`, `explain`, `fix` e `cli`. |
| Biblioteca `#cli` | `src/std/cli/` | Define aplicações, comandos, contexto, sessão interativa e runner de testes. |
| Execução | `src/runtime/execution/` | Propaga o código de saída da aplicação sem encerrar o processo do host. |
| Empacotamento | `src/tooling/build/` | Cria artefato Windows com runtime, DLLs e recursos associados. |
| Editor | `vscode-extension/` | Gera metadados de contratos, snippets e documentação a partir do runtime. |

O parser e o interpretador existentes permanecem a fonte de verdade. O
inspector usa lexer/parser/AST, mas não chama o motor de execução e não avalia
expressões de arquivos inspecionados.

## Comandos públicos

```powershell
jls check <arquivo.jls> [--deep] [--format text|json] [--backend native]
jls inspect <arquivo.jls> [--tokens|--ast] [--deep] [--format text|json]
jls explain <codigo>
jls fix <arquivo.jls> --dry-run|--apply [--format text|json]

jls cli register <nome> <entrada.jls> [--description texto] [--version x] [--arguments texto]
jls cli list
jls cli inspect <nome>
jls cli run <nome> [-- argumentos]
jls cli test <nome>

jls init cli <nome>
jls init terminal <nome>
jls build --target windows-x64 --output <caminho\programa.exe>
```

`jls cli register` armazena somente entradas explicitamente registradas em
`.jls/cli-commands.json`. Ele não faz descoberta automática de scripts e
valida que a entrada resolvida permaneça dentro do projeto.

## `#cli`

Callbacks de comando não são chamados durante o registro. Eles recebem um
`CliContext` apenas no momento da execução, com:

- argumentos e opções: `texto/text`, `numero/number`, `flag`;
- entrada e saída: `ler/read`, `escrever/write`, `erro/error`;
- controle cooperativo: `cancelar/cancel`, `sair/exit`,
  `codigoSaida/setExitCode`;
- estado: `cwd/diretorio`, `cancelado/cancelled`,
  `codigo/exitCode`, `comando/command`, `args`, `opcoes/options`.

`cli.testar(app, opcoes)` executa a aplicação em ambiente controlado, captura
saída padrão e erro, aceita entrada simulada e retorna resultado estruturado.
O terminal interativo reutiliza o editor de linha, histórico e completion do
JLShell, em vez de manter uma segunda implementação.

## Correções seguras

No V1, `jls fix` corrige apenas casos de baixo risco:

- o nome de importação oficial `#htpp` para `#http`;
- espaços ao fim da linha fora de textos.

`--dry-run` não grava nada. `--apply` gera o plano, verifica que os
diagnósticos estáticos não aumentam e confere o conteúdo novamente antes da
gravação atômica. Textos e comentários não são alterados por regra de import.

## Artefato Windows

`jls build --target windows-x64 --output caminho\programa.exe` produz o
executável solicitado, o runtime e os recursos de projeto em diretório
associado. É uma distribuição Windows side-by-side: o `.exe`, as DLLs e a
pasta de recursos precisam permanecer juntos. O manifesto inclui hashes dos
arquivos empacotados.

## Integração do VS Code

O gerador de metadados lê o contrato de `CliContext` de
`src/std/cli/cli_context.cpp`. Assim, autocomplete, hover e assinatura
descrevem os métodos do contexto apenas dentro do callback de comando. Foram
incluídos os snippets:

- `jls-cli-app`;
- `jls-cli-command`;
- `jls-cli-context`.

## Testes executados

Durante esta etapa foram executados com sucesso:

```powershell
cmake --build build --parallel 4
ctest --test-dir build -R developer_engine_v1 --output-on-failure
ctest --test-dir build --output-on-failure
cd vscode-extension
npm run compile
npm test
npm run package
```

O teste de integração `developer_engine_v1` valida que `check` não executa o
programa, formatos JSON/AST, `explain`, `fix` em modo prévio e aplicado,
`cli.testar`, registro persistente, execução registrada, template de CLI e
artefato `windows-x64` executável com argumentos.

A regressão completa terminou com 166 testes executados e aprovados. O único
teste não executado foi `postgresql_provider_real`, marcado como *skipped*
porque o cliente PostgreSQL local não está instalado. Se
`JLS_TEST_POSTGRESQL` for configurado explicitamente para um caminho inválido,
o teste falha; a ausência não é convertida em falso sucesso.

## Limitações conhecidas

- A inspeção é estática e conservadora; ainda não faz inferência de tipos
  completa, análise de fluxo interprocedural ou análise de todos os pacotes
  externos.
- `--backend native` verifica compatibilidade no gerador C++; não substitui um
  compilador AOT universal para todos os módulos oficiais.
- `jls cli test <nome>` delega ao runner de testes do projeto filtrado pelo
  nome; não inventa uma segunda sintaxe de teste para comandos.
- O terminal V1 é um terminal de console com ANSI e recursos do JLShell. Um
  renderer gráfico de terminal não faz parte desta entrega.
- Um programa de UI empacotado pode exigir o runtime WebView2 quando utilizar
  esse backend; isso não é incluído silenciosamente no artefato.

## Compatibilidade e segurança

As formas anteriores de callback sem contexto continuam aceitas. O novo
contexto é opt-in por ter um parâmetro. As correções e o registro de CLI
rejeitam caminhos fora do projeto e não executam código durante análise,
registro ou prévia de correção.

