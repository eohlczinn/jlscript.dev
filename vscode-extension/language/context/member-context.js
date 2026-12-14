// Receiver spans come from tokens and paired delimiters, never from a global
// catalogue or from a regular expression pretending to parse calls.
function memberContext(model, offset) {
  const code = model.code || model.tokens.filter((t) => t.kind !== "comment");
  let last = code.findLastIndex((t) => t.offset < offset);
  if (last < 0) return null;
  let prefix = "",
    dot = last;
  if (code[last].kind === "identifier" && code[last - 1]?.value === ".") {
    prefix = model.text.slice(code[last].offset, offset);
    dot--;
  }
  if (code[dot]?.value !== ".") return null;
  let cursor = dot - 1;
  function consumePrimary() {
    if (cursor < 0) return false;
    const token = code[cursor];
    if ([")", "]", "}"].includes(token.value)) {
      const opening = model.pairs.get(cursor);
      if (opening === undefined) return false;
      cursor = opening - 1;
      // A closing call/index belongs to the preceding callable/receiver.
      if (
        [")", "]"].includes(token.value) &&
        (code[cursor]?.kind === "identifier" ||
          [")", "]"].includes(code[cursor]?.value))
      )
        return consumePrimary();
      return true;
    }
    if (!["identifier", "string", "number"].includes(token.kind)) return false;
    cursor--;
    return true;
  }
  if (!consumePrimary()) return { chain: "", prefix, start: code[dot].end };
  while (code[cursor]?.value === ".") {
    cursor--;
    if (!consumePrimary()) break;
  }
  const start = code[cursor + 1]?.offset ?? code[dot].offset;
  return {
    chain: model.text.slice(start, code[dot].offset),
    prefix,
    start: code[dot].end,
  };
}
module.exports = { memberContext };
