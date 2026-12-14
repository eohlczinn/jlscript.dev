const vscode = require("vscode");
const parser = require("../model/parser");
const resolution = require("../model/resolution");
const registry = require("../registry/library-registry");
const { callable } = require("../context/call-context");
const { memberContext } = require("../context/member-context");
const {
  parameters,
  signatureLabel,
  parameterLabel,
  documentation,
} = require("./presentation");
const word = (doc, pos) => {
  const r = doc.getWordRangeAtPosition(pos);
  return r && doc.getText(r);
};
const symbolRange = (doc, symbol) =>
  new vscode.Range(doc.positionAt(symbol.offset), doc.positionAt(symbol.end));
function publicUri(uri) {
  if (!vscode.Uri) return uri; // Unit fixture; Extension Host always provides Uri.
  if (vscode.Uri.isUri?.(uri)) return uri;
  return uri.fsPath
    ? vscode.Uri.file(uri.fsPath)
    : vscode.Uri.parse(uri.toString());
}
function declaringDocument(doc, symbol) {
  if (!symbol.uri || symbol.uri.toString() === doc.uri.toString()) return doc;
  return parser.getSourceIndex?.()?.getDocument(symbol.uri) || doc;
}
function identity(symbol) {
  return (
    symbol?.id ||
    (symbol && (symbol.uri || "") + ":" + symbol.offset + ":" + symbol.name)
  );
}
function isNamedArgumentLabel(model, index) {
  const code = model.code;
  if (
    code[index + 1]?.value !== "=" ||
    !["(", ","].includes(code[index - 1]?.value)
  )
    return false;
  for (let open = index - 1; open >= 0; open--) {
    if (
      !["(", "[", "{"].includes(code[open].value) ||
      (model.pairs.get(open) ?? code.length) < index
    )
      continue;
    if (code[open].value !== "(") return false;
    if (model.scopes.some((scope) => scope.descriptor?.paren === open))
      return false;
    const callee = code[open - 1];
    return (
      callee?.kind === "identifier" &&
      ![
        "if",
        "se",
        "for",
        "para",
        "while",
        "enquanto",
        "switch",
        "escolha",
        "catch",
        "capture",
        "func",
      ].includes(callee.value)
    );
  }
  return false;
}
const definition = {
  provideDefinition(doc, pos, cancellation) {
    if (cancellation?.isCancellationRequested) return null;
    const model = parser.analyze(doc),
      offset = doc.offsetAt(pos);
    const imported = model.importItems.find(
      (i) => i.target && ((i.targetOffset <= offset && offset <= i.targetEnd) || (i.offset <= offset && offset <= i.end)),
    );
    if (imported?.target)
      return new vscode.Location(
        typeof imported.target === "string"
          ? vscode.Uri.file(imported.target)
          : publicUri(imported.target),
        new vscode.Position(0, 0),
      );
    const target = parser.tokenAt(model, offset, true)?.token;
    const member = target?.kind === "identifier" ? memberContext(model, target.end) : null;
    const exported = member?.chain
      ? resolution.member(doc, pos, member.chain)?.value.children?.[target.value]?.symbol
      : null;
    const symbol = exported || resolution.symbol(doc, pos, word(doc, pos));
    if (!symbol) return null;
    const source = declaringDocument(doc, symbol);
    return new vscode.Location(
      publicUri(source.uri),
      symbolRange(source, symbol),
    );
  },
};
const signature = {
  provideSignatureHelp(doc, pos, cancellation) {
    if (cancellation?.isCancellationRequested) return null;
    const call = callable(doc, pos);
    if (!call) return null;
    const params = parameters(call.node);
    const info = new vscode.SignatureInformation(
      signatureLabel(call.name, call.node),
      new vscode.MarkdownString(documentation(call.name, call.node)),
    );
    info.parameters = (params || []).map(
      (p) =>
        new vscode.ParameterInformation(
          parameterLabel(p),
          p.documentation || "",
        ),
    );
    const help = new vscode.SignatureHelp();
    help.signatures = [info];
    help.activeSignature = 0;
    const named = doc
      .getText()
      .slice(call.argumentsStart, doc.offsetAt(pos))
      .match(/\b([A-Za-z_]\w*)\s*[:=]\s*[^,]*$/)?.[1];
    const namedIndex =
      named &&
      params?.findIndex((p) => p.name === named || p.aliases?.includes(named));
    help.activeParameter =
      namedIndex >= 0
        ? namedIndex
        : Math.min(
            call.activeParameter,
            Math.max(0, (params?.length || 1) - 1),
          );
    return help;
  },
};
const documentSymbols = {
  provideDocumentSymbols(doc, cancellation) {
    if (cancellation?.isCancellationRequested) return [];
    const model = parser.analyze(doc);
    const values = [
      ...model.variables.filter((s) => !s.parameter),
      ...model.functions,
    ].filter((s) => !s.uri || s.uri.toString() === doc.uri.toString());
    const children = new Map();
    const results = [];
    for (const s of values.sort((a, b) => a.offset - b.offset)) {
      const selection = symbolRange(doc, s);
      const bodyEnd =
        s.bodyScope !== undefined ? model.scopes[s.bodyScope]?.end : undefined;
      const full = new vscode.Range(
        selection.start,
        doc.positionAt(Math.max(s.end, bodyEnd ?? s.end)),
      );
      const node = new vscode.DocumentSymbol(
        s.name,
        s.parameters ? signatureLabel(s.name, s) : s.type || "",
        s.parameters
          ? vscode.SymbolKind.Function
          : s.constant
            ? vscode.SymbolKind.Constant
            : vscode.SymbolKind.Variable,
        full,
        selection,
      );
      const parent = children.get(s.scope);
      if (parent) parent.children.push(node);
      else results.push(node);
      if (s.bodyScope !== undefined) children.set(s.bodyScope, node);
    }
    return results;
  },
};
function referenceLocations(doc, pos, includeDeclaration = true, cancellation) {
  const target = resolution.symbol(doc, pos, word(doc, pos));
  if (!target) return [];
  const documents = [
    doc,
    ...(parser.getSourceIndex?.()?.documents() || []).filter(
      (d) => d.uri.toString() !== doc.uri.toString(),
    ),
  ];
  const locations = [];
  for (const current of documents) {
    if (cancellation?.isCancellationRequested) return [];
    const model = parser.analyze(current),
      tokens = model.code;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (
        t.kind !== "identifier" ||
        t.value !== target.name ||
        tokens[i - 1]?.value === "." ||
        tokens[i + 1]?.value === ":" ||
        isNamedArgumentLabel(model, i)
      )
        continue;
      const resolved = resolution.symbol(
        current,
        current.positionAt(t.end),
        t.value,
      );
      if (identity(resolved) !== identity(target)) continue;
      if (
        !includeDeclaration &&
        resolved.offset === t.offset &&
        (!resolved.uri || resolved.uri.toString() === current.uri.toString())
      )
        continue;
      locations.push(
        new vscode.Location(publicUri(current.uri), symbolRange(current, t)),
      );
    }
  }
  return locations;
}
const references = {
  provideReferences(doc, pos, context, cancellation) {
    return referenceLocations(
      doc,
      pos,
      context.includeDeclaration,
      cancellation,
    );
  },
};
const rename = {
  prepareRename(doc, pos) {
    const target = resolution.symbol(doc, pos, word(doc, pos));
    if (
      !target ||
      target.module ||
      (target.uri && target.uri.toString() !== doc.uri.toString())
    )
      throw new Error(
        "Renomeie declarações locais; não APIs nem símbolos importados.",
      );
    return doc.getWordRangeAtPosition(pos);
  },
  provideRenameEdits(doc, pos, newName, cancellation) {
    rename.prepareRename(doc, pos);
    const keywords = Array.isArray(registry.keywords)
      ? registry.keywords
      : Object.keys(registry.keywords || {});
    if (!/^[A-Za-z_]\w*$/.test(newName) || keywords.includes(newName))
      throw new Error("Identificador JLScript inválido ou reservado.");
    const target = resolution.symbol(doc, pos, word(doc, pos)),
      model = parser.analyze(doc);
    if (
      [...model.variables, ...model.functions, ...model.bindings].some(
        (s) => s.name === newName && identity(s) !== identity(target),
      )
    )
      throw new Error(
        "Nome já utilizado; rename conservador recusado para evitar captura.",
      );
    const edit = new vscode.WorkspaceEdit();
    for (const location of referenceLocations(doc, pos, true, cancellation))
      edit.replace(location.uri, location.range, newName);
    return edit;
  },
};
module.exports = { definition, signature, documentSymbols, references, rename };
