"use strict";
const { createHash } = require("node:crypto");

const has = (obj, k) => Object.prototype.hasOwnProperty.call(obj || {}, k);
const map = value => !!value && typeof value === "object" && !Array.isArray(value);
const entries = obj => Object.entries(obj || {}).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0);
const encode = value => String(value).replace(/~/g, "~0").replace(/\//g, "~1");
const idFor = (kind, ...path) => [kind, ...path].map(encode).join("/");
// Mirrors the seven stable target identifiers in the audited Registry matrix.
const OFFICIAL_BACKENDS = Object.freeze(["interpreter","cpp","bytecode","wasm","distStatic","nativeUi","disc"]);
function validateBackends(backends) {
  if (!Array.isArray(backends) || backends.length !== OFFICIAL_BACKENDS.length ||
      new Set(backends).size !== backends.length || !OFFICIAL_BACKENDS.every(key=>backends.includes(key)))
    throw new Error("Invalid official backend inventory; expected: " + OFFICIAL_BACKENDS.join(", "));
  return OFFICIAL_BACKENDS;
}
function validEvidenceId(value) {
  return typeof value === "string" && value.length > 0 && value === value.trim();
}
function validateEvidence(table) {
  if (!map(table)) throw new Error("Invalid evidence table");
  for (const [id, value] of entries(table))
    if (!validEvidenceId(id) || typeof value !== "string" || !value.trim())
      throw new Error("Invalid evidence record: " + id);
}
const dimensions = {
  applicability: new Set(["unknown", "applies", "notApplicable"]),
  availability: new Set(["unknown", "available", "restricted", "unavailable"]),
  implementation: new Set(["unknown", "implemented", "partial", "experimental", "absent"]),
  validation: new Set(["unverified", "passed", "failed"]),
};
const defaults = Object.freeze(Object.fromEntries(Object.entries(dimensions).map(([k, values]) => [k, values.values().next().value])));
function validateCatalog(catalog, { allowLegacy = false, deferCommands = false } = {}) {
  const version = catalog?.version ?? catalog?.schemaVersion;
  if (!map(catalog) || version !== 1 ||
      (catalog.schemaVersion !== undefined && catalog.schemaVersion !== 1))
    throw new Error("Unsupported catalog schema version");
  const requireMap = (value, name) => {
    if (!map(value) || !Object.keys(value).length || !Object.values(value).every(map))
      throw new Error("Incomplete catalog section: " + name);
  };
  if (!Array.isArray(catalog.imports) || !catalog.imports.length ||
      !catalog.imports.every(name => typeof name === "string" && name.trim()) ||
      new Set(catalog.imports).size !== catalog.imports.length)
    throw new Error("Incomplete catalog section: imports");
  for (const section of ["roots", "types", "builtins", "keywords"])
    requireMap(catalog[section], section);
  for (const name of catalog.imports)
    if (!has(catalog.roots, name)) throw new Error("Import without contract: " + name);
  requireMap(catalog.ui?.elements, "ui.elements");
  requireMap(catalog.style?.properties, "style.properties");
  if (catalog.ui.aliases !== undefined && !map(catalog.ui.aliases))
    throw new Error("Incomplete catalog section: ui.aliases");
  const advanced = has(catalog, "grammar") || has(catalog, "operators");
  if (advanced) {
    requireMap(catalog.operators, "operators");
    for (const [name, op] of entries(catalog.operators))
      if (!name || typeof op.token !== "string" || !op.token) throw new Error("Operator without contract: " + name);
    for (const section of ["rules","valueTypes"]) {
      const items = catalog.grammar?.[section];
      if (!Array.isArray(items) || !items.length || !items.every(item=>typeof item==="string"&&item.trim()) ||
          new Set(items).size !== items.length)
        throw new Error("Incomplete catalog section: grammar." + section);
    }
    requireMap(catalog.ui?.events, "ui.events");
    if (!deferCommands || catalog.commands !== undefined) validateCommands(catalog.commands);
  } else {
    if (!allowLegacy) throw new Error("Incomplete catalog section: grammar/operators; explicitly opt into archived input");
    requireMap(catalog.ui?.attributes, "ui.attributes");
    if (!Object.values(catalog.ui.attributes).some(rule=>rule.kind==="Event"))
      throw new Error("Incomplete legacy catalog section: UI events");
  }
  return advanced ? (catalog.commands ? "extended-v1" : "extended-v1-no-commands") : "legacy-v1";
}

function validateCommands(commands) {
  if (!map(commands)) throw new Error("Incomplete catalog section: commands/CLI/JLShell");
  for (const scope of ["cli", "jlshell"]) {
    const rows = commands[scope];
    if (!Array.isArray(rows) || !rows.length) throw new Error("Incomplete catalog section: commands." + scope);
    const names = new Set();
    for (const row of rows) {
      if (!map(row) || !Array.isArray(row.aliases ?? []) ||
          typeof row.description !== "string" || !row.description.trim())
        throw new Error("Incomplete command contract: " + scope + "/" + row?.name);
      for (const name of [row.name, ...(row.aliases ?? [])]) {
        if (!validEvidenceId(name) || names.has(name))
          throw new Error("Command identity conflict: " + scope + "/" + name);
        names.add(name);
      }
    }
  }
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  return map(value) ? Object.fromEntries(entries(value).map(([key,item]) => [key,canonical(item)])) : value;
}
const digest = value => createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");
function inventory(catalog, options) {
  validateCatalog(catalog, options);
  const records = new Map();
  const add = (kind, path, origin, alias) => {
    const id = idFor(kind, ...path);
    if (records.has(id)) throw new Error("Duplicate resource: " + id);
    records.set(id, Object.freeze({ id, kind, path: Object.freeze(path), origin, ...(alias ? { alias } : {}) }));
  };
  function children(scope, path, node) {
    if (path.length > 32) throw new Error("Metadata nesting exceeds bounds");
    if (node.children !== undefined && !map(node.children))
      throw new Error("Invalid children map: " + idFor(scope, ...path));
    const group = scope === "library" && path[0] === "module" ? "moduleCapability" : "member";
    if (map(node.call)) add(group, [scope, ...path, "__call"], scope + " callable registration");
    for (const [name, value] of entries(node.children)) {
      if (!name || !map(value)) throw new Error("Incomplete member contract: " + idFor(scope, ...path, name));
      if (value.aliasOf !== undefined && (typeof value.aliasOf !== "string" || !value.aliasOf))
        throw new Error("Invalid member alias: " + idFor(scope, ...path, name));
      const current = [...path, name];
      add(group, [scope, ...current], scope + " registration",
        value.aliasOf ? idFor(group, scope, ...path, value.aliasOf) : undefined);
      children(scope, current, value);
    }
  }
  for (const kind of ["operator", "keyword", "global", "component", "style", "event"]) {
    const source = ({
      operator: catalog.operators, keyword: catalog.keywords, global: catalog.builtins,
      component: catalog.ui?.elements, style: catalog.style?.properties,
      event: catalog.ui?.events || Object.fromEntries(entries(catalog.ui?.attributes).filter(([, rule]) => rule?.kind === "Event")),
    })[kind];
    for (const [name, node] of entries(source)) {
      const target = kind === "style" ? node.canonical : node?.aliasOf;
      if (!name || (kind === "style" || target !== undefined) && (typeof target !== "string" || !target))
        throw new Error("Incomplete resource contract: " + idFor(kind, name));
      add(kind, [name], kind + " registration",
        target && (kind !== "style" || target !== name) ? idFor(kind, target) : undefined);
    }
  }
  for (const [name, target] of entries(catalog.ui?.aliases)) {
    if (!name || typeof target !== "string" || !target) throw new Error("Invalid UI alias: " + name);
    add("component", [name], "UI schema alias", idFor("component", target));
  }
  for (const name of new Set(catalog.grammar?.rules || [])) add("grammar", [name], "parser implementation");
  for (const name of new Set(catalog.grammar?.valueTypes || [])) add("valueType", [name], "runtime ValueType");
  for (const name of new Set(catalog.imports || [])) add("library", [name], "official import");
  for (const [name, node] of entries(catalog.roots)) {
    children("library", [name], node);
  }
  for (const [name, node] of entries(catalog.types)) {
    add("nativeType", [name], "native metadata");
    children("type", [name], node);
  }
  for (const scope of ["cli", "jlshell"]) for (const row of catalog.commands?.[scope] || []) {
    add("command", [scope,row.name], scope + " CommandRouter");
    for (const alias of row.aliases ?? [])
      add("command", [scope,alias], scope + " CommandRouter", idFor("command",scope,row.name));
  }
  for (const [id, resource] of records)
    if (resource.alias && !records.has(resource.alias))
      throw new Error("Dangling capability alias: " + id + " -> " + resource.alias);
  return records;
}

function createCapabilityIndex(catalog, matrix, policy = {}, options) {
  if (!map(catalog) || matrix?.schemaVersion !== 1 || !map(policy)) throw new Error("Invalid capability schema");
  const backends = validateBackends(matrix.backends);
  validateEvidence(matrix.evidence);
  const catalogFormat = validateCatalog(catalog, options);
  const records = inventory(catalog, options);
  if (policy.schemaVersion !== undefined && policy.schemaVersion !== 1)
    throw new Error("Unsupported capability policy schema");
  const freeze = value => {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
      for (const child of Object.values(value)) freeze(child);
      Object.freeze(value);
    }
    return value;
  };
  const policies = freeze(canonical({ families: policy.families ?? {}, resources: policy.resources ?? {} }));
  const kinds = new Set([...records.values()].map(entry => entry.kind));
  for (const [scope, rules] of entries(policies)) {
    if (!map(rules)) throw new Error("Invalid policy scope: " + scope);
    for (const [key, byBackend] of entries(rules)) {
      if (!(scope === "families" ? kinds.has(key) : records.has(key))) throw new Error("Unknown resource or family: " + key);
      if (!map(byBackend)) throw new Error("Required backend map: " + key);
      for (const [backend, cell] of entries(byBackend)) {
        if (!backends.includes(backend) || !map(cell)) throw new Error("Unknown backend: " + backend);
        if (!Object.keys(cell).some(field => has(dimensions, field) || field === "conditions") ||
            !Array.isArray(cell.evidence) || !cell.evidence.length)
          throw new Error("Capability claim lacks evidence or dimensions: " + key + "/" + backend);
        if (has(cell,"validationScope") && !["passed","failed"].includes(cell.validation))
          throw new Error("Validation scope requires an explicit result: " + key);
        for (const [field, value] of entries(cell)) {
          if (has(dimensions, field)) {
            if (!dimensions[field].has(value)) throw new Error("Invalid classification: " + key + "/" + field);
          } else if (field === "evidence") {
            if (!Array.isArray(value) || !value.length || new Set(value).size !== value.length ||
                !value.every(id => validEvidenceId(id) && has(matrix.evidence, id)))
              throw new Error("Unknown evidence: " + key);
          } else if (field === "conditions") {
            normalizeConditions(value);
          } else if (field === "validationScope") {
            if (!map(value)) throw new Error("Invalid validation scope: " + key);
          } else throw new Error("Unknown field: " + field);
        }
      }
    }
  }

  function resolve(id, backend, stack = []) {
    const item = records.get(id);
    if (!item || !backends.includes(backend)) throw new Error("Unknown resource or backend: " + id);
    if (stack.includes(id)) throw new Error("Capability alias cycle: " + id);
    if (stack.length > 64) throw new Error("Capability alias chain exceeds bounds: " + id);
    const inherited = item.alias ? resolve(item.alias, backend, [...stack, id]) : null;
    const family = has(policies.families, item.kind) && policies.families[item.kind][backend];
    const override = has(policies.resources, id) && policies.resources[id][backend];
    if (!inherited && !family && !override) return { cell: {...defaults}, basis: {}, provenance: {} };
    const effective = {...defaults}, basis = {}, provenance = {};
    function claim(field, value, source) {
      effective[field] = value;
      basis[field] = source.rule;
      (provenance[field] ??= []).push(source);
    }
    function apply(rule, scope, origin) {
      if (!rule) return;
      const at = { backend, scope, origin, rule: scope + "/" + origin,
        evidence: [...rule.evidence].sort() };
      const previous = (provenance.validation || []).findLast(entry => entry.validationScope);
      for (const [field, value] of entries(rule))
        if (field !== "evidence" && field !== "validation" && field !== "validationScope")
          claim(field, field === "conditions" ? normalizeConditions(value) : value, { ...at, value });
      const context = verificationContext(effective, backend);
      const changed = previous && digest(previous.validationScope) !== digest(context);
      if (["passed","failed"].includes(rule.validation)) {
        const explicit = rule.validationScope;
        if (explicit && digest(normalizeValidationScope(explicit)) !== digest(context))
          throw new Error("Validation evidence scope does not match effective capabilities: " + id);
        if (changed && (!explicit || !rule.evidence.some(ref => !previous.evidence.includes(ref))))
          throw new Error("Revalidation requires scope and independent evidence after capability change: " + id);
        claim("validation", rule.validation, { ...at, value:rule.validation, validationScope:context });
      } else if (rule.validation === "unverified" || (changed && effective.validation !== "unverified")) {
        claim("validation", "unverified", { ...at, value:"unverified",
          reason: changed ? "effective capability or restriction changed" : "explicitly unverified" });
      }
    }
    // Canonical claims already include the family for the same resource kind.
    // Import their history and add only this alias's actual exception.
    if (inherited) for (const [field, sources] of entries(inherited.provenance))
      for (const source of sources)
        claim(field, source.value, { ...source, via: [item.alias, ...(source.via || [])] });
    else apply(family, "family", item.kind);
    apply(override, "resource", id);
    const evidence = [...new Set(Object.values(provenance).flatMap(sources => sources.flatMap(source => source.evidence)))].sort();
    if (evidence.length) effective.evidence = evidence;
    if (effective.applicability === "notApplicable" &&
        (effective.availability !== "unknown" || effective.implementation !== "unknown" || effective.validation !== "unverified"))
      throw new Error("Nonapplicable resource has an implementation claim: " + id);
    if (effective.implementation === "absent" &&
        ["available","restricted"].includes(effective.availability))
      throw new Error("Absent resource reported as available: " + id);
    if (["passed","failed"].includes(effective.validation) &&
        (effective.applicability !== "applies" || effective.availability === "unknown" ||
          effective.implementation === "unknown"))
      throw new Error("Validated result lacks explicit scope: " + id);
    if (effective.availability === "restricted" && !effective.conditions?.length)
      throw new Error("Restriction missing conditions: " + id);
    if (Object.entries(defaults).some(([key, value]) => effective[key] !== value) &&
        !effective.evidence?.length)
      throw new Error("Capability claim lacks evidence: " + id);
    return { cell: effective, basis, provenance, ...(inherited ? { inherits: item.alias } : {}) };
  }
  const effectiveOverrides = Object.create(null);
  // The generator is the only evaluator. Native consumers do a sparse lookup.
  for (const id of [...records.keys()].sort()) for (const backend of backends) {
    const row = resolve(id, backend);
    if (Object.keys(row.provenance).length)
      (effectiveOverrides[id] ??= Object.create(null))[backend] = row;
  }
  const artifact = freeze({
    schemaVersion: 2, lookupFormat: "materialized-v1", catalogFormat, backends,
    cacheKey: digest({indexSchema: 2, lookupFormat:"materialized-v1",catalog,matrix:{...matrix,backends},policies}),
    resources: Object.fromEntries([...records].sort(([a],[b]) => a < b ? -1 : 1)),
    defaultCell: {...defaults}, evidence: canonical(matrix.evidence), policies, effectiveOverrides,
  });
  return Object.freeze({...artifact, resolve: (id, backend) => lookupCapability(artifact, id, backend)});

}
function normalizeConditions(value) {
  if (!Array.isArray(value) || !value.every(condition => map(condition) &&
      Object.keys(condition).length === 2 &&
      ["platform","architecture","dependency","permission","host","mode"].includes(condition.kind) &&
      validEvidenceId(condition.value))) throw new Error("Invalid restriction");
  const rows = value.map(canonical).sort((a,b)=>JSON.stringify(a)<JSON.stringify(b)?-1:JSON.stringify(a)>JSON.stringify(b)?1:0);
  if (new Set(rows.map(row=>JSON.stringify(row))).size !== rows.length)
    throw new Error("Duplicate restriction");
  return rows;
}
function verificationContext(cell, backend) {
  return {backend, applicability:cell.applicability, availability:cell.availability,
    implementation:cell.implementation, conditions:normalizeConditions(cell.conditions ?? [])};
}
function normalizeValidationScope(scope) {
  if (Object.keys(scope).length !== 5 || !OFFICIAL_BACKENDS.includes(scope.backend) ||
      !["applicability","availability","implementation"].every(field => dimensions[field].has(scope[field])) ||
      !Array.isArray(scope.conditions)) throw new Error("Invalid validation scope");
  return verificationContext(scope,scope.backend);
}
function lookupCapability(artifact,id,backend) {
  if (artifact?.schemaVersion !== 2 || artifact.lookupFormat !== "materialized-v1" ||
      !Array.isArray(artifact.backends) || !artifact.backends.includes(backend) ||
      !has(artifact.resources,id) || !map(artifact.defaultCell) || !map(artifact.effectiveOverrides))
    throw new Error("Invalid serialized capability lookup or unknown resource");
  const row = artifact.effectiveOverrides[id]?.[backend];
  if (row) return row;
  const alias = artifact.resources[id].alias;
  return {cell: {...artifact.defaultCell},basis:{},provenance:{},...(alias ? {inherits:alias} : {})};
}
function validateSerializedArtifact(artifact) {
  const fail = message => { throw new Error(message); };
  if (artifact?.schemaVersion !== 2 || artifact.lookupFormat !== "materialized-v1" ||
      !["extended-v1", "extended-v1-no-commands", "legacy-v1"].includes(artifact.catalogFormat) ||
      !/^[a-f0-9]{64}$/.test(artifact.cacheKey || "") ||
      !map(artifact.resources) || !Object.keys(artifact.resources).length ||
      !map(artifact.effectiveOverrides) || digest(artifact.defaultCell ?? null) !== digest(defaults))
    fail("Invalid serialized capability schema");
  validateBackends(artifact.backends);
  validateEvidence(artifact.evidence);
  for (const [id, row] of entries(artifact.resources)) {
    if (!map(row) || row.id !== id || !validEvidenceId(row.kind) ||
        !Array.isArray(row.path) || !row.path.length || !row.path.every(validEvidenceId) ||
        idFor(row.kind, ...row.path) !== id || !validEvidenceId(row.origin) ||
        (has(row,"alias") && (!validEvidenceId(row.alias) || !has(artifact.resources,row.alias))))
      fail("Invalid serialized resource identity or alias: " + id);
    const seen = new Set([id]);
    let next = row.alias;
    while (next !== undefined) {
      if (seen.has(next) || seen.size > 64 || !has(artifact.resources,next)) fail("Serialized alias cycle or invalid chain: " + id);
      seen.add(next); next = artifact.resources[next].alias;
    }
  }
  const refs = value => Array.isArray(value) && value.length > 0 &&
    new Set(value).size === value.length && value.every(e => validEvidenceId(e) && has(artifact.evidence,e));
  for (const [id, byBackend] of entries(artifact.effectiveOverrides)) {
    if (!has(artifact.resources,id) || !map(byBackend)) fail("Invalid serialized override: " + id);
    for (const [backend, row] of entries(byBackend)) {
      const c = row?.cell;
      if (!OFFICIAL_BACKENDS.includes(backend) || !map(c) || !map(row.provenance) || !map(row.basis) ||
          !Object.keys(dimensions).every(field => dimensions[field].has(c[field])) ||
          Object.keys(c).some(k => !has(dimensions,k) && !["conditions","evidence"].includes(k)) ||
          row.inherits !== artifact.resources[id].alias)
        fail("Invalid serialized capability cell: " + id + "/" + backend);
      const conditions = normalizeConditions(c.conditions ?? []);
      if (c.applicability === "notApplicable" && (c.availability !== "unknown" || c.implementation !== "unknown" || c.validation !== "unverified") ||
          c.implementation === "absent" && ["available","restricted"].includes(c.availability) ||
          c.availability === "restricted" && !conditions.length ||
          ["passed","failed"].includes(c.validation) && (c.applicability !== "applies" || c.availability === "unknown" || c.implementation === "unknown"))
        fail("Contradictory serialized capability: " + id);
      const allRefs = new Set();
      for (const [field, history] of entries(row.provenance)) {
        if ((!has(dimensions,field) && field !== "conditions") || !Array.isArray(history) || !history.length)
          fail("Invalid serialized evidence history: " + id + "/" + field);
        for (const note of history) {
          if (!map(note) || note.backend !== backend || !refs(note.evidence) ||
              !["family","resource"].includes(note.scope) || !validEvidenceId(note.origin) || note.rule !== note.scope + "/" + note.origin ||
              (field === "conditions" ? !Array.isArray(note.value) : !dimensions[field].has(note.value)))
            fail("Unresolved serialized evidence: " + id + "/" + field);
          if (field === "conditions") normalizeConditions(note.value);
          if (field === "validation" && ["passed","failed"].includes(note.value)) normalizeValidationScope(note.validationScope || {});
          note.evidence.forEach(e => allRefs.add(e));
        }
        const last = history.at(-1);
        if (digest(last.value) !== digest(c[field]) || row.basis[field] !== last.rule)
          fail("Serialized claim disagrees with provenance: " + id + "/" + field);
        if (field === "validation" && ["passed","failed"].includes(c.validation) &&
            digest(normalizeValidationScope(last.validationScope)) !== digest(verificationContext(c,backend)))
          fail("Serialized validation scope mismatch: " + id);
      }
      for (const [field, value] of entries(c)) if (field !== "evidence" &&
          (field === "conditions" || value !== defaults[field]) && !has(row.provenance,field))
        fail("Serialized claim lacks provenance: " + id + "/" + field);
      if (Object.keys(row.basis).some(field => !has(row.provenance,field)) ||
          !allRefs.size || !refs(c.evidence) || digest([...allRefs].sort()) !== digest([...c.evidence].sort()))
        fail("Serialized claim lacks evidence: " + id);
    }
  }
  return true;
}
// Build/release verification compares all identities, policies and materialized
// cells against the sole generator, not just a claimed cache key.
function validateAgainstCatalog(artifact, catalog, matrix, policy = {}, options) {
  validateSerializedArtifact(artifact);
  const expected = createCapabilityIndex(catalog,matrix,policy,options);
  if (digest(artifact) !== digest(JSON.parse(JSON.stringify(expected))))
    throw new Error("Capability artifact does not match official catalog and policies");
  return true;
}
// Only catalog inputs consumed by inventory; no recursive artifact/hash.
function catalogInput(catalog, commands = catalog.commands) {
  const out = {version:1};
  for (const key of ["imports","roots","types","builtins","keywords","grammar","operators","ui","style"])
    out[key] = catalog[key];
  if (commands !== undefined) out.commands = commands;
  return out;
}
module.exports = { catalogInput, idFor, inventory, createCapabilityIndex, lookupCapability, validateSerializedArtifact, validateAgainstCatalog, OFFICIAL_BACKENDS };
