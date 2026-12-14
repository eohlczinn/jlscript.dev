const STYLE_CONTEXTS = new Set([
  "terminal", "jlshell", "ui", "hover", "focus", "foco", "active", "ativo", "disabled", "desabilitado",
]);

const registry = require("../registry/library-registry");
const parser = require("../model/parser");
const contexts = ["terminal", "ui", "hover", "focus", "active", "disabled"];
const { enclosing, owner: blockOwner, lastCodeIndex } = require("./ui-context");

function styleContextAt(model, offset) {
  const code = model.code || [];
  const braces = enclosing(model, offset).filter(index => code[index].value === "{");

  let insideStyle = false;
  let context = "base";
  const styleBinding = (name, at) => parser.lookup(model, at, name)?.module === "style";
  for (const open of braces) {
    const owner = code[open - 1]?.value === ":" ? code[open - 2]?.value : blockOwner(model, open);
    const call = enclosing(model, code[open].offset).slice().reverse().find(index => code[index].value === "(");
    const isStyleCall = call !== undefined && !braces.some(parent => parent < open && parent > call) &&
      (styleBinding(code[call - 1]?.value, code[call].offset) || code[call - 2]?.value === "." &&
        (code[call - 1]?.value === "style" || styleBinding(code[call - 3]?.value, code[call].offset) &&
          ["class", "classe", "id", "type", "tipo", "create", "criar", "theme", "tema", "merge", "juntar"].includes(code[call - 1]?.value)));
    const postfixStyle = owner === "style" && code[open - 2]?.value === ".";
    if (postfixStyle || styleBinding(owner, code[open].offset) || isStyleCall) {
      insideStyle = true;
      context = "base";
    } else if (insideStyle && STYLE_CONTEXTS.has(owner)) {
      context = owner === "jlshell" ? "terminal" :
        owner === "foco" ? "focus" : owner === "ativo" ? "active" : owner === "desabilitado" ? "disabled" : owner;
    }
  }
  return insideStyle ? context : null;
}

function styleProperties(context, prefix = "") {
  const normalized = ["hover", "focus", "active", "disabled"].includes(context) ? "ui" : context;
  const result = Object.entries(registry.style.properties)
    .filter(([name, property]) => name.startsWith(prefix) && property.contexts.includes(normalized))
    .map(([name, property]) => ({ name, type: property.type, description: property.description, kind: property.kind }));
  if (context === "base")
    for (const name of contexts.filter(name => name.startsWith(prefix)))
      if (!result.some(item => item.name === name)) result.push({name, type:"StyleContext", description:`Propriedades do contexto ${name}.`, kind:"State"});
  return result;
}

function stylePropertyPosition(model, offset) {
  const previous = model.code[lastCodeIndex(model, offset)];
  if (!previous || ["{", "}", ",", ";"].includes(previous.value)) return true;
  const line = model.text.slice(0, offset).split("\n").length - 1;
  return previous.line < line && !["=", ":", "(", "[", "+", "-", "*", "/", "&&", "||"].includes(previous.value);
}

function pseudoStateContextAt(model, offset, prefix = "") {
  if (!styleContextAt(model, offset)) return null;
  const index = lastCodeIndex(model, offset - prefix.length);
  if (model.code[index]?.value !== ":") return null;
  const target = model.code[index - 1]?.value, marker = model.code[index - 2]?.value;
  if (![".", "#"].includes(marker) && !registry.ui.elements[target] && !registry.ui.aliases[target]) return null;
  return [...registry.ui.pseudoStates, ...Object.keys(registry.ui.pseudoAliases)]
    .filter(name => name.startsWith(prefix));
}
module.exports = { styleContextAt, styleProperties, stylePropertyPosition, pseudoStateContextAt };
