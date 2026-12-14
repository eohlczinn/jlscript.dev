const parser = require("../model/parser");
const resolution = require("../model/resolution");

function register(vscode, selector, add) {
  if (!vscode.languages.registerFoldingRangeProvider || !vscode.languages.registerInlayHintsProvider) return;
  add(vscode.languages.registerFoldingRangeProvider(selector, {
    provideFoldingRanges(document, _, cancellation) {
      const { code, pairs, tokens } = parser.analyze(document);
      const ranges = [];
      for (const [open, close] of pairs) {
        if (cancellation.isCancellationRequested || ranges.length >= 5000) break;
        if (open >= close || !["{", "["].includes(code[open]?.value)) continue;
        const start = code[open].line;
        const end = code[close].line;
        if (end > start) ranges.push(new vscode.FoldingRange(start, end));
      }
      for (const token of tokens) {
        if (cancellation.isCancellationRequested || ranges.length >= 5000) break;
        if (token.kind !== "comment" || !token.value.startsWith("/*")) continue;
        const end = document.positionAt(token.end).line;
        if (end > token.line)
          ranges.push(new vscode.FoldingRange(token.line, end, vscode.FoldingRangeKind.Comment));
      }
      return ranges;
    },
  }));

  add(vscode.languages.registerInlayHintsProvider(selector, {
    provideInlayHints(document, range, cancellation) {
      const config = vscode.workspace.getConfiguration("jls", document.uri);
      if (!config.get("intellisense.inlayHints", false)) return [];
      const start = document.offsetAt(range.start), end = document.offsetAt(range.end);
      const hints = [];
      for (const declaration of parser.analyze(document).variables) {
        if (cancellation.isCancellationRequested || hints.length >= 100) break;
        if (!declaration.initializer || declaration.type || declaration.end < start || declaration.end > end) continue;
        const position = document.positionAt(declaration.end);
        const type = resolution.inferredType(document, position, declaration);
        if (type && type !== "any")
          hints.push(new vscode.InlayHint(position, ": " + type, vscode.InlayHintKind.Type));
      }
      return hints;
    },
  }));
  if (vscode.languages.registerCodeLensProvider) {
    add(vscode.languages.registerCodeLensProvider(selector, {
      provideCodeLenses(document) {
        if (document.uri.scheme !== "file" ||
            !vscode.workspace.getConfiguration("jls", document.uri).get("intellisense.codeLens", false)) return [];
        const first = parser.analyze(document).code[0];
        if (!first) return [];
        const location = new vscode.Range(first.line, 0, first.line, 0);
        return [
          new vscode.CodeLens(location, { title: "Executar JLS", command: "jls.executar" }),
          new vscode.CodeLens(location, { title: "Verificar", command: "jls.check" }),
        ];
      },
    }));
  }
}

module.exports = { register };
