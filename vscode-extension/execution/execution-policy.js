const fs = require("fs");
const path = require("path");
const { analyzeText, lookup, isWebModel } = require("../language/model/parser");
const registry = require("../language/registry/library-registry");

// Presentation policy, not another interpreter. Ordinary libraries (including
// audio, image and database) do not require a terminal just by being imported.
// Native #ui/#style windows must not inherit Output's hidden-process startup.
const terminalModules = new Set(["cli", "process", "ui", "style"]);
const terminalBuiltins = new Set([
  "chat",
  "ler",
  "senha",
  "pausar",
  "confirmar",
  "confirm",
  "limpar",
  "titulo",
  "criarApi",
]);
const serverTypes = new Set(["HttpServer", "TcpServer"]);
const terminal = (reason, file) => ({ mode: "terminal", reason, file });

async function selectExecution(document, options = {}) {
  const maxBytes = options.maxBytes ?? 2 * 1024 * 1024;
  const maxFiles = options.maxFiles ?? 128;
  const visited = new Set();
  const readSource =
    options.readSource ||
    (async (filename) => {
      const stat = await fs.promises.stat(filename);
      if (!stat.isFile() || stat.size > maxBytes)
        throw new Error("fonte indisponível ou muito grande");
      return fs.promises.readFile(filename, "utf8");
    });

  async function inspect(filename, suppliedText) {
    const key = path.resolve(filename);
    if (visited.has(key)) return null;
    if (visited.size >= maxFiles)
      return terminal("muitos imports; terminal por segurança", filename);
    visited.add(key);
    let text;
    try {
      text = suppliedText ?? (await readSource(filename));
      if (Buffer.byteLength(text, "utf8") > maxBytes)
        throw new Error("fonte muito grande");
    } catch (_) {
      // Do not hide the actual import/read diagnostic: the real runtime still
      // executes the original file and reports it. Never execute during analysis.
      return terminal("não foi possível analisar todos os imports", filename);
    }
    const model = analyzeText(text);
    for (const item of model.importItems) {
      // Explicit Output can evaluate styles on ordinary values. UI windows,
      // interactive calls and transitive imports still undergo the same checks.
      if (terminalModules.has(item.module) && !(item.module === "style" && options.explicitOutput))
        return terminal(`biblioteca #${item.module}`, filename);
      if (!item.official && !model.sourceImports.includes(item)) {
        // Installed third-party packages may perform terminal input internally.
        return terminal(`biblioteca externa ${item.path}`, filename);
      }
    }
    const { code } = model;
    for (let i = 0; i < code.length; i++) {
      const token = code[i];
      if (token.kind !== "identifier" || code[i - 1]?.value === ".") continue;
      const binding = lookup(model, token.offset, token.value);
      if (
        code[i + 1]?.value === "(" &&
        terminalBuiltins.has(token.value) &&
        !binding
      )
        return terminal(`entrada/console: ${token.value}()`, filename);
      // Honor module aliases and scope; obj.server() is not necessarily #api.
      const module = binding?.module || (!binding && registry.globals.includes(token.value) ? registry.globalRoots[token.value] || token.value : null);
      if (!module) continue;
      const members = [];
      let cursor = i + 1;
      while (
        code[cursor]?.value === "." &&
        code[cursor + 1]?.kind === "identifier"
      ) {
        members.push(code[cursor + 1].value);
        cursor += 2;
      }
      if (code[cursor]?.value !== "(") continue;
      // The generated runtime catalog also covers new PT/EN method aliases.
      const returnType = registry.resolvePath(module, members)?.returnType;
      if (serverTypes.has(returnType)) return terminal(`servidor #${module}`, filename);
      if (returnType === "WhatsAppLocalClient") return terminal("sessão local #whatsapp", filename);
    }
    for (const item of model.sourceImports) {
      const result = await inspect(
        path.resolve(path.dirname(filename), item.path),
      );
      if (result) return result;
    }
    return null;
  }

  return (
    (await inspect(document.fileName, document.getText?.())) || {
      mode: "output",
      reason: "programa sem recursos de terminal",
      file: document.fileName,
    }
  );
}

function executionDirectory(vscode, document, folder = vscode.workspace?.getWorkspaceFolder?.(document.uri)) {
  return folder?.uri.fsPath || path.dirname(document.fileName);
}
function isWebApplication(document) {
  return isWebModel(analyzeText(document.getText?.() || ""));
}
module.exports = { selectExecution, executionDirectory, isWebApplication };
