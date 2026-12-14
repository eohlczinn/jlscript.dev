const fs = require("fs");
const path = require("path");
const { SmartJLScriptRunner } = require("./smart-runner");
const { isWebApplication } = require("./execution-policy");

function trustedWorkspace(vscode) {
  if (vscode.workspace.isTrusted !== false) return true;
  vscode.window.showWarningMessage("Autorize este workspace no VS Code para executar JLScript.");
  return false;
}

async function prepareDocument(vscode, resolveInterpreter) {
  if (!trustedWorkspace(vscode)) return null;
  const document = vscode.window.activeTextEditor?.document;
  if (!document) {
    vscode.window.showErrorMessage("Abra um arquivo .jls para executar.");
    return null;
  }
  if (!["jls", "jlscript"].includes(document.languageId) && path.extname(document.fileName).toLowerCase() !== ".jls") {
    vscode.window.showErrorMessage("Este comando só executa arquivos .jls.");
    return null;
  }
  if (document.isUntitled) {
    vscode.window.showErrorMessage("Salve o arquivo antes de executar.");
    return null;
  }
  if (document.isDirty && !await document.save()) {
    vscode.window.showErrorMessage("Não foi possível salvar o arquivo antes da execução.");
    return null;
  }
  const executable = resolveInterpreter();
  if (path.isAbsolute(executable) && !fs.existsSync(executable)) {
    vscode.window.showErrorMessage(`Interpretador não encontrado: ${executable}`);
    return null;
  }
  return document;
}

const projectCommands = {
  "jls.preview": "preview",
  "jls.previewWasm": "previewWasm",
  "jls.build": "buildProject",
  "jls.dist": "distProject",
  "jls.distWasm": "distWasm",
  "jls.distPwa": "distPwa",
  "jls.disc": "discProject",
  "jls.test": "testProject",
  "jls.dependencies": "listModules",
  "jls.check": "checkFile",
};

async function projectTerminal(vscode, document, operation) {
  const tools = vscode.extensions?.getExtension("eohlczin.jlscript-tools");
  if (!tools) {
    vscode.window.showErrorMessage("Instale JLScript Tools para executar no terminal oficial.");
    return { failed: true };
  }
  await tools.activate();
  return vscode.commands.executeCommand("jls.executarNoJLShell", document, operation);
}

function register(vscode, context, resolveInterpreter) {
  const output = vscode.window.createOutputChannel("JLScript");
  const runner = new SmartJLScriptRunner(vscode, resolveInterpreter, output);
  context.subscriptions.push(output, runner);
  for (const [id, operation] of Object.entries(projectCommands)) {
    context.subscriptions.push(vscode.commands.registerCommand(id, async () => {
      try {
        const document = await prepareDocument(vscode, resolveInterpreter);
        if (!document || document.uri.scheme !== "file") return;
        return await projectTerminal(vscode, document, operation);
      } catch (error) {
        vscode.window.showErrorMessage(error.message);
      }
    }));
  }
  context.subscriptions.push(vscode.commands.registerCommand("jls.executar", async () => {
    try {
      const document = await prepareDocument(vscode, resolveInterpreter);
      if (!document) return;
      return await runner.execute(document, { forceTerminal: true, web: isWebApplication(document) });
    } catch (error) {
      vscode.window.showErrorMessage(error.message);
      return { failed: true };
    }
  }));
  context.subscriptions.push(vscode.commands.registerCommand("jls.executarWeb", async () => {
    const document = await prepareDocument(vscode, resolveInterpreter);
    if (document?.uri.scheme === "file") return runner.execute(document, { forceTerminal: true, web: true });
  }));
  context.subscriptions.push(vscode.commands.registerCommand("jls.executarNoOutput", async () => {
    const document = await prepareDocument(vscode, resolveInterpreter);
    if (document) return runner.execute(document, { forceOutput: true });
  }));
  context.subscriptions.push(
    vscode.commands.registerCommand("jls.executarDesktop", async () => {
      const document = await prepareDocument(vscode, resolveInterpreter);
      if (document) return runner.execute(document, { forceTerminal: true });
    }),
  );
  context.subscriptions.push(vscode.commands.registerCommand("jls.parar", async () => {
    let runnerStopped = false;
    let shellStopped = false;

    try {
      runnerStopped = (await runner.stop()) === true;
    } catch (error) {
      output.appendLine(`[Runner] ${error.message}`);
    }

    try {
      const tools = vscode.extensions.getExtension("eohlczin.jlscript-tools");

      if (tools?.isActive) {
        const commands = await vscode.commands.getCommands(true);

        if (commands.includes("jls.tools.parar")) {
          shellStopped = (
            await vscode.commands.executeCommand("jls.tools.parar")
          ) === true;
        }
      }
    } catch (error) {
      output.appendLine(`[JLShell] ${error.message}`);
    }

    const stopped = runnerStopped || shellStopped;

    output.appendLine(
      stopped
        ? "Solicitacao de parada enviada."
        : "Nenhuma execucao confirmou a solicitacao de parada."
    );

    return stopped;
  }));
  context.subscriptions.push(vscode.commands.registerCommand("jls.ajuda", () =>
    vscode.commands.executeCommand("markdown.showPreview", vscode.Uri.file(path.join(context.extensionPath || path.dirname(__dirname), "README.md")))
  ));
  return (document, version, diagnostics) => {
    if (document.version === version && runner.outputRunner.diagnostics) {
      require("./runtime-diagnostics").publish(vscode, runner.outputRunner.diagnostics, document, diagnostics);
    }
  };
}

module.exports = { register, prepareDocument, trustedWorkspace, projectTerminal };
