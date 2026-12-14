"use strict";

const registry = require("../registry/library-registry");
const delimiters = new WeakMap();

function enclosing(model, offset) {
  let events = delimiters.get(model);
  if (!events) {
    events = [];
    const stack = [];
    model.code.forEach((token, index) => {
      if (["{", "(", "["].includes(token.value)) stack.push(index);
      else if (["}", ")", "]"].includes(token.value)) {
        const match = model.pairs.get(index), at = stack.lastIndexOf(match);
        if (at >= 0) stack.splice(at);
      } else return;
      events.push({ offset: token.end, stack: stack.slice() });
    });
    delimiters.set(model, events);
  }
  let low = 0, high = events.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (events[middle].offset <= offset) low = middle + 1;
    else high = middle;
  }
  return events[low - 1]?.stack || [];
}
function owner(model, open) {
  let index = open - 1;
  if (model.code[index]?.value === "(") index--;
  if (model.code[index]?.value === ")") index = (model.pairs.get(index) ?? index) - 1;
  return model.code[index]?.value;
}
function lastCodeIndex(model, offset) {
  let low = 0, high = model.code.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (model.code[middle].end <= offset) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}
function canRenderChildren(node) {
  if (!node?.acceptsChildren) return false;
  if (node.webSupported) return true;
  if (!node.nativeSupported) return false;
  if (["Container", "Select"].includes(node.renderer)) return true;
  // The select renderer consumes optgroup metadata and renders its options.
  return node.renderer === "Metadata" && node.allowedChildren?.includes("option") === true;
}
// A UI block is a parser context, not an ordinary object or function body.
// Keep incomplete delimiters usable while the user is still typing.
function uiContextAt(model, offset, prefix = "") {
  const code = model.code, stack = enclosing(model, offset);
  const root = stack.findIndex(index => code[index].value === "{" &&
    code[index - 1]?.value === "(" && code[index - 3]?.value === "." &&
    (code[index - 2]?.value === "ui" || (model.backend === "wasm" && code[index - 2]?.value === "uiAppend")));
  if (root < 0) return null;
  const scopes = stack.slice(root), open = scopes.at(-1);
  const last = code[lastCodeIndex(model, offset - prefix.length)];
  if (code[open].value === "(") {
    const name = owner(model, open), element = registry.ui.aliases[name] || name;
    if (!registry.ui.elements[element] || !["(", ","].includes(last?.value)) return null;
    const used = new Set();
    for (let i = open + 1; i < code.length && code[i].offset < offset - prefix.length; i++) {
      const attribute = registry.ui.attributes[code[i].value];
      if (attribute && ["(", ","].includes(code[i - 1]?.value) && ["=", ",", ")"].includes(code[i + 1]?.value))
        used.add(attribute.aliasOf || code[i].value);
    }
    return { kind: "attribute", element, used };
  }
  if (code[open].value !== "{") return null;
  const lineStart = model.text.lastIndexOf("\n", offset - prefix.length - 1) + 1;
  // Values/content expressions use normal variable and function completion.
  const boundary = Math.max(lineStart, code[open].end);
  for (let index = lastCodeIndex(model, offset - prefix.length); index > open && code[index].offset >= boundary; index--) {
    const token = code[index];
    if ([";", "}"].includes(token.value)) break;
    if ([")", "]"].includes(token.value) && model.pairs.has(index)) {
      index = model.pairs.get(index);
      continue;
    }
    if (["=", ":"].includes(token.value)) return null;
  }
  const parentName = open === scopes[0] ? null : owner(model, open);
  const parent = registry.ui.elements[registry.ui.aliases[parentName] || parentName];
  if (open !== scopes[0] && !parent?.nativeSupported) return null;
  return { kind: "element", parent };
}
function elementDocumentation(name, node) {
  const children = canRenderChildren(node);
  return `Elemento de interface \`${name}\` (${node.category}). ` +
    (node.acceptsText ? "Aceita texto. " : "") + (children ? "Aceita elementos filhos. " : "") +
    (children && node.allowedChildren ? `Filhos permitidos: ${node.allowedChildren.join(", ")}. ` : "") +
    (node.webSupported ? "Renderização WebView2. O suporte Win32 pode ser limitado." : node.nativeSupported ? "Renderização Win32." : "Sem renderização disponível.");
}
function attributeDocumentation(name, node) {
  return `Atributo \`${name}\` de interface. ` + (node.kind === "Event" ? "Recebe uma função chamada pelo evento da interface." : `Valor: ${node.kind}.`) +
    (node.aliasOf ? ` Alias de \`${node.aliasOf}\`.` : "");
}
module.exports = { uiContextAt, elementDocumentation, attributeDocumentation, enclosing, owner, lastCodeIndex, canRenderChildren };
