"use strict";

// The bundled public catalog works offline. A compatible local runtime can
// overlay its registered contracts without reading the project's source tree.
const metadata = require("../../generated/library-metadata.json");
const { validateSerializedArtifact, lookupCapability } = require("./capability-index");
const { isDeepStrictEqual } = require("node:util");
function freeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) freeze(child);
  }
  return value;
}
freeze(metadata);
let active = metadata;
let identity;
const keys = object => Object.keys(object || {}).filter(name =>
  name !== "__proto__" && name !== "constructor" && name !== "prototype");
const map = value => !!value && typeof value === "object" && !Array.isArray(value);

function mergeNodes(base, current, depth = 0) {
  if (!map(current) || depth > 16) throw new Error("contrato de metadados invalido");
  const merged = Object.assign(Object.create(null), base);
  for (const name of keys(current)) {
    const node = current[name];
    if (!map(node)) continue;
    const before = merged[name];
    const value = { ...before, ...node };
    if (node.children !== undefined)
      value.children = mergeNodes(before?.children, node.children, depth + 1);
    merged[name] = value;
  }
  return merged;
}

function useRuntimeCatalog(payload) {
  if (!payload) {
    if (!identity) return false;
    identity = undefined;
    active = metadata;
  } else {
    const catalog = payload.catalog;
    if (payload.schemaVersion !== 1 || typeof payload.runtimeVersion !== "string" ||
        !/^[a-f0-9]{64}$/i.test(payload.sourceHash) ||
        catalog?.schemaVersion !== 1 || !Array.isArray(catalog.imports) ||
        !catalog.imports.every(name => typeof name === "string") ||
        !["roots", "types", "builtins"].every(name => map(catalog[name])))
      throw new Error("schema de metadados do runtime incompativel");
    // Keep lexical/Web-only data shipped in the VSIX; the runtime owns its
    // registered signatures. Compatibility stays conservative on mixed versions.
    const next = { ...metadata, capabilityIndex: undefined };
    // Do not attach a bundled capability claim to a different runtime.
    // Same-generation artifacts must match the generator byte-for-data.
    if (payload.capabilityIndex !== undefined) {
      validateSerializedArtifact(payload.capabilityIndex);
      if (payload.sourceHash === metadata.provenance.sourceHash) {
        if (!isDeepStrictEqual(payload.capabilityIndex, metadata.capabilityIndex))
          throw new Error("capability index diverges from official catalog");
        next.capabilityIndex = payload.capabilityIndex;
      }
    }
    // These are additive schema-v1 sections. Old binaries continue to use
    // the generated snapshots; a compatible current runtime supplies them.
    for (const section of ["grammar", "operators", "keywords", "ui", "style", "wasm", "capabilities"])
      if (map(catalog[section])) next[section] = catalog[section];
    if (map(payload.commands)) next.commands = payload.commands;
    for (const name of ["roots", "types", "builtins"])
      next[name] = mergeNodes(metadata[name], catalog[name]);
    next.imports = [...new Set([...metadata.imports, ...catalog.imports])].sort();
    if (Array.isArray(catalog.globals) && catalog.globals.every(name => typeof name === "string"))
      next.globals = [...new Set([...metadata.globals, ...catalog.globals])].sort();
    if (map(catalog.globalRoots)) next.globalRoots = Object.assign(Object.create(null),
      metadata.globalRoots, Object.fromEntries(keys(catalog.globalRoots)
        .filter(name => typeof catalog.globalRoots[name] === "string")
        .map(name => [name, catalog.globalRoots[name]])));
    active = freeze(next);
    identity = payload.sourceHash;
  }
  Object.assign(module.exports, active, {
    commands: active.commands,
    builtinNames: Object.freeze(Object.keys(active.builtins)),
    keywordNames: Object.freeze(Object.keys(active.keywords)),
  });
  return true;
}
function getRoot(name) {
  return active.roots[String(name).replace(/^#/, "")];
}
function getType(name) {
  return active.types[name];
}
function resolvePath(root, members = []) {
  let node = typeof root === "string" ? getRoot(root) || getType(root) : root;
  for (const member of members)
    node =
      node?.children?.[member] || getType(node?.returnType)?.children?.[member];
  return node;
}
module.exports = {
  ...metadata,
  builtinNames: Object.freeze(Object.keys(metadata.builtins)),
  keywordNames: Object.freeze(Object.keys(metadata.keywords)),
  getRoot,
  root: getRoot,
  getType,
  type: getType,
  resolvePath,
  listModules: () => active.imports.slice(),
  useRuntimeCatalog,
  runtimeCatalogSource: () => identity,
  capabilityFor: (id, backend) => active.capabilityIndex ? lookupCapability(active.capabilityIndex,id,backend) : undefined,
};
