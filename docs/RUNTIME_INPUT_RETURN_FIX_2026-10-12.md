# Correções reais de chat e retorno no src — 12/10/2026

> Registro histórico. Atualização de 02/11/2026: `chat()` lê imediatamente e retorna String; os módulos públicos `#image` e `#audio` foram removidos. Consulte `reports/stabilization-2026-11-02.md` para o estado atual.
## Falhas reproduzidas antes da correção

1. O terminal assistido iniciava o runtime dentro da captura Python, sem canal
   de stdin nem apresentação da pergunta enquanto o filho aguardava resposta.
2. A resposta já lida por `chat` continuava sendo um `NativeObject`: o texto era
   exibido, mas o retorno de uma função não se comportava como string em comparações.
3. O dispatch de chamadas escolhia builtins antes de funções do escopo. Uma função
   declarada com um nome como `api` ou `esperar` não era a função realmente executada.

Essas três falhas foram demonstradas por testes reais antes de alterar o runtime.

O trecho `va n chat('nome?')` tem outro problema: falta `=`. A sintaxe oficial
continua sendo `va n = chat('nome?')`; o parser agora explica essa exigência.
Não foram criados parâmetros implícitos para chamadas com argumentos ausentes.

## Arquivos e responsabilidades

- `src/runtime/core/builtin.cpp/.hpp`: a solicitação de `chat` continua adiada;
  a resposta é cacheada e protegida por mutex. `Builtin::resolverEntrada` materializa
  respostas já lidas como `ValueType::STRING`, sem iniciar leitura ao consultar a variável.
- `src/runtime/interpreter/expressions.cpp`: identificadores entregam a resposta
  de uma solicitação já resolvida como string. Não muda a formatação global de objetos.
- `src/runtime/interpreter/functions.cpp`: retorna o valor materializado e resolve
  funções do escopo antes de builtins, preservando closures e validação de argumentos.
- `src/compiler/cpp_generator.cpp`: funções declaradas `show`/`esperar` também
  prevalecem sobre os atalhos nativos no backend C++, alinhando os dois caminhos.
- `src/application/ai/process_runner.cpp/.hpp`: canal separado de entrada,
  frames autenticados por nonce e callback para o dono nativo do console.
  stdout permanece reservado à resposta JSON. A espera humana não consome o timeout
  do processo. No Windows, um Job Object encerra a árvore pertencente à execução
  em caso de falha/timeout, evitando deixar Python/runtime órfãos.
- `src/application/ai/jlai_engine.cpp`: configura o canal e reutiliza
  `Console::entrada` para ler a resposta; não cria outro interpretador.
- `src/application/cli/jls_cli_ai.cpp` e `console_win32.cpp/.hpp`: leitor Unicode
  do Windows usado também no prompt persistente, com restauração do modo do console.
- `src/std/console/console.cpp`: encaminha o indicador de senha ao leitor nativo,
  que desativa echo no Windows. O canal do editor existente continua funcionando.
- `src/frontend/parser/declarations.cpp`: diagnóstico útil quando falta `=`.
- `JLS_AI/integration/runtime_input.py`: drena stdout/stderr do runtime real,
  transmite apenas solicitações explícitas ao processo nativo e entrega a resposta
  ao stdin do filho. Trata Unicode, fragmentação, resposta vazia, EOF e timeout.
- `JLS_AI/commands/handlers.py`: integra esse canal depois das verificações de
  caminho e permissão. Não usa mocks para executar programas.
- `JLS_AI/core/permissions.py`: admite callback de aprovação apenas para `ask`.
  `deny` continua bloqueado; uma confirmação não grava permissão permanente.
  O núcleo não depende de UI nem importa o módulo de integração.
- `CMakeLists.txt`: registra o teste ConPTY. Os fontes existentes continuam
  registrados automaticamente; não foram adicionadas dependências externas.

## Verificação

```powershell
cmake --build build --parallel 4
$env:JLS_EXECUTABLE = 'D:\JLScripter\build\jls.exe'
python tests_oficioal/integration/ai/test_runtime_input_windows.py -v
python -m unittest tests.ai.test_runtime_input -v
node tests_oficioal/editor/editor-input.test.js
```

Testes reais cobrem o terminal normal e o JLSAI persistente, uma segunda execução,
texto vazio, acentos/emoji, retorno de `chat` como string e retorno PT/EN.
Funções homônimas aos builtins são verificadas no interpretador e em um executável
C++ construído e executado de verdade. A aprovação é testada com um arquivo sentinela:
Enter não executa, `s` executa e o arquivo de configuração permanece idêntico.

Também são testados EOF, senha e pausa do timeout durante a resposta do usuário.
O fluxo Output → caixa de entrada usa o runner real da extensão com o novo runtime.

## Uso correto e instalação

```jls
func soma(a, b) {
    return a + b
}
mostrar(soma(10, 10))

va n = chat("nome?")
mostrar(n)
mostrar("Nome guardado: " + n)
```

A alteração do src não modifica um processo `jls.exe` já aberto. O executável
recompilado está em `build/jls.exe`; o instalado precisa ser atualizado junto
dos três arquivos Python alterados/adicionados, e o terminal antigo precisa ser
encerrado. A extensão já instalada usa caixa de entrada no modo normal e terminal
no assistido; recarregar o Extension Host ativa sua implementação instalada.

A validação atual é no Windows com a toolchain MSYS2 UCRT64 existente e `-Werror`.
Não se afirma validação visual da janela atual do usuário ou testes POSIX realizados.

## Resultado da entrega

- Build e link aprovados, mantendo `JLScript 3.2.0`.
- 111 testes Python da JLS AI, 17 CTests selecionados e 15 suítes da extensão aprovados.
- Os sete casos de terminal/retorno foram repetidos com o executável instalado,
  sem `JLS_AI_PATH` apontando para o checkout. O runner de entrada do editor também
  foi repetido contra essa instalação, incluindo `return nome` e igualdade de strings.
- Runtime atualizado em `%LOCALAPPDATA%\Programs\JLScript\bin\jls.exe`.
  SHA256: `B860139966787C880722222E0E000D71DFE5A075F8E3FFE8A9360D4F4B53B6DF`.
- Backup do executável anterior e dos Python alterados em
  `%LOCALAPPDATA%\Programs\JLScript\backups\native-input-return-5130d83c55fd4bb6b57e0983ba0045b7`.
- A sessão JLSAI antiga PID 2128 foi encerrada somente após autorização explícita.
  Nenhuma conversa persistida nem configuração do usuário foi apagada.
- `vscode-extension/extension.js` utiliza a raiz do workspace para o terminal JLSAI,
  evitando restringir a sessão à subpasta do primeiro arquivo executado.

O `server.jls` modificado pelo usuário durante a tarefa foi preservado. As novas
correções permanecem locais; não foi feito novo push automático nesta etapa.

## Caso da imagem: `nome(10+10)`

Depois da instalação, o caso informado no `server.jls` foi reproduzido exatamente
no executável instalado. `func nome(a, b)` exige dois argumentos, mas
`nome(10+10)` fornece somente um: a expressão resulta em `20`, associado a `a`.
O diagnóstico JL013 por ausência de `b` ocorre antes de executar o corpo;
não é uma falha de `return`.

A única alteração funcional desta verificação foi trocar a chamada em
`server.jls` para `mostrar(nome(10, 10))`. Não foram alterados o parser,
o interpretador, o compilador ou as regras de aridade para aceitar a chamada inválida.

Verificações com o `jls.exe` instalado:

- `jls --no-color run server.jls`: saída `20`, código de saída zero.
- `jls --no-color ai '.run "D:/JLScripter/server.jls"'`: autorização por execução
  respeitada, saída `20`, código de saída zero.
- `tests_oficioal/integration/ai/test_runtime_input_windows.py`: oito testes aprovados,
  incluindo a regressão nova que rejeita a chamada com `+` e verifica o retorno
  com argumentos separados por vírgula nos dois modos.

Os arquivos alterados nesta verificação são `server.jls`, o teste existente
`tests_oficioal/integration/ai/test_runtime_input_windows.py` e este registro. Não há
nova dependência nem necessidade de substituir o executável por causa desta chamada.
