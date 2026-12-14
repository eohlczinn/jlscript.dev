const path = require("path");

function parse(line) {
  if (line.trimStart()[0] !== "{") return null;
  try {
    const data = JSON.parse(line);
    if (/^JL\d{3}$/.test(data.code) && typeof data.message === "string" &&
        typeof data.file === "string" && data.severity === "error") return data;
  } catch { /* Application stderr can contain ordinary text or JSON. */ }
  return null;
}

function format(data) {
  const range = data.range;
  const location = [data.file, range?.line, range?.column].filter(Boolean).join(":");
  return [
    `${data.code} - ${data.title || data.message}`,
    `${location} — ${data.message}`,
    data.cause && `Causa: ${data.cause}`,
    data.suggestion && `Sugestão: ${data.suggestion}`,
  ].filter(Boolean).join("\n") + "\n";
}

function publish(vscode, collection, document, values) {
  const normalized = name => process.platform === "win32" ? path.resolve(name).toLowerCase() : path.resolve(name);
  const file = normalized(document.fileName);
  const location = (line, column) => {
    if (!Number.isInteger(line) || line < 1 || line > document.lineCount ||
        !Number.isInteger(column) || column < 1) return null;
    const source = Buffer.from(document.lineAt(line - 1).text, "utf8");
    if (column - 1 > source.length) return null;
    return new vscode.Position(line - 1, source.subarray(0, column - 1).toString("utf8").length);
  };
  const diagnostics = [];
  for (const data of values) {
    if (!data || !/^JL\d{3}$/.test(data.code) || typeof data.message !== "string" ||
        typeof data.file !== "string" || !data.range || normalized(data.file) !== file) continue;
    const { line, column, endLine, endColumn } = data.range;
    const start = location(line, column);
    if (!start) continue;
    const end = location(endLine, endColumn) || start;
    const diagnostic = new vscode.Diagnostic(new vscode.Range(start, end),
      [data.message, data.cause, data.suggestion].filter(Boolean).join("\n"), vscode.DiagnosticSeverity.Error);
    diagnostic.source = "JLScript Runtime";
    diagnostic.code = { value: data.code, target: vscode.Uri.parse(`https://jlscript.dev/errors/${data.code}`) };
    diagnostics.push(diagnostic);
  }
  collection.set(document.uri, diagnostics);
}

function registerCodeActions(vscode) {
  if (!vscode.languages?.registerCodeActionsProvider || !vscode.CodeActionKind) return;
  return vscode.languages.registerCodeActionsProvider({ language: "jls", scheme: "file" }, {
    provideCodeActions(document, range, context) {
      const actions = [];
      for (const diagnostic of context.diagnostics) {
        if (diagnostic.source !== "JLScript Runtime" || diagnostic.code?.value !== "JL802") continue;
        const original = document.getText(diagnostic.range);
        // Only two nonnegative pixel literals: adding whitespace leaves both operands intact.
        const match = /^(["'])calc\((\d{1,6}px)\s*\+\s*(\d{1,6}px)\)\1$/.exec(original);
        if (!match) continue;
        const replacement = match[1] + "calc(" + match[2] + " + " + match[3] + ")" + match[1];
        if (original === replacement) continue;
        const action = new vscode.CodeAction("Adicionar espaços ao operador + em calc()", vscode.CodeActionKind.QuickFix);
        action.diagnostics = [diagnostic];
        action.edit = new vscode.WorkspaceEdit();
        action.edit.replace(document.uri, diagnostic.range, replacement);
        actions.push(action);
      }
      return actions;
    },
  }, { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] });
}

module.exports = { parse, format, publish, registerCodeActions };
