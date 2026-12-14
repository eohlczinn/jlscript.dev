const path = require("path");
const fs = require("fs");
const { execFile } = require("child_process");
const { randomBytes } = require("crypto");
const { processResult } = require("./process-result");
const { EditorInput } = require("./editor-input");
const { executionDirectory } = require("./execution-policy");
const runtimeDiagnostics = require("./runtime-diagnostics");

class JLScriptRunner {
  constructor(vscode, executableResolver, output, options = {}) {
    this.vscode = vscode;
    this.executableResolver = executableResolver;
    this.output = output;
    this.spawnProcess = options.spawnProcess;
    this.activeChild = null;
    this.editorInput = null;
    this.runSerial = 0;
    this.diagnostics = vscode.languages?.createDiagnosticCollection?.("jls-runtime");
    this.codeActions = runtimeDiagnostics.registerCodeActions(vscode);
    this.diagnosticSupport = null;
  }

  stopActiveRun() {
    this.editorInput?.dispose();
    this.editorInput = null;
    const child = this.activeChild;
    this.activeChild = null;
    if (!child || child.exitCode !== null || child.killed) return;
    if (typeof child.kill === "function") child.kill();
  }

  cancel() {
    this.runSerial += 1;
    this.stopActiveRun();
  }

  dispose() {
    this.cancel();
    this.codeActions?.dispose();
    this.diagnostics?.dispose();
  }

  supportsDiagnostics(executable) {
    if (!this.diagnostics) return Promise.resolve(false);
    let signature = executable;
    if (path.isAbsolute(executable)) {
      try { signature += ":" + fs.statSync(executable).mtimeMs; } catch { return Promise.resolve(false); }
    }
    if (this.diagnosticSupport?.signature !== signature) {
      const check = new Promise(resolve => execFile(executable, ["--no-color", "run", "--help"], {
        windowsHide: true, timeout: 4000, maxBuffer: 64 * 1024,
        env: { ...process.env, JLS_NO_UPDATE_CHECK: "1" },
      }, (error, stdout) => resolve(!error && stdout.includes("--diagnostic"))));
      this.diagnosticSupport = { signature, check };
    }
    return this.diagnosticSupport.check;
  }

  async execute(document) {
    this.stopActiveRun();
    const runId = ++this.runSerial;
    const executable = this.executableResolver();
    const args = ["--no-color", "run", document.fileName];
    const structured = this.diagnostics ? await this.supportsDiagnostics(executable) : false;
    if (runId !== this.runSerial) return { cancelled: true };
    const version = document.version;
    this.diagnostics?.delete(document.uri);
    if (structured) args.push("--diagnostic", "json");
    const inputToken = randomBytes(16).toString("hex");
    let editorInput = null;
    this.output.clear();
    this.output.show(true);
    this.output.appendLine("[ JLScript ]");
    this.output.appendLine("");
    this.output.appendLine(`Executando ${path.basename(document.fileName)}...`);
    this.output.appendLine("");

    let diagnosticBuffer = "";
    const parsed = [];
    const appendLine = (line, ending) => {
      const diagnostic = runtimeDiagnostics.parse(line);
      if (diagnostic) {
        parsed.push(diagnostic);
        this.output.append(runtimeDiagnostics.format(diagnostic));
      } else this.output.append(line + ending);
    };
    const result = await processResult(
      executable,
      args,
      {
        cwd: executionDirectory(this.vscode, document),
        windowsHide: true,
        env: { ...process.env, JLS_EDITOR_INPUT_TOKEN: inputToken },
      },
      (text, stderr) => {
        if (runId !== this.runSerial) return;
        if (!stderr || !structured) { this.output.append(text); return; }
        const complete = (diagnosticBuffer + text).split("\n");
        diagnosticBuffer = complete.pop();
        for (const line of complete) appendLine(line, "\n");
      },
      this.spawnProcess,
      (child) => {
        if (runId === this.runSerial) {
          this.activeChild = child;
          this.editorInput = editorInput = new EditorInput(
            this.vscode,
            child,
            inputToken,
            this.output,
            () => runId === this.runSerial,
          );
        } else if (typeof child.kill === "function") child.kill();
      },
      (text, stderr) => (editorInput ? editorInput.filter(text, stderr) : text),
    );
    if (runId !== this.runSerial) return { ...result, cancelled: true };
    this.activeChild = null;
    editorInput?.dispose();
    this.editorInput = null;
    if (result.error) {
      this.output.appendLine(
        `Falha ao iniciar o runtime JLScript: ${result.error.message}`,
      );
      this.output.appendLine(`Executável procurado: ${executable}`);
      this.vscode.window.showErrorMessage(
        `Não foi possível executar JLScript: ${result.error.message}`,
      );
      return { ...result, failed: true };
    }

    const combined = `${result.stdout}${result.stderr}`;
    const failed = result.exitCode !== 0;
    if (diagnosticBuffer) appendLine(diagnosticBuffer, "");
    if (structured && failed && document.version === version)
      runtimeDiagnostics.publish(this.vscode, this.diagnostics, document, parsed);
    const codes = parsed.length ? parsed.map(data => data.code) : combined.match(/JL\d{3}/g) || [];
    const diagnosticCodes = failed ? [...new Set(codes)] : [];
    if (combined && !combined.endsWith("\n")) this.output.appendLine("");
    this.output.appendLine(
      failed
        ? `Execução finalizada com erro${diagnosticCodes.length ? `: ${diagnosticCodes.join(", ")}` : ` (código ${result.exitCode})`}.`
        : "Execução concluída.",
    );
    return { ...result, failed, diagnosticCodes };
  }
}

module.exports = { JLScriptRunner };
