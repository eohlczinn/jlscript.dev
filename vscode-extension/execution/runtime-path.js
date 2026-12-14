const fs = require("fs");
const path = require("path");

function resolveInterpreter(vscode) {
  const configured = vscode.workspace.getConfiguration("jlscript").get("compilerPath") ||
    (process.platform === "win32" ? "jls.exe" : "jls");
  if (path.isAbsolute(configured)) return configured;
  if (process.platform === "win32" && ["jls", "jls.exe"].includes(configured.toLowerCase())) {
    for (const relative of ["Programs/JLScript/bin/jls.exe", "JLScript/jls.exe"]) {
      const installed = path.join(process.env.LOCALAPPDATA || "", relative);
      if (fs.existsSync(installed)) return installed;
    }
  }
  return configured;
}

module.exports = { resolveInterpreter };
