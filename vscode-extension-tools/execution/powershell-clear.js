const path = require("path");

// ConPTY can translate Clear-Host into viewport-only redraws. Complete the
// explicit PowerShell action in the frontend that actually owns scrollback.
function registerPowerShellClear(vscode, output) {
  if (typeof vscode.window.onDidEndTerminalShellExecution !== "function")
    return { dispose() {} };
  return vscode.window.onDidEndTerminalShellExecution(async (event) => {
    const terminal = event.terminal;
    if (!terminal || terminal !== vscode.window.activeTerminal || event.exitCode !== 0) return;
    if (vscode.workspace.getConfiguration("jlscript").get("powerShellClear", true) === false) return;
    const executable = path.basename(String(terminal.creationOptions?.shellPath || "")).toLowerCase();
    if (!/^(powershell|pwsh)(\.exe)?$/.test(executable) && !/\b(powershell|pwsh)\b/i.test(terminal.name || "")) return;
    const line = event.execution?.commandLine;
    if (!line || line.isTrusted === false || !/^(clear|cls|clear-host)\s*;?$/i.test(line.value.trim())) return;
    try {
      await vscode.commands.executeCommand("workbench.action.terminal.clear");
      output.appendLine("PowerShell clear: painel e scrollback limpos no VS Code.");
    } catch (error) {
      output.appendLine(`PowerShell clear: ${error.message}`);
    }
  });
}

module.exports = { registerPowerShellClear };
