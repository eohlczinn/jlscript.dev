const fs = require("fs");
const path = require("path");
const { fileURLToPath, pathToFileURL } = require("url");
const excluded = new Set([
  "node_modules",
  ".git",
  "build",
  "dist",
  ".jls-cache",
  ".vscode-test",
  "src_backup",
  "archive",
  "artifacts",
]);
function filePath(value) {
  if (!value) return null;
  if (value.fsPath) return value.fsPath;
  const text = value.toString();
  try {
    return text.startsWith("file:")
      ? fileURLToPath(text)
      : /^[a-zA-Z]+:/.test(text) && !/^[A-Za-z]:[\\/]/.test(text)
        ? null
        : text;
  } catch {
    return null;
  }
}
function excludedPath(value) {
  return value.split(/[\\/]/).some((part) => excluded.has(part.toLowerCase()));
}
const scopedName = /^@[a-z][a-z0-9_-]{0,63}\/[a-z][a-z0-9_-]{0,63}$/;
function projectModules(uri) {
  const filename = filePath(uri);
  if (!filename) return null;
  let directory = path.dirname(path.resolve(filename));
  for (;;) {
    if (["jls.json", "jls.project", "jls.lock"].some(name => fs.existsSync(path.join(directory, name)))) {
      const lock = path.join(directory, "jls.lock");
      try {
        const stat = fs.lstatSync(lock);
        if (!stat.isFile() || stat.size > 4 * 1024 * 1024) return null;
        const data = JSON.parse(fs.readFileSync(lock, "utf8").replace(/^\uFEFF/, ""));
        if (data.schemaVersion !== 1 || !Array.isArray(data.packages)) return null;
        return { directory, packages: data.packages.filter(item => item?.type === "module" && scopedName.test(item.name)) };
      } catch {
        return null;
      }
    }
    const parent = path.dirname(directory);
    if (parent === directory) return null;
    directory = parent;
  }
}
function installedModuleNames(uri) {
  const project = projectModules(uri);
  return project ? project.packages.flatMap(item => [
    item.name,
    ...Object.keys(item.exports || {}).filter(key => /^\.\/[\w/.-]+$/.test(key)).map(key => item.name + key.slice(1)),
  ]).sort() : [];
}
function defaultUri(filename) {
  return {
    fsPath: filename,
    scheme: "file",
    toString: () => pathToFileURL(filename).href,
  };
}
function sourceDocument(text, uri, version) {
  const starts = [0];
  for (let i = 0; i < text.length; i++)
    if (text[i] === "\n") starts.push(i + 1);
  const document = {
    uri,
    version,
    languageId: "jlscript",
    getText: (range) =>
      range
        ? text.slice(
            document.offsetAt(range.start),
            document.offsetAt(range.end),
          )
        : text,
    offsetAt: (position) =>
      (starts[position.line] ?? text.length) + position.character,
    positionAt(offset) {
      offset = Math.max(0, Math.min(text.length, offset));
      let lo = 0,
        hi = starts.length - 1;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (starts[mid] <= offset) lo = mid;
        else hi = mid - 1;
      }
      return { line: lo, character: offset - starts[lo] };
    },
    lineAt(line) {
      return {
        text: text
          .slice(
            starts[line] ?? text.length,
            line + 1 < starts.length ? starts[line + 1] - 1 : text.length,
          )
          .replace(/\r$/, ""),
      };
    },
    getWordRangeAtPosition(position) {
      const offset = document.offsetAt(position);
      let start = offset,
        end = offset;
      while (start > 0 && /[A-Za-z0-9_]/.test(text[start - 1])) start--;
      while (end < text.length && /[A-Za-z0-9_]/.test(text[end])) end++;
      return start === end
        ? undefined
        : { start: document.positionAt(start), end: document.positionAt(end) };
    },
  };
  return document;
}
class SourceIndex {
  constructor({
    roots = [],
    uriFactory = defaultUri,
    maxFiles = 5000,
    maxBytes = 2 * 1024 * 1024,
  } = {}) {
    this.uriFactory = uriFactory;
    this.maxFiles = maxFiles;
    this.maxBytes = maxBytes;
    this.entries = new Map();
    this.openDocuments = new Map();
    this.documentVersions = new Map();
    this.epoch = 0;
    this.setRoots(roots);
  }
  key(value) {
    const filename = filePath(value);
    return filename ? path.resolve(filename).toLowerCase() : value?.toString();
  }
  setRoots(roots) {
    this.roots = roots
      .map(filePath)
      .filter(Boolean)
      .map((p) => path.resolve(p));
    this.epoch++;
  }
  open(document) {
    return this.update(document);
  }
  update(document) {
    const key = this.key(document.uri),
      stamp = this.documentVersions.get(key),
      text = document.getText();
    if (stamp?.version !== document.version || stamp.text !== text) {
      this.openDocuments.set(key, document);
      this.documentVersions.set(key, { version: document.version, text });
      this.entries.delete(key);
      this.epoch++;
    }
    return document;
  }
  close(document) {
    const key = this.key(document.uri);
    this.openDocuments.delete(key);
    this.documentVersions.delete(key);
    this.entries.delete(key);
    this.epoch++;
  }
  invalidate(value) {
    this.entries.delete(this.key(value));
    this.epoch++;
  }
  getDocument(uri) {
    const key = this.key(uri);
    return (
      this.openDocuments.get(key) ||
      this.entries.get(key)?.document ||
      this.load(filePath(uri))?.document
    );
  }
  documents() {
    const values = new Map(
      [...this.entries].map(([key, entry]) => [key, entry.document]),
    );
    for (const [key, document] of this.openDocuments) values.set(key, document);
    return [...values.values()];
  }
  load(filename) {
    if (
      !filename ||
      path.extname(filename) !== ".jls" ||
      excludedPath(filename)
    )
      return {
        error: "Import/index exige um arquivo .jls fora de diretórios gerados.",
      };
    filename = path.resolve(filename);
    const key = this.key(filename),
      opened = this.openDocuments.get(key);
    const parser = require("./parser");
    if (opened) {
      const previous = this.entries.get(key),
        text = opened.getText();
      if (previous?.version === opened.version && previous.text === text)
        return previous;
      const entry = {
        document: opened,
        model: parser.analyzeText(text, { uri: opened.uri }),
        version: opened.version,
        text,
        open: true,
      };
      this.entries.set(key, entry);
      return entry;
    }
    try {
      const stat = fs.statSync(filename);
      if (!stat.isFile())
        return { error: `Arquivo importado não encontrado: ${filename}` };
      if (stat.size > this.maxBytes)
        return {
          error: `Arquivo excede o limite do índice (${this.maxBytes} bytes): ${filename}`,
        };
      const stamp = `${stat.mtimeMs}:${stat.size}`,
        previous = this.entries.get(key);
      if (previous?.stamp === stamp) return previous;
      const text = fs.readFileSync(filename, "utf8"),
        document = sourceDocument(text, this.uriFactory(filename), stamp);
      const entry = {
        document,
        model: parser.analyzeText(text, { uri: document.uri }),
        stamp,
        text,
      };
      this.entries.set(key, entry);
      if (previous) this.epoch++;
      return entry;
    } catch (error) {
      return {
        error: `Arquivo importado não encontrado: ${filename} (${error.code || "leitura"})`,
      };
    }
  }
  resolve(fromUri, importPath) {
    const from = filePath(fromUri);
    if (!from)
      return {
        error: "Salve o documento para resolver imports relativos .jls.",
      };
    const filename = path.resolve(path.dirname(from), importPath);
    return this.load(filename);
  }
  resolvePackage(fromUri, specifier) {
    const name = specifier.split("/").slice(0, 2).join("/");
    const project = projectModules(fromUri);
    const item = project?.packages.find(packageInfo => packageInfo.name === name);
    const problem = {error: `Módulo não instalado ou exportado: ${specifier}`};
    if (!item) return problem;
    const key = "." + specifier.slice(name.length);
    const relative = key === "." ? item.entry : item.exports?.[key];
    if (typeof relative !== "string" || path.extname(relative) !== ".jls" ||
        relative.split("/").some(part => !part || part === "." || part === ".." || /[\\:\0]/.test(part)))
      return problem;
    const packageRoot = path.join(project.directory, "jls_module", item.name);
    const filename = path.join(packageRoot, relative);
    try {
      const absolute = path.resolve(filename);
      const real = fs.realpathSync(absolute);
      if (path.relative(absolute, real) !== "") return problem;
      return this.load(real);
    } catch {
      return problem;
    }
  }
  indexPaths(paths) {
    let count = 0;
    for (const value of paths) {
      if (count >= this.maxFiles) break;
      const filename = filePath(value);
      if (!filename || excludedPath(filename)) continue;
      const absolute = path.resolve(filename);
      if (
        this.roots.length &&
        !this.roots.some((root) => {
          const relative = path.relative(root, absolute);
          return (
            relative === "" ||
            (!relative.startsWith("..") && !path.isAbsolute(relative))
          );
        })
      )
        continue;
      if (this.load(absolute)?.model) count++;
    }
    return count;
  }
  workspaceSymbols(query = "") {
    const symbols = [],
      needle = query.toLowerCase();
    for (const document of this.documents()) {
      const entry = this.load(filePath(document.uri));
      if (!entry?.model) continue;
      for (const symbol of [
        ...entry.model.variables,
        ...entry.model.functions,
      ]) {
        if (
          !symbol.parameter &&
          symbol.scope === 0 &&
          symbol.name.toLowerCase().includes(needle)
        )
          symbols.push(symbol);
      }
    }
    return symbols;
  }
  dispose() {
    this.entries.clear();
    this.openDocuments.clear();
    this.documentVersions.clear();
    this.epoch++;
  }
}
module.exports = { SourceIndex, sourceDocument, filePath, excludedPath, installedModuleNames };
