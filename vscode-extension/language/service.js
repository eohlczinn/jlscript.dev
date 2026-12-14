const vscode = require("vscode");
const parser = require("./model/parser");
const completion = require("./providers/completion");
const hover = require("./providers/hover");
const diagnosticsFor = require("./providers/diagnostics");
const locals = require("./providers/local-providers");
function isJLScript(doc) {
  return ["jls", "jlscript"].includes(doc.languageId);
}
function register(context, copilotEnabled = () => false, executable) {
  parser.setBackendResolver(doc => vscode.workspace.getConfiguration("jls", doc.uri).get("intellisense.backend", "auto"));
  const selector = [{ language: "jls" }, { language: "jlscript" }]; // Legacy associations keep working.
  const add = (value) => context.subscriptions.push(value);
  const config = () => vscode.workspace.getConfiguration("jls");
  require("./providers/editor-structure").register(vscode, selector, add);
  const enabled = (key) => config().get(key, true) !== false;
  if (vscode.languages.registerInlineCompletionItemProvider) {
    const inline = require("./providers/inline-completion");
    context.subscriptions.push(
      vscode.languages.registerInlineCompletionItemProvider(
        selector,
        inline.create(
          vscode,
          () =>
            !copilotEnabled() &&
            enabled("intellisense.enabled") &&
            config().get("intellisense.inline.enabled", true) === true,
        ),
      ),
    );
  }
  const output = vscode.window.createOutputChannel("JLScript Language Server");
  add(output);
  const trace = (message) => {
    if (config().get("trace.server", "off") === "verbose")
      output.appendLine(message);
  };
  let disposed = false;
  const wrap = (provider, method, setting) => ({
    [method](...args) {
      if (!enabled(setting) || args.some((a) => a?.isCancellationRequested))
        return method.includes("Completion") ? [] : null;
      try {
        const result = provider[method](...args);
        trace(method + " " + (args[0]?.uri || ""));
        return result;
      } catch (error) {
        output.appendLine(method + ": " + error.message);
        return method.includes("Completion") ? [] : null;
      }
    },
  });
  add(
    vscode.languages.registerCompletionItemProvider(
      selector,
      wrap(completion, "provideCompletionItems", "intellisense.enabled"),
      ".",
      "#",
      ">",
    ),
  );
  add(
    vscode.languages.registerHoverProvider(
      selector,
      wrap(hover, "provideHover", "intellisense.enabled"),
    ),
  );
  if(vscode.languages.registerCodeActionsProvider)
    add(vscode.languages.registerCodeActionsProvider(selector,require("./providers/flow-actions"),
      {providedCodeActionKinds:[vscode.CodeActionKind.QuickFix]}));
  if (vscode.languages.registerDefinitionProvider)
    add(
      vscode.languages.registerDefinitionProvider(
        selector,
        wrap(locals.definition, "provideDefinition", "intellisense.enabled"),
      ),
    );
  if (vscode.languages.registerSignatureHelpProvider)
    add(
      vscode.languages.registerSignatureHelpProvider(
        selector,
        wrap(locals.signature, "provideSignatureHelp", "intellisense.enabled"),
        "(",
        ",",
      ),
    );
  if (vscode.languages.registerDocumentSymbolProvider)
    add(
      vscode.languages.registerDocumentSymbolProvider(
        selector,
        locals.documentSymbols,
      ),
    );
  if (vscode.languages.registerReferenceProvider)
    add(
      vscode.languages.registerReferenceProvider(selector, locals.references),
    );
  if (vscode.languages.registerRenameProvider)
    add(vscode.languages.registerRenameProvider(selector, locals.rename));
  if (vscode.languages.registerDocumentSemanticTokensProvider) {
    const semantic = require("./providers/semantic");
    add(
      vscode.languages.registerDocumentSemanticTokensProvider(
        selector,
        wrap(
          semantic.createSemanticProvider(vscode),
          "provideDocumentSemanticTokens",
          "semanticHighlighting.enabled",
        ),
        semantic.createLegend(vscode),
      ),
    );
  }
  let index;
  if (vscode.workspace.workspaceFolders) {
    const { SourceIndex } = require("./model/source-index");
    index = new SourceIndex({
      roots: vscode.workspace.workspaceFolders.map(
        (folder) => folder.uri.fsPath,
      ),
      uriFactory: (path) => vscode.Uri.file(path),
    });
    parser.setSourceIndex(index);
    add(index);
    const indexWorkspace = () =>
      vscode.workspace
        .findFiles?.(
          "**/*.jls",
          "**/{build,dist,node_modules,.git,.jls-cache,generated,archive,artifacts}/**",
        )
        .then((uris) => {
          if (!disposed) index.indexPaths(uris.map((uri) => uri.fsPath));
        })
        .catch((error) => trace("workspace index: " + error.message));
    indexWorkspace();
    if (vscode.workspace.onDidChangeWorkspaceFolders)
      add(
        vscode.workspace.onDidChangeWorkspaceFolders(() => {
          index.setRoots(
            (vscode.workspace.workspaceFolders || []).map(
              (folder) => folder.uri.fsPath,
            ),
          );
          parser.clearAll?.();
          indexWorkspace();
        }),
      );
    if (vscode.workspace.createFileSystemWatcher) {
      const watcher = vscode.workspace.createFileSystemWatcher("**/*.{jls,jlb,lock}");
      add(watcher);
      for (const event of [
        watcher.onDidCreate,
        watcher.onDidChange,
        watcher.onDidDelete,
      ])
        add(
          event.call(watcher, (uri) => {
            index.invalidate(uri.fsPath);
            parser.clearAll?.();
            for (const doc of vscode.workspace.textDocuments || [])
              if (isJLScript(doc)) schedule(doc);
          }),
        );
    }
    if (vscode.languages.registerWorkspaceSymbolProvider)
      add(
        vscode.languages.registerWorkspaceSymbolProvider({
          provideWorkspaceSymbols(query, cancellation) {
            if (cancellation?.isCancellationRequested) return [];
            return index
              .workspaceSymbols(query)
              .map(
                (s) =>
                  new vscode.SymbolInformation(
                    s.name,
                    s.parameters
                      ? vscode.SymbolKind.Function
                      : vscode.SymbolKind.Variable,
                    "",
                    new vscode.Location(
                      s.uri.fsPath
                        ? vscode.Uri.file(s.uri.fsPath)
                        : vscode.Uri.parse(s.uri.toString()),
                      new vscode.Range(
                        index.getDocument(s.uri).positionAt(s.offset),
                        index.getDocument(s.uri).positionAt(s.end),
                      ),
                    ),
                  ),
              );
          },
        }),
      );
  }
  const diagnostics = vscode.languages.createDiagnosticCollection("jls");
  add(diagnostics);
  const timers = new Map();
  const runtimeCatalog = executable && require("./registry/runtime-catalog").createRuntimeCatalog({
    executable, trusted: () => vscode.workspace.isTrusted === true, trace,
    onChange() {
      if (disposed) return;
      parser.clearAll?.();
      for (const doc of vscode.workspace.textDocuments || []) schedule(doc);
    },
  });
  if (runtimeCatalog) add(runtimeCatalog);
  if (vscode.workspace.onDidGrantWorkspaceTrust)
    add(vscode.workspace.onDidGrantWorkspaceTrust(() => runtimeCatalog?.refresh(true)));
  function update(doc) {
    if (disposed || !isJLScript(doc)) return;
    if (!enabled("diagnostics.enabled")) {
      diagnostics.delete?.(doc.uri);
      return;
    }
    try {
      const errors = diagnosticsFor(doc);
      diagnostics.set(doc.uri, errors);
      trace(
        "document parsed " +
          doc.uri +
          " imports=" +
          parser.analyze(doc).bindings.length +
          " diagnostics=" +
          errors.length,
      );
    } catch (error) {
      trace("diagnostics failed: " + error.message);
    }
  }
  function schedule(doc) {
    if (!isJLScript(doc)) return;
    const key = doc.uri.toString();
    clearTimeout(timers.get(key));
    timers.set(
      key,
      setTimeout(() => {
        timers.delete(key);
        update(doc);
      }, 120),
    );
  }
  add({
    dispose() {
      disposed = true;
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
      parser.setSourceIndex?.(null);
      parser.clearAll?.();
    },
  });
  add(
    vscode.workspace.onDidOpenTextDocument((doc) => {
      if (isJLScript(doc)) runtimeCatalog?.refresh();
      index?.open(doc);
      update(doc);
    }),
  );
  add(
    vscode.workspace.onDidChangeTextDocument((event) => {
      if (!isJLScript(event.document)) return;
      parser.clear(event.document);
      index?.update(event.document);
      trace("cache invalidated " + event.document.uri);
      schedule(event.document);
    }),
  );
  add(
    vscode.workspace.onDidCloseTextDocument((doc) => {
      clearTimeout(timers.get(doc.uri.toString()));
      timers.delete(doc.uri.toString());
      parser.clear(doc);
      index?.close(doc);
      diagnostics.delete?.(doc.uri);
    }),
  );
  if (vscode.workspace.onDidSaveTextDocument)
    add(
      vscode.workspace.onDidSaveTextDocument((doc) => {
        if (isJLScript(doc)) runtimeCatalog?.refresh();
        index?.update(doc);
        update(doc);
      }),
    );
  if (vscode.workspace.onDidChangeConfiguration)
    add(
      vscode.workspace.onDidChangeConfiguration((event) => {
        if (event.affectsConfiguration("jlscript.compilerPath")) runtimeCatalog?.refresh(true);
        if (event.affectsConfiguration("jls"))
          for (const doc of vscode.workspace.textDocuments || []) update(doc);
      }),
    );
  for (const doc of vscode.workspace.textDocuments || []) {
    index?.open(doc);
    update(doc);
  }
  if ((vscode.workspace.textDocuments || []).some(isJLScript)) runtimeCatalog?.refresh();
  trace("JLScript Language Service ready");
}
module.exports = { register };
