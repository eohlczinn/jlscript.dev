const completion = require("./completion");
function create(vscode, enabled) {
  return { provideInlineCompletionItems(document, position, context, token) {
    if (!enabled() || token?.isCancellationRequested || !["jls", "jlscript"].includes(document.languageId)) return [];
    if (document.getText().length > 128000) return [];
    const line = document.lineAt(position.line).text;
    if (line.slice(position.character).trim() || !/[A-Za-z_][\w#.-]*$/.test(line.slice(0, position.character))) return [];
    const candidates = completion.provideCompletionItems(document, position, token) || [];
    const result = [], seen = new Set();
    for (const item of [...candidates].sort((a,b)=>String(a.sortText || a.label).localeCompare(String(b.sortText || b.label)))) {
      if (token?.isCancellationRequested) return [];
      const range = item.range;
      if (!range || range.start.line !== position.line || range.end.line !== position.line) continue;
      const typed = line.slice(range.start.character, position.character);
      const raw = typeof item.insertText === "string" ? item.insertText : item.insertText?.value || item.label;
      if (typeof raw !== "string") continue;
      const plain = raw.replace(/\$\{\d+:([^}]+)\}/g,"$1").replace(/\$\{\d+\}|\$\d+/g, "");
      const selected = context?.selectedCompletionInfo;
      if (selected && (!range.start.isEqual(selected.range.start) || !range.end.isEqual(selected.range.end) || !plain.startsWith(selected.text))) continue;
      if (!plain.startsWith(typed) || plain === typed || seen.has(plain)) continue;
      seen.add(plain); result.push(new vscode.InlineCompletionItem(plain, range));
      if (result.length === 3) break;
    }
    return result;
  }};
}
module.exports = { create };
