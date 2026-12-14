# Entrada interativa, retorno e extensão — 12/10/2026

> Registro histórico. Atualização de 02/11/2026: `chat()` lê imediatamente e retorna String; os módulos públicos `#image` e `#audio` foram removidos. Consulte `reports/stabilization-2026-11-02.md` para o estado atual.
Checkout: `D:\JLScripter`. Runtime e extensão continuam na versão **3.2.0**.

## Correções e responsabilidades

- `src/runtime/core/builtin.cpp`: `chat` continua sendo uma solicitação adiada.
  O primeiro `mostrar`/`show` lê e guarda a resposta no objeto da solicitação;
  exibições posteriores reutilizam o texto. `ler` retorna uma string imediatamente.
  Nenhuma alteração global de formatação ou coerção de `Value` foi necessária.
- `src/std/console/console.hpp` e `.cpp`: entrada centralizada, serializada e
  Unicode através do leitor Windows já existente. EOF é erro, não resposta vazia.
  Somente processos com `JLS_EDITOR_INPUT_TOKEN` emitem solicitações estruturadas
  no stderr; execuções normais continuam usando stdin/stdout.
- `vscode-extension/execution/editor-input.js`: recebe essas solicitações e usa
  `showInputBox`; encaminha a resposta ao stdin real do runtime. Suporta mensagens
  fragmentadas, caracteres Unicode, resposta vazia, senha e cancelamento.
- `execution/jls-runner.js` e `jlsai-bridge.js`: token aleatório por execução,
  decodificação incremental UTF-8 e descarte do diálogo/processo anteriores.
  Textos comuns do stdout não são interpretados como pedidos de entrada.
- `extension.js` e `package.json`: comandos de ajuda e parada e atalhos documentados.
  Os dois modos de execução continuam separados; não foram duplicados botões.
- `README.md` da extensão: guia de uso, exemplos, atalhos e limites reais,
  substituindo a apresentação inicial voltada apenas à arquitetura interna.
- `images/jls-logo.png`: imagem oficial fornecida para a miniatura da extensão.
  `images/jls-file-icon.png`: imagem transparente fornecida para arquivos JLS.
  Os hashes dos arquivos instalados são iguais aos das imagens originais.

O parser, a AST e o controle de fluxo não precisaram de alteração: a chamada
`name(10+10)` fornece **um argumento**, portanto a falta de `b` é corretamente
diagnosticada como JL013. `name(10, 10)` usa dois argumentos; `return` e `retorne`
foram validados também na compilação C++ nativa.

## Validação real

```powershell
cmake --build build --parallel 4
.\build\jls.exe --version
ctest --test-dir build --output-on-failure -j 4
ctest --test-dir build --rerun-failed --output-on-failure -j 1
$env:JLS_EXECUTABLE = 'D:\JLScripter\build\jls.exe'
# Na pasta vscode-extension:
npm run compile
npm run lint
npm test
npm run package
```

- Build/link aprovados; versão: `JLScript 3.2.0`.
- 113 CTests executados: 111 aprovados na rodada paralela; descoberta Bluetooth
  e teste de tempo de concorrência excederam limites sob carga. Ambos passaram
  ao repetir isoladamente, sem alterar o runtime nem relaxar as verificações.
- 15 suítes da extensão aprovadas, incluindo runner com `jls.exe` real, entrada,
  cancelamento, Unicode, senha, EOF e reutilização da resposta de `chat`.
- `chat` validado também em ConPTY Windows real, com `João 🧪` e Enter (`CR`).
- 105 testes Python da JLS AI e 13 testes de configuração/terminal com o runtime
  instalado aprovados. Perfis e configurações do usuário não foram apagados.
- Runtime instalado atualizado com backup; o fluxo de entrada foi repetido nele.
- VSIX instalado com sucesso pelo CLI oficial do VS Code. É necessário recarregar
  a janela para o Extension Host ativo carregar a nova implementação.

## Limites e recuperação

A janela atual do VS Code não foi controlada ou recarregada automaticamente:
não se afirma validação visual da janela do usuário. Output continua somente
leitura; o local de resposta é a caixa de entrada da extensão.

O terminal JLSAI usa outro caminho de captura e ainda não recebe esse diálogo.
Para programas interativos no editor, use **Executar JLS**. A entrada continua
bloqueante e de uma linha; não é um novo subsistema assíncrono do interpretador.

Código e recursos ativos são enviados ao repositório privado confirmado.
Caches, builds, dependências baixadas, perfis locais e backups permanecem no
computador e ficam fora do índice. O índice anterior foi preservado em `.git/`;
o `index.lock` vazio e abandonado desde 02/10 também foi preservado, depois de
confirmar que não havia processo Git ativo. Não houve reset, limpeza do disco
ou reescrita do histórico.
