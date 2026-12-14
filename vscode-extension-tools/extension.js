const vscode = require("vscode");
const { JLShellManager } = require("./execution/jlshell-manager");
const { registerPowerShellClear } = require("./execution/powershell-clear");

async function activate(context) {
  const language = vscode.extensions.getExtension("EohLczin.jlscripter");
  if (!language) throw new Error("Instale JLScript Language para usar JLScript Tools.");
  const core = await language.activate();
  require("./core-api").connect(core);
  const copilot = require("./execution/ai-inline").register(vscode, context, core.resolveInterpreter);
  if (copilot) context.subscriptions.push(core.registerInlineAssistant(() => copilot.enabled()));

  const output = vscode.window.createOutputChannel("JLScript Tools");
  const shell = new JLShellManager(vscode, core.resolveInterpreter, output, context);
  context.subscriptions.push(output, shell, registerPowerShellClear(vscode, output));
  const shellAction = action => async (document, mode) => {
    if (!core.trustedWorkspace()) return;
    try { return await action(document?.uri ? document : vscode.window.activeTextEditor?.document, mode); }
    catch (error) {
      output.appendLine("JLShell: " + error.message);
      vscode.window.showErrorMessage(error.message);
      return { failed: true, message: error.message };
    }
  };
  context.subscriptions.push(
    vscode.commands.registerCommand("jls.abrirJLShell", shellAction(document => shell.open(document))),
    vscode.commands.registerCommand("jls.executarNoJLShell", shellAction(async (document, mode) => {
      const version = document?.version;
      const result = await shell.run(document, mode);
      if (result.requested && core.publishRuntimeDiagnostics) {
        core.publishRuntimeDiagnostics(document, version, []);
        result.completion.catch(error => {
          if (error.diagnostic) core.publishRuntimeDiagnostics(document, version, [error.diagnostic]);
        });
      }
      return result;
    })),
    vscode.commands.registerCommand("jls.tools.parar", shellAction(() => shell.stop())),
    vscode.commands.registerCommand("jls.tools.reiniciar", shellAction(document => shell.restart(document))),
    vscode.commands.registerCommand("jls.tools.limpar", shellAction(document => shell.clear(document))),
  );
  if (vscode.window.registerTerminalProfileProvider && vscode.TerminalProfile)
    context.subscriptions.push(
      vscode.window.registerTerminalProfileProvider("jls.shell", { provideTerminalProfile: () => shell.profile() }),
    );

  const executeAi = mode => async () => {
    const document = await core.prepareDocument();
    if (document) return vscode.commands.executeCommand("jls.executarNoJLShell", document, mode);
  };
  context.subscriptions.push(
    vscode.commands.registerCommand("jls.executarIA", executeAi("runAi")),
    vscode.commands.registerCommand("jls.acompanharIA", executeAi("watchAi")),
  );
}

function deactivate() {}
module.exports = { activate, deactivate };
