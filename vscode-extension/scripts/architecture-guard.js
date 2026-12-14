"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const BACKENDS = ["interpreter", "cpp", "bytecode", "wasm", "distStatic", "nativeUi", "disc"];
const STATES = new Set(["implemented", "partial", "experimental", "unavailable", "unverified", "restricted"]);
const isMap = value => value !== null && typeof value === "object" && !Array.isArray(value);
const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj || {}, key);

function catalogIssues(catalog) {
  const issues = [];
  const issue = (code, location, detail) => issues.push({ code, location, detail });
  function visitNodes(nodes, location, owner) {
    if (!isMap(nodes)) return issue("INVALID_NODE_MAP", location, "Expected a map");
    for (const [name, node] of Object.entries(nodes)) {
      const at = location + "." + name;
      if (!isMap(node)) { issue("INVALID_NODE", at, "Expected an object"); continue; }
      const { minArgs: min, maxArgs: max } = node;
      if ((min !== undefined && (!Number.isSafeInteger(min) || min < 0)) ||
          (max !== undefined && max !== null && (!Number.isSafeInteger(max) || max < 0)) ||
          (Number.isSafeInteger(min) && Number.isSafeInteger(max) && max < min))
        issue("INVALID_ARITY", at, "Invalid argument bounds");
      if (node.aliasOf !== undefined) {
        const visited = new Set([name]);
        let alias = node.aliasOf;
        for (;;) {
          if (alias === "__call" && isMap(owner?.call)) break;
          if (typeof alias !== "string" || !has(nodes, alias)) {
            issue("MISSING_ALIAS_TARGET", at, String(alias));
            break;
          }
          if (visited.has(alias)) { issue("ALIAS_CYCLE", at, alias); break; }
          visited.add(alias);
          alias = nodes[alias]?.aliasOf;
          if (alias === undefined) break;
        }
      }
      if (node.children !== undefined) visitNodes(node.children, at, node);
    }
  }
  if (!isMap(catalog)) return [{ code: "INVALID_CATALOG", location: "catalog", detail: "Expected an object" }];
  for (const scope of ["roots", "types", "builtins"]) visitNodes(catalog[scope], scope);
  if (!Array.isArray(catalog.imports) || new Set(catalog.imports).size !== catalog.imports.length) {
    issue("INVALID_IMPORTS", "imports", "Imports must be distinct");
  } else {
    for (const name of catalog.imports)
      if (!has(catalog.roots, name)) issue("MISSING_IMPORT_CONTRACT", "imports", String(name));
  }

  const properties = catalog.style?.properties;
  if (!isMap(properties)) issue("INVALID_STYLE_SCHEMA", "style.properties", "Expected a map");
  else for (const [name, rule] of Object.entries(properties)) {
    if (!isMap(rule) || !has(properties, rule.canonical))
      issue("MISSING_STYLE_CANONICAL", "style.properties." + name, String(rule?.canonical));
    else if (properties[rule.canonical]?.kind !== rule.kind)
      issue("STYLE_ALIAS_KIND_MISMATCH", "style.properties." + name, rule.canonical);
  }
  const elements = catalog.ui?.elements;
  for (const [alias, target] of Object.entries(catalog.ui?.aliases || {}))
    if (!has(elements, target)) issue("MISSING_UI_ALIAS_TARGET", "ui.aliases." + alias, target);
  for (const [event, rule] of Object.entries(catalog.ui?.events || {}))
    if (rule?.kind !== "Event" || catalog.ui?.attributes?.[event]?.kind !== "Event")
      issue("INVALID_UI_EVENT", "ui.events." + event, "Event must be registered as an event attribute");

  const matrix = catalog.capabilities;
  if (!isMap(matrix) || matrix.schemaVersion !== 1 || JSON.stringify(matrix.backends) !== JSON.stringify(BACKENDS) ||
      !isMap(matrix.resources) || !Object.keys(matrix.resources).length || !isMap(matrix.evidence)) {
    issue("INVALID_CAPABILITIES", "capabilities", "Backend schema, resources or evidence missing");
  } else {
    for (const [name, resource] of Object.entries(matrix.resources)) {
      const at = "capabilities.resources." + name;
      if (!isMap(resource?.states) || Object.keys(resource.states).length !== BACKENDS.length ||
          BACKENDS.some(backend => !STATES.has(resource.states[backend])))
        issue("INVALID_BACKEND_STATES", at, "Expected a classification for every declared backend");
      if (!Array.isArray(resource?.evidence) || !resource.evidence.length ||
          resource.evidence.some(id => typeof matrix.evidence[id] !== "string" || !has(matrix.evidence, id)))
        issue("MISSING_BACKEND_EVIDENCE", at, "Referenced evidence missing");
    }
  }
  return issues;
}

function inspectPlan(text, expectedCatalogInputs = []) {
  const issues = [];
  const report = (code, location, detail) => issues.push({ code, location, detail });
  const rows = text.trim().split(/\r?\n/);
  if (rows.shift() !== "JLS_NATIVE_BUILD_V2") return [{ code: "INVALID_PLAN_SCHEMA", location: "plan", detail: "Expected v2" }];
  const decode = token => {
    if (token === "-") return "";
    if (!token || !/^(?:[0-9a-f]{2})+$/i.test(token)) throw new Error("Invalid plan encoding");
    return Buffer.from(token, "hex").toString("utf8");
  };
  const basename = name => String(name).replace(/\\/g, "/").split("/").pop().toLowerCase();
  const forbidden = new Set(["cmake", "cmake.exe", "ninja", "ninja.exe", "jlshell.exe"]);
  let task;
  let buildRoot = "";
  const tasks = [];
  let compilerTasks = 0;
  for (const [index, row] of rows.entries()) {
    const at = "plan:" + (index + 2);
    if (!row.trim()) continue;
    const [tag, ...fields] = row.trim().split(/\s+/);
    try {
      if (tag === "BUILD") {
        buildRoot = decode(fields[0]);
      } else if (tag === "TASK") {
        if (task) throw new Error("Nested task");
        const [rule, command] = fields.map(decode);
        task = { at, rule, command, outputs: [], inputs: [] };
        if (/^CXX_COMPILER(?:_|$)/.test(rule)) {
          compilerTasks++;
          if (!/(?:^|\s)-Werror(?:\s|$)/.test(command))
            report("CXX_WERROR_REQUIRED", at, rule);
          if (/(?:^|\s)(?:-w|-Wno-error(?:=[^\s]+)?)(?:\s|$)/.test(command))
            report("CXX_WARNING_BYPASS", at, rule);
        }
        if (command.startsWith("@jls-native ")) {
          const [, operation, ...args] = command.split(/\s+/);
          const decoded = args.map(decode);
          const tools = operation === "archive" ? decoded.slice(1, 3)
            : ["publish", "exec"].includes(operation) ? decoded.slice(1, 2) : [];
          for (const tool of tools)
            if (tool && forbidden.has(basename(tool))) report("FORBIDDEN_BUILD_TOOL", at, tool);
        } else if (/(^|&&\s*)(?:call\s+)?(?:"(?:(?:[^"]*[\\/])?)(?:cmake|ninja|jlshell)(?:\.exe)?"|(?:[^\s"]*[\\/])?(?:cmake|ninja|jlshell)(?:\.exe)?)(?=\s|$)/i.test(command)) {
          report("FORBIDDEN_BUILD_TOOL", at, rule);
        }
      } else if (tag === "OUT") {
        if (!task) throw new Error("Output outside task");
        task.outputs.push(decode(fields[0]));
        if (basename(decode(fields[0])) === "jlshell.exe")
          report("INDEPENDENT_SHELL_OUTPUT", at, decode(fields[0]));
      } else if (["IN", "DEP", "ORDER"].includes(tag)) {
        if (!task) throw new Error("Dependency outside task");
        task.inputs.push(decode(fields[0]));
      } else if (tag === "END") {
        if (!task?.outputs.length) throw new Error("Task without an output");
        tasks.push(task);
        task = undefined;
      }
    } catch (error) { report("INVALID_PLAN_RECORD", at, error.message); }
  }
  if (task || !compilerTasks) report("INCOMPLETE_NATIVE_PLAN", "plan", "No C++ tasks or unterminated task");
  if (buildRoot) {
    const windows = /^[A-Za-z]:[\\/]|^\\\\/.test(buildRoot);
    const pathImpl = windows ? path.win32 : path.posix;
    const key = name => {
      const resolved = pathImpl.resolve(buildRoot, name);
      return windows ? resolved.toLowerCase() : resolved;
    };
    const producer = new Map();
    for (const step of tasks) for (const output of step.outputs) {
      const out = key(output);
      if (producer.has(out) && producer.get(out) !== step) report("DUPLICATE_PLAN_OUTPUT", step.at, output);
      else producer.set(out, step);
    }
    for (const step of tasks) {
      if (!step.command.includes("generate-library-metadata.js") ||
          !step.outputs.some(output => basename(output) === "native_completion.hpp")) continue;
      const actual = new Set(step.inputs.map(key));
      for (const source of expectedCatalogInputs)
        if (!actual.has(key(source))) report("MISSING_CATALOG_BUILD_INPUT", step.at, source);
    }
    const count = new Map();
    const consumers = new Map(tasks.map(step => [step, []]));
    for (const step of tasks) {
      const dependencies = new Set(step.inputs.map(source => producer.get(key(source))).filter(Boolean));
      count.set(step, dependencies.size);
      for (const source of dependencies) consumers.get(source).push(step);
    }
    const ready = tasks.filter(step => !count.get(step));
    for (let index = 0; index < ready.length; index++) for (const user of consumers.get(ready[index])) {
      count.set(user, count.get(user) - 1);
      if (!count.get(user)) ready.push(user);
    }
    if (ready.length !== tasks.length) {
      const blocked = tasks.find(step => count.get(step));
      report("NATIVE_PLAN_DEPENDENCY_CYCLE", blocked.at, blocked.outputs[0]);
    }
  }
  return issues;
}

function commandIssues(commands) {
  const issues = [];
  for (const context of ["cli", "jlshell"]) {
    const seen = new Set();
    if (!Array.isArray(commands?.[context])) {
      issues.push({ code: "COMMAND_REGISTRY_MISSING", location: context });
      continue;
    }
    for (const row of commands[context]) {
      if (typeof row?.description !== "string" || !row.description.trim() || !Array.isArray(row.aliases)) {
        issues.push({ code: "COMMAND_CONTRACT_INCOMPLETE", location: context, detail: row?.name });
        continue;
      }
      for (const name of [row.name, ...row.aliases]) {
        if (typeof name !== "string" || !name || seen.has(name))
          issues.push({ code: "COMMAND_NAME_CONFLICT", location: context, detail: String(name) });
        seen.add(name);
      }
    }
  }
  return issues;
}

function checkCheckout(root, runtime) {
  const extension = path.join(root, "vscode-extension");
  const { generate, runtimeHeader } = require("./generate-library-metadata");
  const issues = [];
  const check = (file, expected) => {
    if (!fs.existsSync(file) || fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n") !== expected)
      issues.push({ code: "GENERATED_ARTIFACT_STALE", location: path.relative(root, file) });
  };
  const catalog = generate();
  issues.push(...catalogIssues(catalog));
  const { catalogInput, validateAgainstCatalog, inventory, lookupCapability } = require("../language/registry/capability-index");
  const policy = JSON.parse(fs.readFileSync(path.join(root,"docs/phase-1-capability-policies.json"),"utf8"));
  try { validateAgainstCatalog(catalog.capabilityIndex,catalogInput(catalog),catalog.capabilities,policy,{deferCommands:!catalog.commands}); }
  catch(error) { issues.push({code:"CAPABILITY_ARTIFACT_INVALID",location:"capabilityIndex",detail:error.message}); }
  check(path.join(extension, "generated", "library-metadata.json"), JSON.stringify(catalog, null, 2) + "\n");
  check(path.join(root, "src/tooling/language/generated/native_completion.hpp"), runtimeHeader(catalog));
  try { require("./generate-grammar")(catalog, true); }
  catch (error) { issues.push({ code: "GRAMMAR_ARTIFACT_STALE", location: "syntaxes", detail: error.message }); }
  const plan = path.join(root, "jls-native-build.plan");
  if (fs.existsSync(plan)) {
    // Release verification requires the live, refreshed plan. Source-only
    // validation can run without waiting for a running build to release it.
    const inventory = runtime ? catalog.provenance.files.map(file => path.resolve(root, "src", file)) : [];
    issues.push(...inspectPlan(fs.readFileSync(plan, "utf8"), inventory));
  }
  if (runtime) {
    const result = spawnSync(path.resolve(runtime), ["--no-color", "metadata", "--json"], {
      encoding: "utf8", windowsHide: true, timeout: 20000, maxBuffer: 8 * 1024 * 1024,
      env: { ...process.env, JLS_NO_UPDATE_CHECK: "1" },
    });
    try {
      if (result.error || result.status !== 0) throw new Error("Runtime metadata invocation failed");
      const metadata = JSON.parse(result.stdout);
      if (metadata.schemaVersion !== 1 || metadata.sourceHash !== catalog.provenance.sourceHash ||
          JSON.stringify(metadata.catalog?.imports) !== JSON.stringify(catalog.imports))
        issues.push({ code: "RUNTIME_CATALOG_MISMATCH", location: "runtime" });
      issues.push(...commandIssues(metadata.commands));
      if (catalog.capabilityIndex.catalogFormat !== "extended-v1")
        issues.push({code:"CAPABILITY_COMMANDS_NOT_CAPTURED",location:"runtime"});
      const {isDeepStrictEqual} = require("node:util");
      if (!isDeepStrictEqual(metadata.capabilityIndex,catalog.capabilityIndex))
        issues.push({code:"CAPABILITY_RUNTIME_MISMATCH",location:"runtime"});
      // Verify actual identities (including commands) from the native catalog.
      const live = inventory(catalogInput(metadata.catalog,metadata.commands));
      const official = catalog.capabilityIndex.resources;
      const missing = Object.keys(official).filter(id=>!live.has(id));
      const extra = [...live.keys()].filter(id=>!Object.hasOwn(official,id));
      const conflicting = [...live].filter(([id,row])=>official[id]?.alias!==row.alias).map(([id])=>id);
      if (missing.length || extra.length || conflicting.length)
        issues.push({code:"CAPABILITY_LIVE_INVENTORY_MISMATCH",location:"runtime",detail:{missing,extra,conflicting}});
      // Query the actual C++ consumer, not a JS re-evaluation of its response.
      const probes = new Set(["operator/>>","style/fundo","command/cli/metadata","command/jlshell/.metadata"]);
      for (const id of Object.keys(catalog.capabilityIndex.effectiveOverrides)) probes.add(id);
      const requests = [...probes].filter(id=>Object.hasOwn(official,id)).flatMap(resource=>
        catalog.capabilityIndex.backends.map(backend=>({resource,backend})));
      for (let offset=0;offset<requests.length;offset+=64) {
        const batch=requests.slice(offset,offset+64);
        const q=spawnSync(path.resolve(runtime),["--no-color","metadata","--json","--batch"],{
          input:JSON.stringify(batch)+"\n",encoding:"utf8",windowsHide:true,timeout:20000,maxBuffer:8*1024*1024,
          env:{...process.env,JLS_NO_UPDATE_CHECK:"1"}
        });
        if(q.error || q.status!==0) throw new Error("Native capability batch failed at "+offset);
        const answers=JSON.parse(q.stdout);
        if(!Array.isArray(answers) || answers.length!==batch.length)
          throw new Error("Native capability batch returned wrong number of results at "+offset);
        for(const [i,{resource,backend}] of batch.entries())
          if(!isDeepStrictEqual(answers[i],lookupCapability(catalog.capabilityIndex,resource,backend)))
            issues.push({code:"CAPABILITY_NATIVE_LOOKUP_MISMATCH",location:resource+"/"+backend});
      }
    } catch (error) { issues.push({ code: "RUNTIME_CONTRACT_UNAVAILABLE", location: "runtime", detail: error.message }); }
  }
  return issues;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length && !(args.length === 2 && args[0] === "--runtime")) {
    console.error("Usage: node architecture-guard.js [--runtime path/to/jls.exe]");
    process.exitCode = 2;
  } else {
    const issues = checkCheckout(path.resolve(__dirname, "../.."), args[1]);
    if (issues.length) {
      console.error(JSON.stringify({ ok: false, issues }, null, 2));
      process.exitCode = 1;
    } else console.log("PASS: registry, generated artifacts and Native Build guard" + (args.length ? " + runtime" : ""));
  }
}
module.exports = { catalogIssues, inspectPlan, commandIssues, checkCheckout };
