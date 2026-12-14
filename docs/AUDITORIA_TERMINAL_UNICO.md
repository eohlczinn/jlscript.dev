# Auditoria inicial da unificação do terminal JLScript

Escopo: preservar o terminal interativo de jls.exe e retirar o motor separado somente após a migração e os testes. Nenhum executável deve ser removido nesta etapa.

## Referências no checkout local
- Original: src/application/cli/terminal.cpp contém o prompt, histórico persistente, autocomplete e integração com o editor. src/application/cli/bridge/local_bridge.cpp valida a operação autenticada runFile; a execução no terminal passa por executarArquivo.
- Motor paralelo: src/application/cli/terminal/standalone_main.cpp contém classe Shell e ponto de entrada próprio. Inventariar e testar os comandos, perfis e modos -c/--script antes de decidir o que migrar para jls.exe.
- Build: CMakeLists.txt declara o entrypoint independente; src/tooling/build/native_project_graph.cpp ainda conhece standalone_main.cpp. Verificar importadores, receita, tarefas e artefatos do Native Build antes de retirar o alvo.
- Distribuição: installer/scripts/Build-JLShellPortable.ps1 e installer/scripts/Install-JLShell.ps1 mantêm pacote e instalação separados, com PATH próprio. Verificar manifests, workflow e recursos de versão.
- VS Code: vscode-extension-tools/execution/jlshell-manager.js já inicia jls repl, mas a extensão Tools ainda declara o perfil independente. vscode-extension/execution/smart-runner.js ainda tem caminhos que passam por jls run fora da sessão oficial. O comando web já existe separado; o botão padrão e a ponte não devem abrir um terminal paralelo.
- Documentação: docs/JLSHELL_INDEPENDENTE.md documenta a distribuição separada; docs/INDEPENDENT_ENGINE.md registra resultados antigos do build. Distinguir instruções atuais de registros históricos.

## Critérios de aceite
1. Preservar a experiência interativa, JLS AI, histórico, autocomplete, diagnósticos e comandos de sistema; verificar paridade por recurso antes de retirar o executável.
2. No VS Code, Executar envia CLI e web ao terminal original; parar e executar novamente não cria sessões ou servidores duplicados. A ponte deve manter validação de workspace, autorização e argumentos estruturados; sem comandos de shell arbitrários.
3. Executar o Native Build com -Werror, testar CLI/WASM/DIST/DISC/módulos/compilação e integração real do VS Code, e gerar os VSIX. Só então retirar o alvo, o pacote independente e a configuração antiga do PATH.

Validação pendente: compilação, testes no VS Code e empacotamento não executados nesta auditoria.

## Etapa implementada

- Executar e Executar projeto web usam a ponte do JLShell original. A extensão não recorre a outra tarefa de terminal quando JLScript Tools não está disponível. Executar no painel Saída continua separado e explícito.
- Um arquivo com import de #ui e seleção literal app.motor("web") ou app.backend("web") é tratado como web. O terminal executa dev com uma porta automática e preserva uma distribuição anterior em backup.
- Parar sinaliza o mesmo preview; a sessão do terminal é mantida. A extensão verifica se o runtime anunciou suporte a runWeb.
- .start, .jobs, .wait e .stop usam o gerenciador nativo de processos já existente, com estado na sessão do terminal original.

## Evidências desta etapa

- Teste real no Extension Host do VS Code: Executar acionou jls.exe repl, reutilizou a sessão e manteve variáveis entre duas execuções. O teste também verificou diagnósticos, entrada interativa, cancelamento de entrada, UI nativa e Ctrl+L.
- O teste real acima usou o runtime anterior já compilado e valida a extensão/ponte CLI. A integração web e os processos migrados exigem o runtime recompilado e uma nova rodada de testes.
- O Native Build foi iniciado em modo estrito com o plano contendo -Werror. Até validar a migração, o alvo e o instalador independentes permanecem intactos.


## Arquivos tocados nesta mudança (29)

22 arquivos existentes editados, um relatório criado e seis arquivos retirados. A árvore de trabalho já continha alterações; não atribuir o git diff global a esta mudança.

### Runtime e terminal (7)
- `src/application/cli/terminal.cpp`
- `src/application/cli/terminal.hpp`
- `src/application/cli/repl/repl_commands.cpp`
- `src/application/cli/jls_cli.cpp`
- `src/application/cli/wasm_serve.cpp`
- `src/application/cli/bridge/bridge_protocol.cpp`
- `src/application/cli/bridge/local_bridge.cpp`

### Extensões VS Code (7)
- `vscode-extension/execution/commands.js`
- `vscode-extension/execution/smart-runner.js`
- `vscode-extension/execution/execution-policy.js`
- `vscode-extension-tools/extension.js`
- `vscode-extension-tools/package.json`
- `vscode-extension-tools/execution/jlshell-manager.js`
- `vscode-extension-tools/execution/local-bridge.js`

### Build e instalador (4)
- `src/tooling/build/native_project_graph.cpp`
- `jls-native-build.plan`
- `CMakeLists.txt`
- `installer/installer.iss`

### Testes (3)
- `tests_oficioal/editor/smart-runner.test.js`
- `tests_oficioal/editor/run-modes.test.js`
- `tests_oficioal/editor/jlshell.vscode.test.js`

### Documentação reescrita (1)
- `docs/JLSHELL_INDEPENDENTE.md`

### Relatório criado (1)
- `docs/AUDITORIA_TERMINAL_UNICO.md`

### Arquivos retirados (6)
- `src/application/cli/terminal/standalone_main.cpp`
- `src/tooling/build/jlshell-sources.txt`
- `installer/scripts/Build-JLShellPortable.ps1`
- `installer/scripts/Install-JLShell.ps1`
- `installer/windows/jlshell-version.rc.in`
- `installer/windows/jlshell.profile`


## Resultado final

- Native Build final: 287 tarefas verificadas, com -Werror no plano. O runtime rejeita o alvo independente jlshell.
- VS Code real, em perfil isolado: o botão Executar reutilizou o terminal original para CLI e WASM; Parar encerrou ambos sem fechar a sessão. Diagnósticos, Unicode, histórico de terminal, entrada e UI nativa passaram. A extensão oferece um único perfil JLShell.
- Testes CLI: execução .jls, listagem de módulos, tarefas, aliases, ambiente, modo de comando avulso e arquivo .jlsh. DISC Windows x64 gerou um executável na pasta descartável.
- Dois VSIX e um instalador Windows x64 gerados em D:\JLScripter\artifacts\terminal-unico-20261211-203345. Os VSIX foram validados como arquivos ZIP íntegros; o instalador foi compilado, não executado nem assinado.
- O jlshell.exe antigo de build foi arquivado em backup-legado. A instalação atual e o PATH do usuário não foram modificados. Nada publicado ou enviado ao GitHub.

