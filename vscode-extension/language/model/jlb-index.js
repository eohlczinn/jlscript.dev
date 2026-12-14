const fs = require("fs");
const path = require("path");
const { tokenize } = require("./tokenizer");
const registry = require("../registry/library-registry");

const maxBytes = 1024 * 1024;
const maxManifests = 128;

function inspect(text) {
  const parsed = { bindings: [], sources: [], manifests: [], problems: [] };
  const fail = (token, message) => {
    parsed.problems.push({ offset: token?.offset ?? text.length, end: token?.end ?? text.length, message });
  };
  if (text.startsWith("JLSB") || Buffer.byteLength(text) > maxBytes) {
    fail({ offset: 0, end: Math.min(text.length, 4) }, "Abra um manifesto JLB textual de até 1 MiB.");
    return parsed;
  }
  const tokens = tokenize(text).filter(token => token.kind !== "comment");
  let index = 0;
  const peek = () => tokens[index];
  const take = value => peek()?.kind !== "string" && peek()?.value === value && Boolean(tokens[index++]);
  const demand = (condition, message) => {
    if (!condition) {
      const error = new Error(message);
      error.token = peek();
      throw error;
    }
  };
  const expect = (value) => demand(take(value), `Esperado '${value}'.`);
  const readString = () => {
    const token = peek();
    demand(token?.kind === "string" && token.closed, "Esperado texto entre aspas.");
    index++;
    return token;
  };
  const addPath = (entries, extension, limit) => {
    const token = readString();
    entries.push(token);
    demand(entries.length <= limit, `Limite de ${limit} caminhos atingido.`);
    if (!isRelativeFile(token.literal, extension))
      fail(token, `Informe um caminho relativo ${extension}.`);
  };

  try {
    expect("imports");
    expect("{");
    const aliases = new Set();
    while (!take("}")) {
      if (peek()?.kind === "string") {
        addPath(parsed.manifests, ".jlb", maxManifests);
      } else {
        expect("#");
        const token = peek();
        demand(token?.kind === "identifier" && /^[A-Za-z_]\w*$/.test(token.value), "Esperado o nome da biblioteca.");
        index++;
        const aliasToken = take(":") ? readString() : token;
        const alias = aliasToken.literal ?? aliasToken.value;
        if (!/^[A-Za-z_]\w*$/.test(alias) || Object.hasOwn(registry.keywords, alias))
          fail(aliasToken, `Alias inválido: ${alias}.`);
        else if (aliases.has(alias))
          fail(aliasToken, `Alias duplicado: ${alias}.`);
        aliases.add(alias);
        parsed.bindings.push({ module: token.value, alias, token });
        demand(parsed.bindings.length <= 128, "Limite de 128 bibliotecas atingido.");
        if (!registry.imports.includes(token.value))
          fail(token, `Biblioteca oficial desconhecida: #${token.value}.`);
      }
      if (!take(",")) take(";");
    }
    if (!peek()) return parsed;
    expect("JLScript");
    expect("(");
    expect("src");
    expect("=");
    const list = take("[");
    do { addPath(parsed.sources, ".jls", 256); }
    while (list && take(","));
    if (list) expect("]");
    expect(")");
    take(";");
    demand(!peek(), "Código adicional depois da declaração JLScript.");
  } catch (error) {
    fail(error.token, error.message);
  }
  return parsed;
}

function isRelativeFile(value, extension) {
  return Boolean(value) && !/^(?:[\\/]|[A-Za-z]:)/.test(value) &&
    !value.includes("\0") && path.extname(value) === extension;
}

function parse(text) {
  const { bindings, sources, manifests, problems } = inspect(text);
  if (problems.length) return null;
  return {
    bindings: bindings.map(({ module, alias }) => ({ module, alias })),
    sources: sources.map(token => token.literal),
    manifests: manifests.map(token => token.literal),
  };
}

function resolveFile(filename, value, extension) {
  if (!isRelativeFile(value, extension)) return null;
  try {
    const target = fs.realpathSync(path.resolve(path.dirname(filename), value));
    return path.extname(target) === extension && fs.statSync(target).isFile() ? target : null;
  } catch {
    return null;
  }
}

function readManifest(filename) {
  if (fs.statSync(filename).size > maxBytes) return null;
  return parse(fs.readFileSync(filename, "utf8"));
}

function collect(filename, manifest, bindings, active, visited) {
  if (visited.has(filename)) return true;
  if (active.has(filename) || active.size + visited.size >= maxManifests) return false;
  if (!manifest) return false;
  active.add(filename);
  for (const entry of manifest.manifests) {
    const target = resolveFile(filename, entry, ".jlb");
    if (!target || !collect(target, readManifest(target), bindings, active, visited)) return false;
  }
  for (const binding of manifest.bindings) {
    const previous = bindings.get(binding.alias);
    if (previous && previous.module !== binding.module) return false;
    bindings.set(binding.alias, binding);
  }
  active.delete(filename);
  visited.add(filename);
  return true;
}

function checkIncludes(filename, manifest) {
  try {
    return collect(fs.realpathSync(filename), manifest, new Map(), new Set(), new Set());
  } catch {
    return false;
  }
}

function linkedBindings(filename) {
  if (!filename || path.extname(filename) !== ".jls") return [];
  try {
    const source = fs.realpathSync(filename);
    const directory = path.dirname(source);
    let root = directory;
    for (let probe = directory;; probe = path.dirname(probe)) {
      if (["jls.json", "jls.project"].some(name => fs.existsSync(path.join(probe, name)))) {
        root = probe;
        break;
      }
      if (path.dirname(probe) === probe) break;
    }
    const bindings = new Map();
    let count = 0;
    for (let current = directory;; current = path.dirname(current)) {
      for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.endsWith(".jlb")) continue;
        if (++count > maxManifests) return [];
        const file = fs.realpathSync(path.join(current, entry.name));
        const manifest = readManifest(file);
        if (!manifest) continue;
        const targets = manifest.sources.map(value => resolveFile(file, value, ".jls"));
        if (!targets.includes(source)) continue;
        if (targets.includes(null) || new Set(targets).size !== targets.length) return [];
        if (!collect(file, manifest, bindings, new Set(), new Set())) return [];
      }
      if (current === root) break;
    }
    return [...bindings.values()];
  } catch {
    return [];
  }
}

module.exports = { inspect, parse, linkedBindings, resolveFile, checkIncludes };
