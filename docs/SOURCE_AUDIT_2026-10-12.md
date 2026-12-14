# Auditoria do src e configuração C++ — 12/10/2026

Checkout verificado: `D:\JLScripter`; MSYS2 UCRT64, CMake/Ninja, Release.
Compilador existente: `C:\msys64\ucrt64\bin\c++.exe`. Nenhuma toolchain,
arquitetura ou funcionalidade do runtime foi substituída.

## Causa dos diagnósticos da imagem

O runtime é C++17 no CMake, mas `.vscode/c_cpp_properties.json` usava
`gnu++20`. O header de filesystem do próprio GCC confirma a diferença:
`u8string()`/`generic_u8string()` retornam `std::string` no modo usado pelo
runtime e `std::u8string` quando `char8_t` está ativo. Assim surgiam erros de
atribuição, concatenação e conversão nas áreas de pacotes. Não era necessário
reescrever código UTF-8 válido em C++17 nem apagar verificações de integridade.

A configuração também inventava `_DEBUG`, `UNICODE` e `_UNICODE`, ausentes
das opções reais desse build. Esses defines foram retirados do fallback.

## Arquivos e integração

- `.vscode/c_cpp_properties.json`: C++17, compilador do CMake, includes de
  `src`, headers gerados/dependências e `build/compile_commands.json`.
  A busca de símbolos se limita ao código ativo, não a backups/dependências
  encontrados por uma busca recursiva na raiz inteira.
- `CMakeLists.txt`: exportação da base de compilação por padrão com
  Ninja/Makefiles; teste de coerência do editor registrado no CTest.
- `tests_oficioal/integration/editor/audit_cpp_config.py`: verifica todos os `.cpp`
  do target `jls`, padrão/compilador e contrato de filesystem; opcionalmente
  compila cada header isoladamente com as opções reais do build.
- `tests_oficioal/jls.json`: limite explícito do projeto de fixtures, sem dependências.
  Impede testes de compilação standalone de herdar providers instalados na
  raiz do repositório. Não remove ou altera o PostgreSQL instalado pelo usuário.
- `src/README.md`: instruções de configuração e de repetição da auditoria.

Os diagnósticos continuam **ativos**. O editor utiliza a base produzida pelo
build, como descrito pela [documentação oficial do C/C++](https://code.visualstudio.com/docs/cpp/customize-cpp-settings).
O suporte da geração da base é documentado pelo
[CMake](https://cmake.org/cmake/help/latest/variable/CMAKE_EXPORT_COMPILE_COMMANDS.html).

## Verificação executada

```powershell
cmake -S . -B build -D CMAKE_EXPORT_COMPILE_COMMANDS=ON -D JLS_WARNINGS_AS_ERRORS=ON
cmake --build build --clean-first --parallel 4
python tests_oficioal/integration/editor/audit_cpp_config.py --build build --headers --jobs 2
.\build\jls.exe --version
.\build\jls.exe run tests_oficioal/cli/fixtures/hello.jls
```

- **147 unidades C++ de src** registradas no runtime; build limpo completo
  compilado e linkado com `-Wall -Wextra -Wpedantic -Werror`, sem erros.
- **140 headers** compilados individualmente: nenhum include ausente ou erro
  de tipo encontrado nessa verificação.
- **100/100 CTests selecionados aprovados**, em 104,82 s. A primeira execução
  encontrou duas fixtures herdando a dependência PostgreSQL da raiz; a criação
  do projeto de testes isolado corrigiu ambas e a suíte inteira foi repetida.
- `jls --version`: `JLScript 3.2.0`.
- Execução `.jls` real: `ola-cli`.
- PostgreSQL na raiz permanece `postgresql@1.0.0`; sem transação pendente.

Os 10 testes de aparelho/áudio físico/janelas visuais excluídos não são
considerados revalidados nesta auditoria. Os testes de protocolo, arquivos,
SQLite/PostgreSQL, CLI/REPL, bytecode, retorno PT/EN, scopes e segurança
integram a seleção de 100 testes acima.

O runtime instalado foi preservado: há um JLShell do usuário aberto, e as
mudanças desta tarefa são de configuração/documentação/testes, não de comportamento
do executável. O novo build executável está em `build/jls.exe`.

## Evidências e limite da validação visual

Logs em `artifacts/source-audit/2026-10-12/`: `configure.log`,
`clean-build.log`, `headers-first-pass.log`, `ctest.log` (primeira execução),
`ctest-final.log` (100 aprovados), `build-final.log`.
Relatório detalhado dos headers:
`artifacts/source-audit/headers-7ccce40a3aee4819b71582b8c08ea084/report.json`.
Backups da configuração anterior: `artifacts/source-audit/2026-10-12/config-before/`.

Duas tentativas de abrir um Extension Host C/C++ isolado foram bloqueadas pelo
instalador ativo do VS Code: `Code is currently being updated` e mutex
`vscode-updating`. Logs `cpp-host.log` e `cpp-host-retry.log`.
O teste do editor **não chegou a executar**; não é apresentado como aprovação
visual nem como zero diagnósticos na janela atual do usuário. Nenhum processo
do editor/atualizador foi encerrado para forçar a verificação.

Depois de salvar os arquivos e concluir a atualização/reinicialização do VS Code,
a configuração corrigida e a base do CMake estarão disponíveis. Se restar
diagnóstico antigo em cache, execute `Developer: Reload Window`.
Compilação/header checks não garantem ausência de todo bug de lógica possível.
