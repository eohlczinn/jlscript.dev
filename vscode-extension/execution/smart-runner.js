const { JLScriptRunner } = require("./jls-runner");
const { selectExecution } = require("./execution-policy");

class SmartJLScriptRunner {
  constructor(vscode, executableResolver, output, options = {}) {
    this.vscode = vscode;
    this.output = output;
    this.outputRunner = new JLScriptRunner(
      vscode,
      executableResolver,
      output,
      options,
    );
    this.selectExecution = options.selectExecution || selectExecution;
    this.serial = 0;
  }

  stop() {
    this.serial++;
    const wasRunning = Boolean(this.outputRunner.activeChild);
    this.outputRunner.cancel();
    return Promise.resolve(wasRunning);
  }

  isRunning() {
    return Boolean(this.outputRunner.activeChild);
  }

  dispose() {
    this.serial++;
    this.outputRunner.dispose();
  }

  async execute(document, options = {}) {
    this.stop();
    const serial = this.serial;
    const decision = options.forceTerminal
      ? { mode: "terminal", reason: "terminal selecionado nas configurações", file: document.fileName }
      : await this.selectExecution(document, { explicitOutput: options.forceOutput === true });
    if (serial !== this.serial) return { ...decision, cancelled: true };
    if (options.forceOutput && decision.mode === "terminal") {
      this.vscode.window.showWarningMessage("Este programa precisa de um terminal interativo. Execute no JLShell.");
      return { ...decision, cancelled: true };
    }
    if (decision.mode === "output") {
      const result = await this.outputRunner.execute(document);
      return { ...decision, ...result };
    }

    const vscode = this.vscode;
    this.output.clear();
    this.output.appendLine(`[ JLScript ] Terminal — ${decision.reason}`);
    const tools = vscode.extensions?.getExtension("eohlczin.jlscript-tools");
    if (tools) {
      try {
        await tools.activate();
        if (serial !== this.serial) return { ...decision, cancelled: true };
        const result = options.web
          ? await vscode.commands.executeCommand("jls.executarNoJLShell", document, "web")
          : await vscode.commands.executeCommand("jls.executarNoJLShell", document);
        return { ...decision, ...result, started: result?.requested === true };
      } catch (error) {
        this.output.appendLine(`[JLShell] ${error.message}`);
        vscode.window.showErrorMessage(`Não foi possível executar no JLShell: ${error.message}`);
        return { ...decision, failed: true };
      }
    }
    vscode.window.showErrorMessage(
      "Para executar no terminal oficial, instale a extensao JLScript Tools.",
    );
    return { ...decision, failed: true };
  }
}

module.exports = { SmartJLScriptRunner };
