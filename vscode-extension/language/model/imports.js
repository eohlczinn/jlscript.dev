// Import syntax is derived from Parser::importar and Interpreter::importarFonte.
// A source file executes in the current scope; it is not a Python-style namespace.
function isSourcePath(value) {
  return value.endsWith(".jls") || value.startsWith(".") || /[\\/]/.test(value);
}
function parseImports(model, addBinding) {
  const { code, pairs } = model;
  for (let i = 0; i < code.length; i++) {
    const start = code[i];
    if (start.value !== "import" || code[i - 1]?.value === ".") continue;
    let cursor = i + 1;
    const list = code[cursor]?.value === "[";
    if (list) cursor++;
    const end = list ? (pairs.get(i + 1) ?? code.length) : code.length;
    do {
      let official = false;
      if (code[cursor]?.value === "#") {
        official = true;
        cursor++;
      }
      const target = code[cursor];
      if (!target || !["identifier", "string"].includes(target.kind)) break;
      if (official && target.kind !== "identifier") break;
      cursor++;
      let local = target,
        alias = null;
      if (
        ["como", "as"].includes(code[cursor]?.value) &&
        code[cursor + 1]?.kind === "identifier"
      ) {
        alias = code[cursor + 1];
        local = alias;
        cursor += 2;
      }
      const path = target.literal ?? target.value;
      const item = {
        name: local.value,
        module: official ? path : null,
        path,
        alias: alias?.value,
        offset: local.offset,
        end: local.end,
        targetOffset: target.offset,
        targetEnd: target.end,
        importOffset: start.offset,
        scope: start.scope,
        official,
        token: target,
      };
      model.importItems.push(item);
      if (official) {
        model.imports.push(path);
        if (alias) model.aliases.set(alias.value, path);
        addBinding("bindings", local, {
          ...item,
          kind: "module",
          availableFrom: start.offset,
        });
      } else if (path.startsWith("@")) {
        item.packageImport = true;
        if (!alias) {
          model.importErrors.push({...item, message: "Imports de pacotes com namespace exigem alias (as ou como)."});
        } else {
          addBinding("bindings", local, {...item, kind: "module", availableFrom: start.offset});
        }
      } else if (isSourcePath(path)) {
        model.sourceImports.push(item);
        if (alias)
          model.importErrors.push({
            ...item,
            message:
              "Import de arquivo .jls compartilha o escopo atual e não aceita alias.",
          });
        if (!path.endsWith(".jls"))
          model.importErrors.push({
            ...item,
            message: "Import de fonte exige um arquivo .jls.",
          });
      } else
        model.importErrors.push({
          ...item,
          message: `Módulo oficial exige '#': use import #${path}.`,
        });
      if (!list || code[cursor]?.value !== ",") break;
      cursor++;
    } while (cursor < end);
  }
}
module.exports = { parseImports, isSourcePath };
