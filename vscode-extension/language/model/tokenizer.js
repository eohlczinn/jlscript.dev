// Tolerant editor lexer. It deliberately retains malformed/unfinished tokens,
// but never treats strings or comments as source code. UTF-16 offsets match VS Code.
const identifierStart = (c) => !!c && /[A-Za-z_]/.test(c);
const identifierPart = (c) => !!c && /[A-Za-z0-9_]/.test(c);
const doubleOperators = new Set([
  "->",
  "++",
  "--",
  "+=",
  "-=",
  "*=",
  "/=",
  "%=",
  "==",
  "!=",
  "<=",
  ">=",
  "<<",
  ">>",
  "&&",
  "||",
]);
function stringValue(raw) {
  const width = raw.startsWith('"""') || raw.startsWith("'".repeat(3)) ? 3 : 1;
  const delimiter = raw.slice(0, width);
  const closed = raw.length >= width * 2 && raw.endsWith(delimiter);
  return raw
    .slice(width, closed ? -width : undefined)
    .replace(/\\(.)/gs, (_, c) => ({ n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", 0: "\0" })[c] ?? c);
}
function tokenize(text) {
  const tokens = [];
  let i = 0,
    line = 0,
    lineStart = 0;
  const advance = () => {
    if (text[i++] === "\n") {
      line++;
      lineStart = i;
    }
  };
  while (i < text.length) {
    if (/\s/.test(text[i])) {
      advance();
      continue;
    }
    const start = i,
      startLine = line,
      character = i - lineStart;
    let kind = "punctuation",
      closed = true;
    if (text.startsWith("//", i)) {
      kind = "comment";
      while (i < text.length && text[i] !== "\n") advance();
      closed = i < text.length;
    } else if (text.startsWith("/*", i)) {
      kind = "comment";
      advance();
      advance();
      while (i < text.length && !text.startsWith("*/", i)) advance();
      closed = i < text.length;
      if (closed) {
        advance();
        advance();
      }
    } else if ("\"'`".includes(text[i])) {
      kind = "string";
      const quote = text[i];
      const width = quote !== "`" && text.startsWith(quote.repeat(3), i) ? 3 : 1;
      const delimiter = quote.repeat(width);
      for (let j = 0; j < width; j++) advance();
      closed = false;
      while (i < text.length) {
        if (text[i] === "\\") {
          advance();
          if (i < text.length) advance();
          continue;
        }
        if (text.startsWith(delimiter, i)) {
          for (let j = 0; j < width; j++) advance();
          closed = true;
          break;
        }
        advance();
      }
    } else if (identifierStart(text[i])) {
      kind = "identifier";
      do {
        advance();
      } while (identifierPart(text[i]));
    } else if (/[0-9]/.test(text[i])) {
      kind = "number";
      let decimal = false;
      while (i < text.length) {
        if (/[0-9]/.test(text[i])) advance();
        else if (text[i] === "." && !decimal) {
          decimal = true;
          advance();
        } else break;
      }
    } else if (["<<<", ">>>"].includes(text.slice(i, i + 3))) {
      kind = "operator";
      advance(); advance(); advance();
    } else if (doubleOperators.has(text.slice(i, i + 2))) {
      kind = "operator";
      advance();
      advance();
    } else {
      if ("+-*/%=!<>&|^?".includes(text[i])) kind = "operator";
      advance();
    }
    const token = {
      kind,
      value: text.slice(start, i),
      offset: start,
      end: i,
      line: startLine,
      character,
      closed,
    };
    if (kind === "string") token.literal = stringValue(token.value);
    tokens.push(token);
  }
  return tokens;
}
module.exports = { tokenize, identifierStart, identifierPart, stringValue };
