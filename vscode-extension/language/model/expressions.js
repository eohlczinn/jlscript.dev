// Small tolerant expression model, not a second compiler. Unknown expressions
// intentionally stay unknown rather than inventing a native-object type.
const continuing = new Set([
  "=",
  "+",
  "-",
  "*",
  "/",
  "%",
  "==",
  "!=",
  "<",
  ">",
  "<=",
  ">=",
  "&&",
  "||",
  ".",
  ",",
  ":",
  ">>",
  "<<",
  "<<<",
  ">>>",
  "->",
]);
function expressionEnd(
  model,
  start,
  limit = model.code.length,
  commaTerminates = false,
) {
  const { code, pairs } = model;
  let i = start;
  while (i < limit) {
    const token = code[i];
    if (
      [";", ")", "]", "}"].includes(token.value) ||
      (commaTerminates && token.value === ",")
    )
      break;
    if (
      i > start &&
      token.line > code[i - 1].line &&
      !continuing.has(code[i - 1].value) &&
      !continuing.has(token.value)
    )
      break;
    if (["(", "[", "{"].includes(token.value)) {
      const end = pairs.get(i);
      if (end === undefined) return limit;
      i = end + 1;
    } else i++;
  }
  return i;
}
function parseExpression(model, start, end, depth = 0) {
  if (start < 0 || start >= end || depth > 32) return null;
  const { code, pairs } = model,
    first = code[start];
  if (!first) return null;
  const pipes = [];
  for (let i = start; i < end; i++) {
    if (["(", "[", "{"].includes(code[i].value) && pairs.has(i)) i = pairs.get(i);
    else if (code[i].value === ">>") pipes.push(i);
  }
  if (pipes.length) {
    const boundaries = [...pipes, end];
    return {kind:"pipeline", input:parseExpression(model,start,pipes[0],depth+1),
      stages:pipes.map((at,index)=>parseExpression(model,at+1,boundaries[index+1],depth+1)),
      start:first.offset,end:code[end-1]?.end};
  }
  let node,
    cursor = start + 1;
  if (["aguarda","await"].includes(first.value))
    return {kind:"await",operand:parseExpression(model,start+1,end,depth+1)};
  if (["fluxo","async"].includes(first.value) && code[start+1]?.value === "func")
    return parseExpression(model,start+1,end,depth+1);
  if (first.kind === "string")
    node = { kind: "literal", type: "string", value: first.literal };
  else if (first.kind === "number")
    node = { kind: "literal", type: "number", value: Number(first.value) };
  else if (["true", "false", "null"].includes(first.value))
    node = {
      kind: "literal",
      type: first.value === "null" ? "null" : "boolean",
      value: first.value,
    };
  else if (first.value === "func" && code[start + 1]?.value === "(") {
    const close = pairs.get(start + 1),
      body = close !== undefined ? close + 1 : -1;
    if (body >= 0 && code[body]?.value === "{") {
      node = { kind: "function", paren: start + 1 };
      cursor = (pairs.get(body) ?? end - 1) + 1;
    }
  } else if (first.value === "(") {
    const close = pairs.get(start);
    if (close !== undefined) {
      if (code[close + 1]?.value === "->")
        return { kind: "function", paren: start };
      node = parseExpression(model, start + 1, close, depth + 1);
      cursor = close + 1;
    }
  } else if (first.value === "{") {
    const close = pairs.get(start) ?? end,
      properties = {};
    cursor = start + 1;
    while (cursor < close && code[cursor]) {
      const key = code[cursor];
      if (
        !["identifier", "string"].includes(key.kind) ||
        code[cursor + 1]?.value !== ":"
      )
        break;
      const finish = expressionEnd(model, cursor + 2, close, true);
      properties[key.literal ?? key.value] = {
        expression: parseExpression(model, cursor + 2, finish, depth + 1),
        offset: key.offset,
        end: key.end,
      };
      cursor = code[finish]?.value === "," ? finish + 1 : finish;
      if (cursor === finish) break;
    }
    node = { kind: "object", properties };
    cursor = close + 1;
  } else if (first.value === "[") {
    const close = pairs.get(start) ?? end;
    const elements=[];
    for (let i=start+1;i<close;) {
      const finish=expressionEnd(model,i,close,true);
      elements.push(parseExpression(model,i,finish,depth+1));
      if (finish<=i || code[finish]?.value!==",") break;
      i=finish+1;
    }
    node = {
      kind: "list",
      elements,
      element: parseExpression(
        model,
        start + 1,
        expressionEnd(model, start + 1, close, true),
        depth + 1,
      ),
    };
    cursor = close + 1;
  } else if (first.kind === "identifier")
    node = { kind: "reference", name: first.value, offset: first.offset };
  else if (["-", "+", "!"].includes(first.value)) {
    node = {
      kind: "unary",
      operator: first.value,
      operand: parseExpression(model, start + 1, end, depth + 1),
    };
    cursor = end;
  }
  if (!node) return null;
  while (cursor < end) {
    const token = code[cursor];
    if (token.value === "." && code[cursor + 1]?.kind === "identifier") {
      node = { kind: "member", receiver: node, name: code[cursor + 1].value };
      cursor += 2;
    } else if (token.value === "(") {
      const close = pairs.get(cursor);
      if (close === undefined) break;
      let argumentCount = 0;
      for (let argument = cursor + 1; argument < close;) {
        argumentCount++;
        const finish = expressionEnd(model, argument, close, true);
        if (finish <= argument || code[finish]?.value !== ",") break;
        argument = finish + 1;
      }
      node = { kind: "call", callee: node, argumentCount };
      cursor = close + 1;
    } else if (token.value === "[") {
      const close = pairs.get(cursor);
      if (close === undefined) break;
      node = { kind: "index", receiver: node };
      cursor = close + 1;
    } else if (
      continuing.has(token.value) &&
      !["=", ".", ",", ":"].includes(token.value)
    ) {
      node = {
        kind: "binary",
        operator: token.value,
        left: node,
        right: parseExpression(model, cursor + 1, end, depth + 1),
      };
      cursor = end;
    } else break;
  }
  return {
    ...node,
    start: first.offset,
    end: code[Math.max(start, Math.min(cursor, end) - 1)]?.end ?? first.end,
  };
}
module.exports = { parseExpression, expressionEnd };
