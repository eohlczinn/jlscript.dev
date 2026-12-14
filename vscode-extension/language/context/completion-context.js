const parser = require("../model/parser");
const expressionTokens = new Set([
  "TRUE",
  "FALSE",
  "NULL_VALUE",
  "INT",
  "FLOAT",
  "STR",
  "BOOL",
  "FUNC",
  "CHAT",
]);
const expressionTemplates = new Set(["func-anonima", "lista", "objeto"]);
function completionContext(model, offset, prefix) {
  const beforeWord = offset - prefix.length;
  const tokens = model.code.filter((t) => t.end <= beforeWord);
  const last = tokens.at(-1);
  const currentLine = model.text.slice(0, beforeWord).split("\n").length - 1;
  const lineTokens = tokens.filter((t) => t.line === currentLine);
  const expression =
    [
      "=",
      ":",
      ",",
      "(",
      "[",
      "+",
      "-",
      "*",
      "/",
      "%",
      "!",
      "&&",
      "||",
      "retorne",
      "return",
    ].includes(last?.value) ||
    lineTokens.some((t) => ["=", "retorne", "return"].includes(t.value));
  const scope = model.scopes[parser.scopeAt(model, offset)];
  let inFunction = false;
  for (let s = scope; s; s = s.parent === null ? null : model.scopes[s.parent])
    if (s.kind === "function") inFunction = true;
  const enclosing = [];
  function blockOwner(open) {
    let previous = open - 1;
    if (model.code[previous]?.value === ")")
      previous = (model.pairs.get(previous) ?? previous) - 1;
    return model.code[previous]?.value;
  }
  for (let i = 0; i < model.code.length; i++) {
    const token = model.code[i];
    if (
      token.value === "{" &&
      token.offset < offset &&
      (model.code[model.pairs.get(i)]?.offset ?? Infinity) >= offset
    )
      enclosing.push(blockOwner(i));
  }
  const priorBlock =
    last?.value === "}" ? blockOwner(model.pairs.get(tokens.length - 1)) : null;
  return {
    expression,
    allowsKeyword(node) {
      const token = node?.token;
      if (expression) return expressionTokens.has(token);
      if (token === "AS") return false; // handled only by the import context
      if (token === "RETORNE") return inFunction;
      if (token === "BREAK")
        return enclosing.some((v) =>
          ["while", "enquanto", "for", "para", "switch", "escolha"].includes(v),
        );
      if (token === "CONTINUE")
        return enclosing.some((v) =>
          ["while", "enquanto", "for", "para"].includes(v),
        );
      if (token === "CASE" || token === "DEFAULT")
        return enclosing.some((v) => ["switch", "escolha"].includes(v));
      if (token === "ELSE")
        return ["if", "se", "else", "senao"].includes(priorBlock);
      if (token === "CATCH") return ["try", "tente"].includes(priorBlock);
      if (token === "FINALLY")
        return ["try", "tente", "catch", "capture"].includes(priorBlock);
      return true;
    },
    allowsTemplate(name) {
      if (expression) return expressionTemplates.has(name);
      return !expressionTemplates.has(name) || name !== "func-anonima";
    },
  };
}
module.exports = { completionContext };
