const vscode = require("vscode");
const commands = require("./execution/commands");
const { resolveInterpreter } = require("./execution/runtime-path");
const { processResult } = require("./execution/process-result");

function activate(context) {
  const executable = () => resolveInterpreter(vscode);
  const assistants = new Set();
  const publishRuntimeDiagnostics = commands.register(vscode, context, executable);
  require("./execution/format-document").register(vscode, ["jls", "jlscript"], context, executable);
  require("./language/service").register(context, () => [...assistants].some(active => active()), executable);
  context.subscriptions.push({ dispose: () => assistants.clear() });
  return Object.freeze({
    version: 1,
    resolveInterpreter: executable,
    runtimeCatalogSource: require("./language/registry/library-registry").runtimeCatalogSource,
    publishRuntimeDiagnostics,
    prepareDocument: () => commands.prepareDocument(vscode, executable),
    trustedWorkspace: () => commands.trustedWorkspace(vscode),
    runManifest: document => commands.projectTerminal(vscode, document, "runManifest"),
    processResult,
    localInline(document, position, context, token) {
      const config = vscode.workspace.getConfiguration("jls", document.uri);
      if (!config.get("intellisense.enabled", true) || !config.get("intellisense.inline.enabled", true)) return [];
      return require("./language/providers/inline-completion").create(vscode, () => true).provideInlineCompletionItems(document, position, context, token);
    },
    isCodeAt(document, position) { return require("./language/model/parser").isCodeAt(document, position); },
    manifest: Object.freeze({
      ...require("./language/model/jlb-index"),
      listModules: require("./language/registry/library-registry").listModules,
      getModule: require("./language/registry/library-registry").getRoot,
      tokenize: require("./language/model/tokenizer").tokenize,
    }),
    copilotContext(source, document, offset) {
      const registry = require("./language/registry/library-registry");
      const parser = require("./language/model/parser");
      const model = document ? parser.analyze(document) : parser.analyzeText(source);
      const bindings = parser.visible(model, offset ?? model.text.length, "bindings");
      const modules = Object.create(null);
      for (const binding of bindings.filter(entry => entry.module).slice(0, 12)) {
        const root = registry.getRoot(binding.module);
        if (!root?.children) continue;
        modules[binding.name] = {
          module: binding.module,
          methods: Object.entries(root.children).slice(0, 30).map(([name, value]) => ({
            name, kind: value.kind, parameters: value.parameters, returns: value.returnType,
          })),
        };
      }
      return JSON.stringify({ language: "JLScript", modules,
        rules: "Use apenas APIs existentes. Em pipelines com múltiplas etapas use um >> por linha. parar e pular controlam loops; infinito é verdadeiro." });
    },
    registerInlineAssistant(active) {
      if (typeof active !== "function") throw new TypeError("O assistente deve fornecer uma consulta de estado.");
      assistants.add(active);
      return { dispose: () => assistants.delete(active) };
    },
  });
}

function deactivate() {}
module.exports = { activate, deactivate };
