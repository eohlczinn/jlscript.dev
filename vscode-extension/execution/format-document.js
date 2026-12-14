const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const { execFile } = require("node:child_process");
const { promisify } = require("util");
const exec = promisify(execFile);

function register(vscode, selector, context, resolveInterpreter) {
  if (!vscode.languages?.registerDocumentFormattingEditProvider) return;
  context.subscriptions.push(vscode.languages.registerDocumentFormattingEditProvider(selector, {
    async provideDocumentFormattingEdits(document, _, cancellation) {
      if (!vscode.workspace.isTrusted || cancellation.isCancellationRequested) return [];
      const text = document.getText();
      const version = document.version;
      const controller = new AbortController();
      const listener = cancellation.onCancellationRequested(() => controller.abort());
      let temporary;
      try {
        temporary = await fs.mkdtemp(path.join(os.tmpdir(), "jls-vscode-fmt-"));
        const file = path.join(temporary, "buffer.jls");
        await fs.writeFile(file, text, { encoding: "utf8", flag: "wx" });
        await exec(resolveInterpreter(), ["fmt", file], {
          cwd: temporary, windowsHide: true, timeout: 10000, signal: controller.signal,
        });
        const formatted = await fs.readFile(file, "utf8");
        if (cancellation.isCancellationRequested || document.version !== version || formatted === text) return [];
        return [vscode.TextEdit.replace(new vscode.Range(document.positionAt(0), document.positionAt(text.length)), formatted)];
      } catch (error) {
        if (!cancellation.isCancellationRequested)
          vscode.window.showWarningMessage("JLScript não conseguiu formatar o arquivo. Verifique o runtime e o comando jls fmt.");
        return [];
      } finally {
        listener.dispose();
        if (temporary) await fs.rm(temporary, { recursive: true, force: true }).catch(() => {});
      }
    },
  }));
}

module.exports = { register };
