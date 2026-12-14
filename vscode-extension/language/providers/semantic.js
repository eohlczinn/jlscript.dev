"use strict";

const parser = require("../model/parser");
const resolution = require("../model/resolution");
const flow = require("../context/flow-context");
const registry = require("../registry/library-registry");
const { memberContext } = require("../context/member-context");
const { uiContextAt } = require("../context/ui-context");
const { styleContextAt, stylePropertyPosition } = require("../context/style-context");

// Standard token types let each theme choose its own colors.
const TOKEN_TYPES = Object.freeze([
  "namespace",
  "variable",
  "parameter",
  "function",
  "method",
  "property",
  "keyword",
  "number",
  "string",
  "comment",
  "operator",
  "type",
]);
const TOKEN_MODIFIERS = Object.freeze([
  "declaration",
  "readonly",
  "defaultLibrary",
]);
const keywordNames = new Set(registry.keywordNames);
const builtinNames = new Set(registry.builtinNames);
const constants = new Set(["true", "false", "null"]);

function createLegend(vscode) {
  return new vscode.SemanticTokensLegend(
    [...TOKEN_TYPES],
    [...TOKEN_MODIFIERS],
  );
}

function symbolKind(symbol) {
  if (symbol.module || symbol.kind === "module") return "namespace";
  if (symbol.parameter) return "parameter";
  if (symbol.parameters || symbol.kind === "function") return "function";
  return "variable";
}

function publicMemberKind(node) {
  if (node?.kind === "module" || node?.kind === "namespace") return "namespace";
  if (node?.kind === "function" || node?.kind === "method" || node?.signature)
    return "method";
  return "property";
}

function classifyTokens(document, cancellation) {
  const model = parser.analyze(document);
  const code = model.tokens.filter(
    (token) => !["comment", "string"].includes(token.kind),
  );
  const codeIndices = new Map(
    code.map((token, index) => [token.offset, index]),
  );
  const symbols = [...model.variables, ...model.functions, ...model.bindings];
  const declarations = new Map(
    symbols
      .filter((symbol) => !symbol.imported)
      .map((symbol) => [symbol.offset, symbol]),
  );
  const result = [];
  // Resolve once for each lexical binding/revision rather than every use.
  const revisions = new Map();
  const resolved = new Map();
  const availability = symbols
    .map((symbol) => ({
      name: symbol.name,
      offset: symbol.availableFrom ?? symbol.offset,
    }))
    .sort((a, b) => a.offset - b.offset);
  let nextAvailable = 0;
  for (let n = 0; n < model.tokens.length; n++) {
    if ((n & 127) === 0 && cancellation?.isCancellationRequested) return null;
    const token = model.tokens[n];
    while (
      nextAvailable < availability.length &&
      availability[nextAvailable].offset <= token.offset
    ) {
      const name = availability[nextAvailable++].name;
      revisions.set(name, (revisions.get(name) || 0) + 1);
    }
    let type,
      modifiers = [];
    if (["comment", "string", "number", "operator"].includes(token.kind))
      type = token.kind;
    else if (token.kind === "identifier") {
      const index = codeIndices.get(token.offset);
      const previous = code[index - 1];
      const next = code[index + 1];
      const position = document.positionAt(token.offset);
      const declaration = declarations.get(token.offset);
      const ui = uiContextAt(model, token.end, token.value);
      if (ui?.kind === "element" && registry.ui.elements[registry.ui.aliases[token.value] || token.value]) {
        type = "type";
        modifiers = ["defaultLibrary"];
      } else if (ui?.kind === "attribute" && registry.ui.attributes[token.value]) type = "property";
      else if (registry.style.properties[token.value] && ["=", ":", "(", "{"].includes(next?.value) && styleContextAt(model, token.offset) && stylePropertyPosition(model, token.offset)) type = "property";
      else if (declaration) {
        type = symbolKind(declaration);
        modifiers = [
          "declaration",
          ...(declaration.constant ? ["readonly"] : []),
        ];
      } else if (previous?.value === ".") {
        const context = memberContext(model, token.end);
        const member = resolution.member(
          document,
          position,
          context && `${context.chain}.${token.value}`,
        );
        if (member?.value) {
          type = publicMemberKind(member.value);
          if (member.module) modifiers.push("defaultLibrary");
        }
      } else if (previous?.value === "#") {
        type = "namespace";
        if (registry.getRoot(token.value)) modifiers.push("defaultLibrary");
      } else if (next?.value === ":") type = "property";
      else {
        const key = `${token.scope ?? ""}:${token.value}:${revisions.get(token.value) || 0}`;
        if (!resolved.has(key))
          resolved.set(key, resolution.symbol(document, position, token.value));
        const symbol = resolved.get(key);
        if (symbol) {
          type = symbolKind(symbol);
          if (symbol.constant) modifiers.push("readonly");
        } else if (previous?.value===">>" && flow.targetAt(model,token.offset,token.end)) {
          type="function";
          modifiers.push("defaultLibrary");
        } else if (registry.nativeConstants?.[token.value]) {
          type="variable";
          modifiers.push("readonly","defaultLibrary");
        } else if (builtinNames.has(token.value) && next?.value === "(") {
          type = "function";
          modifiers.push("defaultLibrary");
        } else if (constants.has(token.value)) {
          type = "keyword";
          modifiers.push("readonly");
        } else if (keywordNames.has(token.value)) type = "keyword";
        else if (parser.resolveBinding(document, position, token.value)) {
          type = "namespace";
          modifiers.push("defaultLibrary");
        }
      }
    }
    if (type)
      result.push({ offset: token.offset, end: token.end, type, modifiers });
  }
  return result;
}

function createSemanticProvider(vscode) {
  const legend = createLegend(vscode);
  return {
    provideDocumentSemanticTokens(document, cancellation) {
      if (cancellation?.isCancellationRequested) return null;
      const tokens = classifyTokens(document, cancellation);
      if (!tokens) return null;
      const builder = new vscode.SemanticTokensBuilder(legend);
      for (const token of tokens) {
        const start = document.positionAt(token.offset),
          end = document.positionAt(token.end);
        const type = TOKEN_TYPES.indexOf(token.type);
        const modifierBits = token.modifiers.reduce(
          (bits, modifier) => bits | (1 << TOKEN_MODIFIERS.indexOf(modifier)),
          0,
        );
        // Semantic tokens cannot span CR/LF; split real multiline literals.
        for (let line = start.line; line <= end.line; line++) {
          const from = line === start.line ? start.character : 0;
          const to =
            line === end.line
              ? end.character
              : document.lineAt(line).text.length;
          if (to > from)
            builder.push(line, from, to - from, type, modifierBits);
        }
      }
      return cancellation?.isCancellationRequested ? null : builder.build();
    },
  };
}

module.exports = {
  TOKEN_TYPES,
  TOKEN_MODIFIERS,
  createLegend,
  createSemanticProvider,
  classifyTokens,
};
