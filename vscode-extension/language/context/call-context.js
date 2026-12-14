const parser = require("../model/parser");
const resolution = require("../model/resolution");
const registry = require("../registry/library-registry");
const flow = require("./flow-context");
function callable(document, position) {
  const offset = document.offsetAt(position);
  const tokens = parser
    .analyze(document)
    .tokens.filter((t) => t.offset < offset && t.kind !== "comment");
  const stack = [];
  const matching = { ")": "(", "]": "[", "}": "{" };
  for (const token of tokens) {
    if (["(", "[", "{"].includes(token.value)) stack.push({ token, commas: 0 });
    else if (matching[token.value]) {
      if (stack.at(-1)?.token.value === matching[token.value]) stack.pop();
    } else if (token.value === "," && stack.length) stack.at(-1).commas++;
  }
  const call = [...stack].reverse().find((s) => s.token.value === "(");
  if (!call) return null;
  const before = document.getText().slice(0, call.token.offset);
  const pathMatch = before.match(/([A-Za-z_]\w*(?:\s*\.\s*[A-Za-z_]\w*)*)\s*$/);
  const path = pathMatch?.[1]?.replace(/\s/g, "");
  if (!path) return null;
  let node = path.includes(".")
    ? resolution.member(document, position, path)?.value
    : resolution.symbol(document, position, path) || registry.getRoot(path)?.call || registry.builtins?.[path];
  const stage=flow.targetAt(parser.analyze(document),pathMatch.index,call.token.offset);
  if(stage) node=stage.node;
  if (
    !node ||
    (!node.parameters && !["method", "function"].includes(node.kind))
  )
    return null;
  return {
    name: path,
    node,
    activeParameter: call.commas+(stage && !node.flowAdapter ? 1 : 0),
    argumentsStart: call.token.end,
  };
}
module.exports = { callable };
