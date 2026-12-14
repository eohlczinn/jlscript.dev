# JLShell: o terminal oficial do JLScript

Abra com jls ou jls repl. O antigo JLShell independente não é mais gerado nem distribuído. O perfil JLShell do VS Code inicia o mesmo jls.exe.

- Tab completa comandos, Ctrl+R pesquisa o histórico, Ctrl+L limpa a tela e sair encerra a sessão.
- .start, .jobs, .wait e .stop gerenciam tarefas. .exec recebe o programa e argumentos, sem executar texto em outro shell.
- .alias, .env, .tools, .project e .pkg estão no terminal original; use .help para ver os comandos.
- Para execução avulsa: jls repl -c ".tools". Para um arquivo local: jls repl --script arquivo.jlsh. Em scripts antigos, use .exec antes de chamar um programa externo. Configure tema e histórico com jls config; perfis externos não são executados automaticamente.
- No VS Code, deixe instaladas as extensões JLScript Language e JLScript Tools da mesma versão. Executar reutiliza o JLShell; para um app com app.motor("web"), gera WASM e abre um preview em uma porta automática. Parar encerra o programa/preview, não o terminal.
- Mantenha apenas o diretório bin oficial do JLScript no PATH. O instalador remove a entrada padrão antiga ao adicionar o JLScript ao PATH, sem tocar em entradas personalizadas.
