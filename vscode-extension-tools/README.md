# JLScript Tools

Escolha **JLShell Independente** no menu de perfis do terminal do VS Code para abrir o executável portátil. A opção `jlscript.shellPath` aponta para um executável personalizado. O perfil **JLShell** continua disponível para sessões persistentes do REPL JLScript.

![JLScript](images/brand-banner.png)

[Site oficial](https://blog-jlscript.netlify.app/)

Recursos complementares para usar a JLS AI e o JLShell no VS Code. Requer a extensão **JLScript Language** e o runtime JLScript no computador.

Use o VSIX desta pasta junto do VSIX de JLScript Language gerado na mesma revisão do projeto.

- **Executar com JLS AI** abre uma sessão assistida persistente com `Ctrl+Alt+Enter`.
- **Ativar Copilot JLScript** habilita sugestões da IA com autorização por workspace. `Tab` aceita a sugestão.
- **Abrir JLShell** disponibiliza o terminal e o perfil JLShell.
- **Executar arquivo no JLShell** usa a integração local do terminal.
- **JLS_AI — Acompanhar arquivo ao vivo** acompanha o arquivo salvo.

A extensão principal cuida de executar arquivos, autocomplete local, documentação, assinaturas e diagnósticos. Desabilitar JLScript Tools mantém esses recursos disponíveis.

O executável configurado em `jlscript.compilerPath` é compartilhado pela API da extensão principal. Configurações de IA continuam em `jls.ai.inline.*`, e a autorização é guardada no workspace desta extensão. Ao instalar pela primeira vez, ative o Copilot pela paleta de comandos para autorizar o uso do contexto do código.
