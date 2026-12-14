/* Development-only interface extractor. Never loaded by the extension host.
 * Reads the compiler/runtime, emits public names and contracts, not C++ bodies.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const extension = path.resolve(__dirname, "..");
const sourceRoot = path.resolve(extension, "..", "src");
const output = path.join(extension, "generated", "library-metadata.json");
const files = new Map();
const warnings = [];

function read(relative) {
  const file = relative.replace(/\\/g, "/");
  if (!files.has(file))
    files.set(file, fs.readFileSync(path.join(sourceRoot, file), "utf8"));
  return files.get(file);
}
function implementationFiles(directory) {
  return fs
    .readdirSync(path.join(sourceRoot, directory), { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? implementationFiles(`${directory}/${entry.name}`)
        : entry.name.endsWith(".cpp")
          ? [`${directory}/${entry.name}`]
          : [],
    )
    .sort();
}
function strings(text) {
  return [...text.matchAll(/"((?:\\.|[^"\\])*)"/g)].map((m) => {
    try {
      return JSON.parse(`"${m[1]}"`);
    } catch {
      return m[1];
    }
  });
}
// A token stream and balanced delimiters keep nested lambdas/config objects
// separate. Regexes below only recognize individual public registration forms.
function tokenize(text) {
  const tokens = [];
  const re =
    /\/\*[\s\S]*?\*\/|\/\/[^\r\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_]\w*|\d+(?:\.\d+)?|->|::|==|!=|&&|\|\||[^\s]/g;
  for (const m of text.matchAll(re)) {
    if (m[0].startsWith("//") || m[0].startsWith("/*")) continue;
    tokens.push({ value: m[0], start: m.index, end: m.index + m[0].length });
  }
  const stack = [];
  const pairs = new Map();
  const opening = { "(": ")", "[": "]", "{": "}" };
  tokens.forEach((t, i) => {
    if (Object.hasOwn(opening, t.value)) stack.push(i);
    else if ([")", "]", "}"].includes(t.value)) {
      const j = stack.pop();
      if (j !== undefined && opening[tokens[j].value] === t.value) {
        pairs.set(i, j);
        pairs.set(j, i);
      }
    }
  });
  return { text, tokens, pairs };
}
function slice(stream, from, to) {
  if (from >= to) return "";
  return stream.text.slice(
    stream.tokens[from].start,
    stream.tokens[to - 1].end,
  );
}
function args(stream, open) {
  const close = stream.pairs.get(open);
  if (close === undefined) return [];
  const result = [];
  let start = open + 1;
  for (let i = start; i < close; i++) {
    if (["(", "[", "{"].includes(stream.tokens[i].value) && stream.pairs.has(i))
      i = stream.pairs.get(i);
    else if (stream.tokens[i].value === ",") {
      result.push(slice(stream, start, i));
      start = i + 1;
    }
  }
  result.push(slice(stream, start, close));
  return result;
}
function bodyAfter(stream, index) {
  let i = index;
  while (i < stream.tokens.length && stream.tokens[i].value !== "{") i++;
  return stream.pairs.has(i) ? slice(stream, i + 1, stream.pairs.get(i)) : "";
}
function source(relative, text, offset = 0) {
  return {
    file: `src/${relative}`,
    line: text.slice(0, offset).split(/\r?\n/).length,
  };
}
const valueTypes = {
  NUMBER: "number",
  STRING: "string",
  BOOLEAN: "boolean",
  LISTA: "list",
  OBJECT: "object",
  NATIVE_OBJECT: "native",
  DURATION: "duration",
  BYTES: "ByteBuffer",
  NULL_VALUE: "null",
  VOID: "void",
  FUNCTION: "function",
  MODULE: "module",
};
function typesIn(text) {
  return [...text.matchAll(/ValueType::(\w+)/g)].map(
    (m) => valueTypes[m[1]] || m[1],
  );
}
function publicNode(kind, relative, text, offset) {
  return {
    kind,
    documentation: "Interface pública do runtime JLScript.",
    source: source(relative, text, offset),
  };
}

function legacySignature(body) {
  let min;
  let max;
  const count = body.match(
    /(?:ModuleUtils::quantidade|NativeValidation::count)\([^,]+,\s*(\d+),\s*(\d+)/,
  );
  const exact = body.match(/exigir\([^,]+,\s*(\d+)/);
  const check = body.match(/(?:\w+)\.size\(\)\s*!=\s*(\d+)/);
  if (count) {
    min = +count[1];
    max = +count[2];
  } else if (exact) {
    min = +exact[1];
    max = min;
  } else if (check) {
    min = +check[1];
    max = min;
  } else if (/if\s*\(\s*!\w+\.empty\(\)\s*\)\s*(?:\{\s*)?throw/.test(body)) {
    min = 0;
    max = 0;
  }
  const params = Array.from({ length: max || 0 }, (_, i) => ({
    name: `arg${i + 1}`,
    optional: i >= (min || 0),
    inferredName: true,
  }));
  for (const m of body.matchAll(
    /(?:const\s+)?(?:std::string|auto|double|Value|int)\s+(\w+)\s*=\s*(?:ModuleUtils::(texto|numero)\([^,]+,\s*(\d+)|(?:a|args|arguments|argumentos)\s*\[\s*(\d+)\s*\])/g,
  )) {
    const i = +(m[3] ?? m[4]);
    if (params[i]) {
      params[i].name = m[1];
      delete params[i].inferredName;
      if (m[2]) params[i].type = m[2] === "texto" ? "string" : "number";
    }
  }
  return {
    ...(max !== undefined
      ? { parameters: params, minArgs: min, maxArgs: max }
      : { signatureKnown: false }),
  };
}
function resolveLambda(stream, expression = "", before) {
  if (/^\s*\[/.test(expression)) return expression;
  if (/^\w+$/.test(expression.trim())) {
    const name = expression.trim();
    const re = new RegExp(`(?:const\\s+)?auto\\s+${name}\\s*=`, "g");
    const matches = [...stream.text.slice(0, before).matchAll(re)];
    if (matches.length) {
      const index = stream.tokens.findIndex(
        (t) => t.start >= matches.at(-1).index + matches.at(-1)[0].length,
      );
      return bodyAfter(stream, index);
    }
  }
  return expression;
}
function inferReturn(body, helpers = new Map(), seen = new Set()) {
  const native = body.match(/make_shared\s*<\s*(\w+)\s*>/);
  if (native && /Value::fromNative/.test(body)) return native[1];
  const factories = [...body.matchAll(/return\s+([A-Za-z_]\w*)\s*\(/g)];
  for (const m of factories) {
    if (seen.has(m[1]) || !helpers.has(m[1])) continue;
    seen.add(m[1]);
    const result = inferReturn(helpers.get(m[1]), helpers, seen);
    if (result) return result;
  }
  const converted = [
    ...body.matchAll(
      /return\s+Value::(fromString|fromNumber|fromBoolean|fromOwnedLista|fromLista|fromOwnedObject|fromObject|fromBytes|null|semRetorno)\s*\(/g,
    ),
  ].map(
    (m) =>
      ({
        fromString: "string",
        fromNumber: "number",
        fromBoolean: "boolean",
        fromLista: "list",
        fromOwnedLista: "list",
        fromObject: "object",
        fromOwnedObject: "object",
        fromBytes: "ByteBuffer",
        null: "null",
        semRetorno: "void",
      })[m[1]],
  );
  return converted.length && converted.every((t) => t === converted[0])
    ? converted[0]
    : undefined;
}
function collectHelpers(stream) {
  const result = new Map();
  const ts = stream.tokens;
  for (let i = 1; i < ts.length - 2; i++) {
    if (ts[i + 1].value !== "(" || !/^[A-Za-z_]\w*$/.test(ts[i].value))
      continue;
    if (["if", "for", "while", "switch", "catch"].includes(ts[i].value))
      continue;
    const end = stream.pairs.get(i + 1);
    let next = end === undefined ? undefined : end + 1;
    while (
      next !== undefined &&
      ["const", "noexcept", "override", "final", "&"].includes(ts[next]?.value)
    )
      next++;
    if (
      next !== undefined &&
      ts[next]?.value === "{" &&
      ts[i - 1].value !== "return"
    )
      result.set(ts[i].value, bodyAfter(stream, next));
  }
  for (const m of stream.text.matchAll(/(?:const\s+)?auto\s+(\w+)\s*=\s*\[/g)) {
    const index = stream.tokens.findIndex(
      (t) => t.start >= m.index + m[0].length - 1,
    );
    result.set(m[1], bodyAfter(stream, index));
  }
  return result;
}
function helperSignature(body, helpers, seen = new Set()) {
  const direct = legacySignature(body);
  if (direct.parameters) return direct;
  for (const match of body.matchAll(
    /\b([A-Za-z_]\w*)\s*\([^;]*?\b(?:a|args|arguments|argumentos)\b/g,
  )) {
    if (seen.has(match[1]) || !helpers.has(match[1])) continue;
    seen.add(match[1]);
    const signature = helperSignature(helpers.get(match[1]), helpers, seen);
    if (signature.parameters) return signature;
  }
  return direct;
}
function enclosingFor(stream, position) {
  const ts = stream.tokens;
  for (let i = position - 1; i >= 0; i--) {
    if (ts[i].value === "for" && ts[i + 1]?.value === "(") {
      const end = stream.pairs.get(i + 1);
      if (end !== undefined && (end >= position || position - end < 220))
        return slice(stream, i + 2, end);
    }
    if (ts[i].value === "return" && position - i > 10) break;
  }
  return "";
}
function specNode(stream, spec, before, relative, offset, loop) {
  const prefix = stream.text.slice(0, before);
  const re = new RegExp(`FunctionSpec\\s+${spec}\\s*;`, "g");
  const declaration = [...prefix.matchAll(re)].at(-1);
  if (!declaration) return [];
  const text = prefix.slice(declaration.index);
  const nameExpr =
    text.match(new RegExp(`${spec}\\.name\\s*=\\s*([^;]+)`))?.[1] || "";
  let names = strings(nameExpr);
  if (!names.length && /\.first/.test(nameExpr))
    names = [...loop.matchAll(/\{\s*"([^"]+)"\s*,/g)].map((m) => m[1]);
  let aliases = strings(
    text.match(new RegExp(`${spec}\\.aliases\\s*=\\s*\\{([^}]+)`))?.[1] || "",
  );
  if (/\.first/.test(nameExpr)) {
    const pairs = [...loop.matchAll(/\{\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\}/g)];
    aliases = pairs.map(m => m[2]);
  }
  const parametersExpr =
    text.match(new RegExp(`${spec}\\.parameters\\s*=\\s*\\{([^;]+)`))?.[1] ||
    "";
  const parameters = [];
  for (const m of parametersExpr.matchAll(
    /ParameterSpec\("([^"]+)"(?:\s*,\s*\{([^}]+)\})?\)/g,
  ))
    parameters.push({
      name: m[1],
      optional: false,
      ...(m[2] ? { type: typesIn(m[2]).join("|") } : {}),
    });
  if (!parameters.length) {
    for (const varName of parametersExpr
      .replace(/[{}]/g, "")
      .split(",")
      .map((x) => x.trim())
      .filter((x) => /^\w+$/.test(x))) {
      const p = text.match(
        new RegExp(
          `ParameterSpec\\s+${varName}\\s*\\(\\s*"([^"]+)"(?:\\s*,\\s*\\{([^}]+)\\})?`,
        ),
      );
      if (p)
        parameters.push({
          name: p[1],
          optional: new RegExp(`${varName}\\.optional\\(`).test(text),
          ...(p[2] ? { type: typesIn(p[2]).join("|") } : {}),
        });
    }
  }
  parameters.forEach((p, i) => {
    const a = text.match(
      new RegExp(`${spec}\\.parameters\\[${i}\\]\\.aliases\\s*=\\s*\\{([^}]+)`),
    );
    if (a) p.aliases = strings(a[1]);
    p.optional ||= new RegExp(
      `${spec}\\.parameters\\[${i}\\]\\.optional\\(`,
    ).test(text);
  });
  const returns = typesIn(
    text.match(
      new RegExp(`${spec}\\.returns\\.types\\s*=\\s*\\{([^}]+)`),
    )?.[1] || "",
  );
  const documentation = strings(
    text.match(new RegExp(`${spec}\\.documentation\\s*=\\s*([^;]+)`))?.[1] ||
      "",
  )[0];
  return [...new Set([...names, ...aliases])].map((name) => [
    name,
    {
      ...publicNode("method", relative, stream.text, offset),
      parameters: parameters.map(parameter => ({...parameter})),
      minArgs: parameters.filter((p) => !p.optional).length,
      maxArgs: parameters.length,
      acceptsNamed: true,
      ...(names.length && !names.includes(name) ? { aliasOf: names[aliases.indexOf(name)] || names[0] } : {}),
      ...(returns.length ? { returnType: returns.join("|") } : {}),
      ...(documentation ? { documentation } : {}),
    },
  ]);
}

// Native objects can bind a shared FunctionSpec factory instead of registering
// separate callbacks per alias. Read each literal dispatch branch from that
// factory so the editor has the same parameter names as the runtime.
function nativeFactorySpecs(body, relative, text) {
  const declaration = body.match(/FunctionSpec\s+(\w+)\s*;/);
  if (!declaration) return [];
  const spec = declaration[1],
    stream = tokenize(body),
    result = [];
  for (let i = 0; i < stream.tokens.length; i++) {
    if (stream.tokens[i].value !== "if" || stream.tokens[i + 1]?.value !== "(")
      continue;
    const close = stream.pairs.get(i + 1);
    if (close === undefined || stream.tokens[close + 1]?.value !== "{")
      continue;
    const condition = slice(stream, i + 2, close);
    const names = [
      ...condition.matchAll(/\b(?:nome|name|method)\s*==\s*"([^"]+)"/g),
    ].map((m) => m[1]);
    const branch = bodyAfter(stream, close + 1);
    if (!names.length || !new RegExp(`${spec}\\.parameters\\s*=`).test(branch))
      continue;
    for (const name of names) {
      const fragment = `FunctionSpec ${spec}; ${spec}.name = ${JSON.stringify(name)}; ${branch}`;
      const parsed = specNode(
        tokenize(fragment),
        spec,
        fragment.length,
        relative,
        0,
        "",
      )[0]?.[1];
      if (!parsed) continue;
      const offset = Math.max(0, text.indexOf(body)) + stream.tokens[i].start;
      result.push([
        name,
        {
          ...parsed,
          source: source(relative, text, offset),
          signatureKnown: true,
        },
      ]);
    }
  }
  return result;
}

function extractModule(relative, externalModules = {}) {
  const text = read(relative);
  const stream = tokenize(text);
  const helpers = collectHelpers(stream);
  const modules = new Map(Object.entries(externalModules));
  const objectTypes = {};
  for (const m of text.matchAll(
    /(?:auto\s*\*|Module\s*\*)\s*(\w+)\s*=\s*new\s+Module\("([^"]+)"\)/g,
  ))
    modules.set(m[1], {
      ...publicNode("module", relative, text, m.index),
      children: {},
      runtimeName: m[2],
    });
  // Owned namespaces keep the same public contract as legacy raw factories.
  for (const m of text.matchAll(/auto\s+(\w+)\s*=\s*std::make_unique\s*<\s*Module\s*>\s*\(\s*"([^"]+)"\s*\)/g))
    modules.set(m[1], {...publicNode("module", relative, text, m.index), children: {}, runtimeName: m[2]});
  for (const m of text.matchAll(/auto\s*\*\s*(\w+)\s*=\s*(\w+)\.get\s*\(\s*\)/g))
    if (modules.has(m[2])) modules.set(m[1], modules.get(m[2]));
  const ts = stream.tokens;
  const aliases = [];
  for (let i = 0; i < ts.length - 3; i++) {
    const owner = modules.get(ts[i].value);
    if (
      !owner ||
      !["->", "."].includes(ts[i + 1].value) ||
      ts[i + 3].value !== "("
    )
      continue;
    const method = ts[i + 2].value;
    const callArgs = args(stream, i + 3);
    if (
      ![
        "definirNativo",
        "definirNativoNomeado",
        "definirAliasNativo",
        "definir",
        "definirSubmodulo",
      ].includes(method)
    )
      continue;
    const names = strings(callArgs[0] || "");
    const loop = enclosingFor(stream, i);
    if (method === "definirAliasNativo") {
      if (names.length)
        aliases.push([owner, names[0], strings(callArgs[1] || "")[0]]);
      else
        for (const m of loop.matchAll(/\{\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\}/g))
          aliases.push([owner, m[1], m[2]]);
      continue;
    }
    if (method === "definir" || method === "definirSubmodulo") {
      const child = (callArgs[1] || "").match(method === "definir" ? /Value::fromModule\((\w+)\)/ : /std::move\((\w+)\)/);
      for (const name of names) {
        if (child && modules.has(child[1])) {
          const node = modules.get(child[1]);
          // Module supports both a callable and a namespace of the same name.
          owner.children[name] = {
            ...node,
            ...owner.children[name],
            children: node.children,
          };
        } else
          owner.children[name] = {
            ...publicNode("constant", relative, text, ts[i].start),
            valueType:
              inferReturn(`return ${callArgs[1]};`, helpers) || "unknown",
          };
      }
      continue;
    }
    const body = resolveLambda(stream, callArgs.at(-1), ts[i].start);
    const spec = callArgs[0]?.match(/std::move\((\w+)\)/)?.[1]
      || (/^\w+$/.test(callArgs[0]?.trim()) && new RegExp(`FunctionSpec\\s+${callArgs[0].trim()}\\s*;`).test(text) ? callArgs[0].trim() : null);
    let entries;
    if (spec)
      entries = specNode(
        stream,
        spec,
        ts[i].start,
        relative,
        ts[i].start,
        loop,
      );
    else {
      const concrete = names.length
        ? names
        : strings(loop).filter((name) => /^[A-Za-z_]\w*$/.test(name));
      entries = concrete.map((name) => [
        name,
        {
          ...publicNode("method", relative, text, ts[i].start),
          ...helperSignature(body, helpers),
        },
      ]);
      if (method === "definirNativoNomeado")
        for (const [, node] of entries) {
          node.parameters = strings(callArgs[1]).map((name) => ({
            name,
            optional: false,
          }));
          node.acceptsNamed = true;
        }
    }
    for (const [name, node] of entries) {
      const returnType = inferReturn(body, helpers);
      if (returnType && (!node.returnType || node.returnType === "native"))
        node.returnType = returnType;
      const object = body.match(/return\s+Value::from(?:Owned)?Object\((\w+)\)/)?.[1];
      if (object) {
        const shape = {
          kind: "type",
          children: {},
          documentation: `Objeto retornado por ${owner.runtimeName}.${name}.`,
        };
        const propertyPattern = new RegExp(
          `${object}->definir\\("([^\"]+)"\\s*,\\s*([^;]+);`,
          "g",
        );
        for (const field of body.matchAll(propertyPattern))
          shape.children[field[1]] = {
            ...publicNode("property", relative, text, ts[i].start),
            valueType: inferReturn(`return ${field[2]}`) || "unknown",
          };
        if (Object.keys(shape.children).length) {
          const typeName = `${owner.runtimeName}.${name}.Result`;
          objectTypes[typeName] = shape;
          node.returnType = typeName;
        }
      }
      if (relative === "runtime/math/native_math.cpp") {
        for (const [index,parameter] of (node.parameters || []).entries()) {
          const arg = `a\\[${index}\\]`;
          const numeric = new RegExp(`numero\\(\\s*${arg}\\s*\\)`).test(body);
          const list = new RegExp(`(?:numeros|matriz)\\(\\s*${arg}\\s*\\)`).test(body);
          parameter.type = numeric && list ? "number|list" : numeric ? "number" : list ? "list" : "any";
          parameter.name = index === 0 ? "entrada" : `valor${index+1}`;
        }
        if (name === "vetor") {
          node.parameters=[{name:"valores",type:"any",optional:true}];node.variadic=true;node.minArgs=0;node.maxArgs=65536;node.returnType="list";
        }
      }
      if (name === "__call") owner.call = node;
      else owner.children[name] = { ...owner.children[name], ...node };
    }
  }
  for (const [owner, alias, target] of aliases) {
    const targetNode = target === "__call" ? owner.call : owner.children[target];
    if (!targetNode)
      warnings.push(
        `${relative}: alias ${alias} -> ${target} sem contrato extraído`,
      );
    else owner.children[alias] = { ...targetNode, aliasOf: target };
  }
  // Watch registers its public functions through a helper taking both names.
  for (const m of text.matchAll(/adicionar\((\w+),\s*"([^"]+)",\s*"([^"]+)"/g))
    if (modules.has(m[1]))
      for (const name of [m[2], m[3]])
        modules.get(m[1]).children[name] = {
          ...publicNode("method", relative, text, m.index),
          parameters: [
            { name: "consulta", optional: false, type: "string|object" },
          ],
          minArgs: 1,
          maxArgs: 1,
          returnType: "object",
        };
  const rootReturn = [...text.matchAll(/return\s+(\w+)(?:\.release\s*\(\s*\))?\s*;/g)]
    .filter((m) => modules.has(m[1]))
    .at(-1);
  const root = rootReturn
    ? modules.get(rootReturn[1])
    : Object.values(externalModules)[0];
  if (!root) throw new Error(`Module root not found: ${relative}`);
  return { root, modules, helpers, objectTypes };
}

function factoryContract(
  relative,
  factory,
  name,
  alias,
  extra = null,
  offset = 0,
) {
  const text = read(relative),
    body = collectHelpers(tokenize(text)).get(factory);
  if (!body)
    throw new Error(`FunctionSpec factory not found: ${relative}:${factory}`);
  const spec = body.match(/FunctionSpec\s+(\w+)\s*;/)?.[1];
  if (!spec)
    throw new Error(
      `FunctionSpec declaration not found: ${relative}:${factory}`,
    );
  let definition = body
    .replace(
      new RegExp(`${spec}\\.name\\s*=\\s*name;`),
      `${spec}.name = ${JSON.stringify(name)};`,
    )
    .replace(
      new RegExp(`${spec}\\.aliases\\s*=\\s*\\{\\s*alias\\s*\\}`),
      `${spec}.aliases = {${JSON.stringify(alias)}}`,
    );
  const node = specNode(
    tokenize(definition),
    spec,
    definition.length,
    relative,
    0,
    "",
  )[0]?.[1];
  if (!node)
    throw new Error(
      `FunctionSpec could not be extracted: ${relative}:${factory}`,
    );
  // The optional parameter comes from the factory's actual ParameterSpec, not
  // a second list of method names or a guessed legacy signature.
  if (extra) {
    if (
      !/ParameterSpec\s+parameter\(extraName,\s*\{\s*ValueType::STRING\s*\}\)/.test(
        body,
      ) ||
      !/parameter\.optional\(/.test(body)
    )
      throw new Error(`Unsupported factory extension: ${relative}:${factory}`);
    node.parameters.push({
      name: extra.name,
      aliases: [extra.alias],
      type: "string",
      optional: true,
    });
    node.maxArgs = node.parameters.length;
  }
  return {
    ...node,
    source: source(relative, text, offset),
    signatureKnown: true,
  };
}

function extractWhatsAppHelpers(root, client) {
  const linkFile = "std/whatsapp/whatsapp_link.cpp",
    linkText = read(linkFile);
  // This file registers FunctionSpecs through linkSpec; extract those before aliases.
  for (const call of linkText.matchAll(/linkSpec\("([^"]+)",\s*"([^"]+)"\)/g)) {
    const node = factoryContract(
      linkFile,
      "linkSpec",
      call[1],
      call[2],
      null,
      call.index,
    );
    const local = linkText
      .slice(0, call.index)
      .match(/auto\s+(\w+)\s*=\s*$/)?.[1];
    const doc =
      local &&
      linkText
        .slice(call.index)
        .match(new RegExp(`${local}\\.documentation\\s*=\\s*"([^"]+)"`));
    if (doc) node.documentation = doc[1];
    for (const name of [call[1], call[2]]) root.children[name] = { ...node };
  }
  // Resolve explicit aliases after their helper-based contracts are complete.
  for (const match of linkText.matchAll(
    /definirAliasNativo\("([^"]+)",\s*"([^"]+)"\)/g,
  )) {
    const original = root.children[match[2]];
    if (!original)
      throw new Error(`Unknown WhatsApp alias target: ${match[2]}`);
    root.children[match[1]] = {
      ...original,
      aliasOf: match[2],
      source: source(linkFile, linkText, match.index),
    };
  }
  const message = client.children.message;
  if (!message) throw new Error("WhatsApp message namespace missing");
  const mediaFile = "std/whatsapp/whatsapp_media.cpp",
    mediaText = read(mediaFile);
  extractModule(mediaFile, { client, messages: message });
  const table = mediaText.match(
    /const\s+Registration\s+registrations\[\]\s*=\s*\{([\s\S]*?)\};/,
  )?.[1];
  if (!table) throw new Error("WhatsApp media registrations missing");
  const optionalNames = mediaText.match(
    /document\s*\?\s*"([^"]+)"\s*:\s*"([^"]+)"\s*,\s*document\s*\?\s*"([^"]+)"\s*:\s*"([^"]+)"/,
  );
  if (!optionalNames)
    throw new Error("WhatsApp media optional argument contract missing");
  for (const row of table.matchAll(
    /\{\s*"([^"]+)",\s*"([^"]+)",\s*"([^"]+)",\s*(true|false)\s*\}/g,
  )) {
    const document = row[3] === "document";
    const extra =
      row[4] === "true"
        ? {
            name: optionalNames[document ? 1 : 2],
            alias: optionalNames[document ? 3 : 4],
          }
        : null;
    const offset = mediaText.indexOf(table) + row.index;
    const node = factoryContract(
      mediaFile,
      "mediaMessageSpec",
      row[1],
      row[2],
      extra,
      offset,
    );
    for (const name of [row[1], row[2]]) message.children[name] = { ...node };
  }
}

function extractTypes(relative, types) {
  const text = read(relative);
  const stream = tokenize(text);
  const ts = stream.tokens;
  let enclosingClass;
  for (let i = 0; i < ts.length; i++) {
    if (ts[i].value === "class" && ts[i + 1]) enclosingClass = ts[i + 1].value;
    if (
      !["possuiMetodo", "possuiPropriedade"].includes(ts[i].value) ||
      ts[i + 1]?.value !== "("
    )
      continue;
    const owner = ts[i - 1]?.value === "::" ? ts[i - 2]?.value : enclosingClass;
    const close = stream.pairs.get(i + 1);
    if (!owner || close === undefined || ts[close + 1]?.value === ";") continue;
    const body = bodyAfter(stream, close + 1);
    const names = [...body.matchAll(/\b(?:nome|name)\s*==\s*"([^"]+)"/g)].map(
      (m) => m[1],
    );
    for (const list of body.matchAll(
      /(?:unordered_set|vector)\s*<\s*std::string\s*>\s+\w+\s*(?:=\s*)?\{([^}]+)\}/g,
    ))
      names.push(...strings(list[1]));
    if (!names.length) continue;
    const type = (types[owner] ||= {
      kind: "type",
      children: {},
      documentation: `Objeto público ${owner} do runtime JLScript.`,
    });
    for (const name of names)
      type.children[name] = {
        ...publicNode(
          ts[i].value === "possuiMetodo" ? "method" : "property",
          relative,
          text,
          ts[i].start,
        ),
        ...(ts[i].value === "possuiMetodo" ? { signatureKnown: false } : {}),
      };
  }
  const helpers = collectHelpers(stream);
  for (let i = 0; i < ts.length; i++) {
    if (ts[i].value === "class" && ts[i + 1]) enclosingClass = ts[i + 1].value;
    if (
      !["executarMetodo", "executarMetodoNomeado", "obterPropriedade"].includes(
        ts[i].value,
      ) ||
      ts[i + 1]?.value !== "("
    )
      continue;
    const owner = ts[i - 1]?.value === "::" ? ts[i - 2]?.value : enclosingClass;
    const close = stream.pairs.get(i + 1);
    if (
      !owner ||
      !types[owner] ||
      close === undefined ||
      ts[close + 1]?.value === ";"
    )
      continue;
    let open = close + 1;
    while (open < ts.length && ts[open].value !== "{") open++;
    const end = stream.pairs.get(open);
    if (end === undefined) continue;
    const functionBody = slice(stream, open + 1, end);
    if (ts[i].value === "executarMetodoNomeado") {
      for (const call of functionBody.matchAll(
        /\b(\w+)\(\s*(?:nome|name|method)\s*\)\.bind\(/g,
      )) {
        const body = helpers.get(call[1]);
        if (!body) continue;
        for (const [name, signature] of nativeFactorySpecs(
          body,
          relative,
          text,
        ))
          if (types[owner].children[name])
            Object.assign(types[owner].children[name], signature);
      }
    }
    const firstMethodBranch = functionBody.search(
      /if\s*\([^)]*\b(?:nome|name|method)\s*==/,
    );
    const commonSignature = legacySignature(
      firstMethodBranch < 0 ? "" : functionBody.slice(0, firstMethodBranch),
    );
    if (commonSignature.parameters && ts[i].value !== "obterPropriedade")
      for (const node of Object.values(types[owner].children))
        if (node.kind === "method")
          Object.assign(node, commonSignature, { signatureKnown: true });
    for (let j = open + 1; j < end; j++) {
      if (ts[j].value !== "if" || ts[j + 1]?.value !== "(") continue;
      const conditionEnd = stream.pairs.get(j + 1);
      if (conditionEnd === undefined) continue;
      const condition = slice(stream, j + 2, conditionEnd);
      const names = [
        ...condition.matchAll(/\b(?:nome|name|method)\s*==\s*"([^"]+)"/g),
      ].map((m) => m[1]);
      if (!names.length) continue;
      let branch;
      if (ts[conditionEnd + 1]?.value === "{")
        branch = bodyAfter(stream, conditionEnd + 1);
      else {
        let k = conditionEnd + 1;
        while (k < end && ts[k].value !== ";") {
          if (["(", "[", "{"].includes(ts[k].value) && stream.pairs.has(k))
            k = stream.pairs.get(k);
          k++;
        }
        branch = slice(stream, conditionEnd + 1, k);
      }
      let signature = helperSignature(branch, helpers);
      if (!signature.parameters) {
        const helper = branch.match(
          /return\s+(\w+)\((?:a|args|arguments|argumentos)(?:\s*,|\))/,
        )?.[1];
        if (helper && helpers.has(helper))
          signature = legacySignature(helpers.get(helper));
      }
      const zero =
        /(?:args|arguments|argumentos|a)\.empty\(\)/.test(condition) ||
        /(?:args|arguments|argumentos|a)\.size\(\)\s*==\s*0/.test(condition);
      if (zero)
        signature = {
          parameters: [],
          minArgs: 0,
          maxArgs: 0,
          signatureKnown: true,
        };
      let returnType = inferReturn(branch, helpers);
      if (/return\s+Value::fromNative\(shared_from_this\(\)\)/.test(branch))
        returnType = owner;
      for (const name of names)
        if (types[owner].children[name])
          Object.assign(
            types[owner].children[name],
            ts[i].value === "obterPropriedade"
              ? returnType
                ? { valueType: returnType }
                : {}
              : signature.parameters
                ? { ...signature, signatureKnown: true }
                : {},
            returnType ? { returnType } : {},
          );
    }
  }
}

function generate() {
  warnings.length = 0;
  const metadata = {
    version: 1,
    imports: [],
    roots: {},
    builtins: {},
    keywords: {},
    types: {},
    globals: [],
    globalRoots: {},
    deprecatedModules: {},
    provenance: {
      algorithm: "public-cpp-registrations-v1",
      sourceHash: "",
      files: [],
      warnings,
    },
  };
  const official = read("runtime/modules/official_modules.cpp");
  const packageContracts = "tooling/package/module_methods.def";
  const packageSource = read(packageContracts);
  const packageChildren = {};
  for (const row of packageSource.matchAll(/^JLS_MODULE_METHOD\(\w+, "([^"]+)", "([^"]+)", \w+, "([^"]+)", "([^"]*)", "([^"]+)"\)/gm)) {
    const [, pt, en, returnType, names, documentation] = row;
    const parameters = names ? names.split(",").map((name) => ({name, type: "string", optional: false})) : [];
    const method = {...publicNode("function", packageContracts, packageSource, row.index),
      signatureKnown: true, minArgs: parameters.length, maxArgs: parameters.length,
      parameters, returnType, documentation};
    packageChildren[pt] = method;
    packageChildren[en] = {...method, aliasOf: pt};
  }
  metadata.imports.push("module");
  metadata.roots.module = {kind: "module", children: packageChildren};
  const registrations = [
    ...official.matchAll(/\{\s*"([^"]+)"\s*,\s*(\w+)::criar\s*\}/g),
  ].map((m) => ({
    name: m[1],
    className: m[2],
    aliases: [],
    importable: true,
  }));
  const registrationStream = tokenize(official);
  for (let i = 0; i < registrationStream.tokens.length - 1; i++) {
    if (
      registrationStream.tokens[i].value !== "registrar" ||
      registrationStream.tokens[i + 1].value !== "("
    )
      continue;
    const values = args(registrationStream, i + 1);
    const className = values[2]?.match(/(\w+)::criar/)?.[1];
    if (className)
      registrations.push({
        name: strings(values[0])[0],
        className,
        aliases: strings(values[1]),
        importable: values[3]?.trim() !== "false",
      });
  }
  const includeMap = new Map(
    [
      ...official.matchAll(
        /#include\s+"(?:\.\.\/)*((?:std|runtime\/files)\/[^\"]+)_module\.hpp"/g,
      ),
    ].map((m) => [
      path.basename(m[1]).replace(/_/g, "").toLowerCase(),
      `${m[1]}_module.cpp`,
    ]),
  );
  for (const reg of registrations) {
    const key = reg.className.replace(/Module$/, "").toLowerCase();
    const relative = includeMap.get(key);
    if (!relative)
      throw new Error(`No source interface for ${reg.name} (${reg.className})`);
    const extracted = extractModule(relative);
    if (reg.name === "calc") {
      // The facade registers the existing mathematical service into its own
      // Module. Extract contracts from that same Core registration, not a copy.
      extractModule("runtime/math/native_math.cpp", {math: extracted.root});
    }
    if (reg.name === "ia" || reg.name === "audio") {
      const file = reg.name === "ia" ? "std/ia/ia_methods.def" : "std/audio/audio_methods.def";
      const definitions = read(file);
      const types = {IA:"IaSession", IA_DENSE:"IaDenseModel", IA_TENSOR:"IaTensor", AUDIO:"WavAudio"};
      const rows = definitions.matchAll(/^(IA(?:_DENSE|_TENSOR)?|AUDIO)_METHOD\(\w+, "([^"]+)", "([^"]+)", (\d+), (\d+), "([^"]+)", "([^"]*)", "([^"]+)"\)/gm);
      for (const row of rows) {
        const [, tag, pt, en, min, max, returnType, parameter, description] = row;
        const owner = extracted.objectTypes[types[tag]] ||= {kind: "type", children: {}};
        const method = {...publicNode("method", file, definitions, row.index),
          minArgs: Number(min), maxArgs: Number(max), returnType, documentation: description, signatureKnown: true,
          parameters: parameter ? (tag==="AUDIO" ? [parameter] : parameter.split(",")).map((name,index) =>
            ({name, optional:index>=Number(min)})) : []};
        if (reg.name === "audio" && returnType === "null") {
          method.pipelineReturnsReceiver = true;
          method.pipelineRequires = ["fl"];
        }
        owner.children[pt] = method;
        if (pt !== en) owner.children[en] = {...method, aliasOf: pt};
      }
      if (reg.name === "ia") {
        for (const name of ["criar", "create", "sessao", "session"])
          extracted.root.children[name].returnType = "IaSession";
        const dense = extracted.root.children.denso;
        Object.assign(dense,{returnType:"IaDenseModel", minArgs:2, maxArgs:3, signatureKnown:true,
          parameters:[{name:"entradas",type:"number",optional:false},{name:"ocultas",type:"number",optional:false},
            {name:"seed",type:"number",optional:true}],
          documentation:"Cria rede densa CPU com inicializacao deterministica."});
        extracted.root.children.dense={...dense,aliasOf:"denso"};
        const tensor = extracted.root.children.tensor;
        Object.assign(tensor,{returnType:"IaTensor", minArgs:2, maxArgs:2, signatureKnown:true,
          parameters:[{name:"forma",type:"list",optional:false},{name:"dados",type:"list",optional:false}],
          documentation:"Cria tensor CPU finito de ordem zero, um ou dois."});

      }
    }
    Object.assign(metadata.types, extracted.objectTypes);
    metadata.roots[reg.name] = extracted.root;
    for (const alias of reg.aliases)
      metadata.roots[alias] = { ...extracted.root, aliasOf: reg.name };
    if (reg.importable) metadata.imports.push(reg.name, ...reg.aliases);
    if (reg.name === "time") {
      const text = read(relative);
      for (const match of text.matchAll(/nowSpec\("([^"]+)"\)/g))
        extracted.root.children[match[1]] = factoryContract(
          relative,
          "nowSpec",
          match[1],
          null,
          null,
          match.index,
        );
    }
    if (reg.name === "whatsapp") {
      const client = [...extracted.modules.values()].find(
        (node) => node.runtimeName === "whatsapp.client",
      );
      if (client) {
        extractWhatsAppHelpers(extracted.root, client);
        metadata.types.WhatsAppClient = { ...client, kind: "type" };
        for (const name of [
          "criar",
          "create",
          "configurar",
          "configure",
          "conectar",
          "connect",
          "adicionar",
          "add",
          "selecionar",
          "select",
          "atual",
          "current",
        ])
          extracted.root.children[name].returnType = "WhatsAppClient";
      }
    }
  }
  const walk = (dir) =>
    fs
      .readdirSync(path.join(sourceRoot, dir), { withFileTypes: true })
      .flatMap((entry) =>
        entry.isDirectory()
          ? walk(`${dir}/${entry.name}`)
          : /\.(?:cpp|hpp)$/.test(entry.name)
            ? [`${dir}/${entry.name}`]
            : [],
      );
  for (const relative of [
    ...walk("std"),
    ...walk("network/http/server"),
    ...walk("runtime/time"),
    "runtime/core/byte_buffer.cpp",
  ])
    if (/possuiMetodo|possuiPropriedade/.test(read(relative)))
      extractTypes(relative, metadata.types);
  // Explicit overload contracts must follow generic native type extraction.
  {
        for (const name of ["equalizar","equalize"]) {
          const implementation = "std/audio/wav_audio.cpp";
          const source = read(implementation);
          const offset = source.indexOf('if (nome == "equalizar" || nome == "equalize")', source.indexOf('Value WavAudio::executarMetodo('));
          if (offset < 0) throw new Error("Missing WavAudio equalizer implementation");
          const method = metadata.types.WavAudio.children[name] = {
            ...metadata.types.WavAudio.children[name],
            ...publicNode("method", implementation, source, offset),
            returnType: "null", signatureKnown: true,
            documentation: "Equaliza por lista de bandas ou frequência e ganho.",
            ...(name === "equalize" ? {aliasOf: "equalizar"} : {})
          };
          Object.assign(method,{minArgs:1,maxArgs:2,pipelineRequires:["fl"],pipelineReturnsReceiver:true,
            parameters:[{name:"frequenciaOuBandas"},{name:"ganho",optional:true,type:"number"}]});
        }
  }
  {
      for (const type of ["FlProject","FlPattern"]) {
        for (const name of ["render","renderizar"]) {
          Object.assign(metadata.types[type].children[name], {returnType:"WavAudio",requires:["audio"]});
        }
      }
      for (const name of ["play","tocar"]) metadata.types.FlProject.children[name].requires = ["audio"];
      for (const name of ["add","adicionar","pattern"]) metadata.types.FlProject.children[name].returnType = "FlPattern";
      for (const name of ["note","nota"]) metadata.types.FlPattern.children[name].returnType = "FlNote";
    }
  const keywordSource = read("frontend/lexer/keywords.cpp");
  for (const m of keywordSource.matchAll(
    /\{\s*"([^"]+)"\s*,\s*TokenType::(\w+)\s*\}/g,
  ))
    metadata.keywords[m[1]] = {
      kind: "keyword",
      token: m[2],
      source: source("frontend/lexer/keywords.cpp", keywordSource, m.index),
    };
  const lexerOperators = read("frontend/lexer/operators.cpp");
  const operatorTokens = {};
  const delimiters = {};
  for (const match of lexerOperators.matchAll(
    /return\s+Token\(\s*TokenType::(\w+)\s*,\s*"([^"]+)"\s*,/g,
  )) {
    const [, token, lexeme] = match;
    const node = { token };
    if (/^(?:PARENTESE|CHAVE|COLCHETE|VIRGULA|PONTO|DOIS_PONTOS|HASH)/.test(token))
      delimiters[lexeme] = node;
    else
      operatorTokens[lexeme] = node;
  }
  for (const [lexeme, entry] of Object.entries(metadata.keywords))
    if (Object.values(operatorTokens).some(node => node.token === entry.token))
      operatorTokens[lexeme] = { token: entry.token, word: true };
  if (operatorTokens[">>"]?.token !== "PIPELINE" || operatorTokens["<<<"]?.token !== "SHIFT_LEFT")
    throw new Error("Contratos de operadores do lexer não foram extraídos");
  const parserFile = "frontend/parser/parser.hpp";
  const parser = read(parserFile);
  const valueTypes = read("runtime/core/value.hpp").match(/enum class ValueType\s*\{([\s\S]*?)\}/);
  if (!valueTypes) throw new Error("Enum ValueType ausente");
  metadata.grammar = {
    parser: parserFile,
    delimiters,
    // Implementation rule names, not a second parser or a formal grammar.
    rules: [...new Set([...parser.matchAll(/ASTNode\s*\*\s*(\w+)\s*\(/g)].map(match => match[1]))].sort(),
    valueTypes: [...valueTypes[1].replace(/\/\/[^\n]*/g, "").matchAll(/\b[A-Z_]+\b/g)].map(match => match[0]),
  };
  metadata.operators = operatorTokens;
  const builtinSource = read("runtime/core/builtin.cpp");
  const builtinStream = tokenize(builtinSource);
  const builtinHelpers = collectHelpers(builtinStream);
  for (const m of builtinSource.matchAll(/funcoes\["([^"]+)"\]\s*=/g)) {
    const rest = builtinSource.slice(m.index + m[0].length);
    const expression = rest.trim().startsWith("[")
      ? bodyAfter(
          builtinStream,
          builtinStream.tokens.findIndex(
            (t) => t.start >= m.index + m[0].length,
          ),
        )
      : rest.match(/^\s*(\w+)/)?.[1] || "";
    const body = resolveLambda(builtinStream, expression, m.index);
    metadata.builtins[m[1]] = {
      ...publicNode(
        "function",
        "runtime/core/builtin.cpp",
        builtinSource,
        m.index,
      ),
      ...legacySignature(body),
      ...(inferReturn(body, builtinHelpers)
        ? { returnType: inferReturn(body, builtinHelpers) }
        : {}),
    };
  }
  enrich(metadata);
  metadata.nativeConstants = {};
  for (const [name,node] of Object.entries(metadata.roots.calc?.children || {})) {
    if (node.kind === "constant") { metadata.nativeConstants[name] = node; continue; }
    if (["info","informacoes"].includes(name)) continue;
    metadata.builtins[name] = {...node,kind:"function",documentation:`Matemática nativa do Core. ${node.documentation || ""}`};
  }
  // Exact same bounded registration table is compiled by CalcEngine.
  const calcFile = "std/calc/calc_functions.def", calcSource=read(calcFile);
  const calcVersion=read("std/calc/core/calc_engine.hpp").match(/version\s*=\s*"([^"]+)"/)[1];
  const calcReference=require("./calc-reference");
  // Include the reference data in provenance, so documentation edits invalidate
  // the snapshot just like public runtime contract edits.
  read("../vscode-extension/scripts/calc-reference.js");
  const calcRoots={root:metadata.roots.calc};
  for(const [key,pt,en] of [["stats","estatistica","statistics"],["probability","probabilidade","probability"],["units","unidades","units"],["finance","financeiro","finance"],["linear","algebraLinear","linearAlgebra"],["optimization","otimizar","optimize"]]){
    const node={kind:"module",runtimeName:`calc.${pt}`,children:{}};
    calcRoots[key]=node;metadata.roots.calc.children[pt]=node;metadata.roots.calc.children[en]=node;
  }
  for(const m of calcSource.matchAll(/JLS_CALC\((\w+),\s*(\w+),\s*"([^"]+)",\s*"([^"]+)",\s*(\d+),\s*(\d+),\s*"([^"]*)",\s*"([^"]*)",\s*"([^"]*)"\)/g)){
    const [,scope,id,pt,en,min,max,params,returns,doc]=m;
    const parameters=params?params.split(",").map((name,i)=>({name,optional:i>=+min,type:"any"})):[];
    const details=calcReference.describe(scope,id,doc,parameters,calcVersion);
    for(const name of new Set([pt,en]))calcRoots[scope].children[name]={...publicNode("function",calcFile,calcSource,m.index),...details,module:"calc",parameters,minArgs:+min,maxArgs:+max,signatureKnown:true,returnType:returns,documentation:doc,aliases:[...new Set([pt,en])].filter(n=>n!==name)};
  }
  metadata.types.CalcNumber={kind:"type",children:Object.fromEntries(["exato","exact","real","imaginario","imaginary","texto","text"].map(name=>[name,{kind:"property",valueType:["exato","exact"].includes(name)?"boolean":["text","texto"].includes(name)?"string":"number",source:{file:"src/std/calc/core/calc_number.cpp",line:1}}]))};
  metadata.types.CalcExpression={kind:"type",children:Object.fromEntries(["variaveis","variables","constante","constant","texto","text","dominio","domain"].map(name=>[name,{kind:"property",valueType:["variables","variaveis","dominio","domain"].includes(name)?"list":["text","texto"].includes(name)?"string":"boolean",source:{file:"src/std/calc/core/calc_expression.cpp",line:1}}]))};
  const flowSource = read("runtime/interpreter/flow.cpp");
  metadata.flow = {pipeline:">>", extract:"<<", adapterAliases:Object.fromEntries(
    [...(flowSource.match(/adapterAliases\s*=\s*\{([\s\S]*?)\};/)?.[1] || "").matchAll(/\{\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\}/g)].map(m=>[m[1],m[2]]))};
  for (const match of official.matchAll(
    /registry\.deprecar\("([^"]+)",\s*"([^"]+)"\)/g,
  )) {
    const [, name, canonicalName] = match;
    const warning = `#${name} foi renomeado para #${canonicalName}. Use import #${canonicalName}.`;
    metadata.deprecatedModules[name] = {
      deprecated: true,
      canonicalName,
      warning,
    };
    if (metadata.roots[name])
      Object.assign(metadata.roots[name], {
        deprecated: true,
        canonicalName,
        documentation: warning,
      });
  }
  require("./extract-ui-schema")({ metadata, read, source });
  for (const relative of implementationFiles("runtime/interpreter")) {
    const interpreter = read(relative);
    const modules = new Map(
      [
        ...interpreter.matchAll(
          /Module\s*\*\s*(\w+)\s*=\s*moduleRegistry\.resolver\("([^"]+)"\)/g,
        ),
      ].map((match) => [match[1], match[2]]),
    );
    for (const m of interpreter.matchAll(
      /(?:globalScope|global)\.definir\("([^"]+)"\s*,\s*Value::fromModule\((\w+)/g,
    ))
      if (metadata.roots[modules.get(m[2]) || m[1]]) {
        metadata.globals.push(m[1]);
        metadata.globalRoots[m[1]] = modules.get(m[2]) || m[1];
      }
  }
  metadata.globals = [...new Set(metadata.globals)];
  const selectorFile = "runtime/time/time_selector.hpp";
  const selectorText = read(selectorFile);
  for (const match of selectorText.matchAll(/\{"([^"]+)",\s*Field::(\w+)\}/g)) {
    const name = match[1];
    metadata.roots[name] = {
      kind: "constant",
      returnType: "TimeSelector",
      children: {},
      documentation:
        "Seletor nativo de hora para tempo.agora(hr) / time.now(hr).",
      source: source(selectorFile, selectorText, match.index),
    };
    metadata.globals.push(name);
    metadata.globalRoots[name] = name;
  }
  require("./extract-official-contracts")({metadata, read, tokenize, args, strings, source, extractModule, inferReturn, collectHelpers, specNode, extractTypes});
  const universal = read("std/universal/metadata.hpp").match(/R"JLSMETA\(([\s\S]+)\)JLSMETA"/);
  if (!universal) throw new Error("O catálogo público do Universal V3 está ausente.");
  const contract = JSON.parse(universal[1]);
  const universalRegistrations = read("runtime/modules/official_modules.cpp");
  for (const name of contract.imports) {
    if (!universalRegistrations.includes(`registrar("${name}"`))
      throw new Error(`O módulo #${name} deixou de constar no registro oficial.`);
    if (!metadata.imports.includes(name)) metadata.imports.push(name);
  }
  for (const section of ["roots", "types"]) {
    for (const [name, entry] of Object.entries(contract[section])) {
      const previous = metadata[section][name];
      if (!previous && section === "roots" && !metadata.imports.includes(name)) continue;
      metadata[section][name] = {
        ...previous, ...entry, children: { ...previous?.children, ...entry.children }
      };
    }
  }
  Object.assign(metadata.builtins, contract.builtins);
  // Shared FunctionSpec table is also used by native_metadata.cpp. Extract
  // its public declarations, not the lambda implementations.
  const productivityFile = "std/common/productivity.hpp";
  const productivity = read(productivityFile);
  const stream = tokenize(productivity);
  for (let i=0;i<stream.tokens.length-1;i++) {
    if (stream.tokens[i].value!=="entry" || stream.tokens[i+1].value!=="(") continue;
    const fields=args(stream,i+1);
    if (!fields[0]?.startsWith('"')) continue;
    if (fields.length!==7) throw new Error("Unsupported productivity registration");
    const [module,pt,en]=fields.slice(0,3).map(x=>JSON.parse(x));
    const params=[...fields[3].matchAll(/\{\s*"([^"]+)"(?:\s*,\s*\{([^}]*)\})?\s*\}/g)].map(m=>({name:m[1],optional:false,type:valueTypes[m[2]?.match(/T::(\w+)/)?.[1]]||"any"}));
    const result=fields[4].match(/^T::(\w+)$/)?.[1];
    if (!result || !metadata.roots[module]?.children) throw new Error("Invalid productivity contract");
    const node={...publicNode("function",productivityFile,productivity,stream.tokens[i].start),signatureKnown:true,minArgs:params.length,maxArgs:params.length,parameters:params,returnType:result==="VOID"?"any":valueTypes[result]||"any",documentation:JSON.parse(fields[5])};
    metadata.roots[module].children[pt]=node;
    if (en!==pt) metadata.roots[module].children[en]={...node,aliasOf:pt};
  }
  const nativeApiFile="runtime/http/native_api.cpp", nativeApi=read(nativeApiFile);
  if (!/for\s*\(const std::string method : \{[^}]*"head"/.test(nativeApi)) throw new Error("HTTP HEAD registration missing");
  metadata.roots.api.children.head={...metadata.types.ApiClient.children.head,kind:"function",signatureKnown:true,minArgs:1,maxArgs:2,parameters:[{name:"url",type:"string",optional:false},{name:"config",type:"object",optional:true}],returnType:"ApiRequest"};
  const collectionAliases=read("runtime/collections/collection_aliases.def");
  for(const row of collectionAliases.matchAll(/JLS_COLLECTION_ALIAS\((STRING|LISTA|OBJECT),\s*"([^"]+)",\s*"([^"]+)"\)/g)) {
    const owner={STRING:"String",LISTA:"List",OBJECT:"Object"}[row[1]], children=metadata.types[owner]?.children;
    if(!children?.[row[3]]) throw new Error("Collection alias target missing: "+row[3]);
    if(!children[row[2]])children[row[2]]={...children[row[3]],aliasOf:row[3]};
  }
  read("../vscode-extension/scripts/extract-wasm-contracts.js");
  metadata.wasm = require("./extract-wasm-contracts")(read, metadata.types.UIWindow);
  // A backend view for the native Inspector: derive it from the same
  // signatures and aliases consumed by the editor, not another registry.
  const browserType = (members, documentation) => {
    const children = {};
    for (const [name, contract] of Object.entries(members)) {
      if (contract.compatibility !== "WASM no navegador") continue;
      const canonical = (contract.aliases || []).find(alias =>
        children[alias] && !children[alias].aliasOf);
      children[name] = {...contract, backendOnly:"wasm",
        ...(canonical ? {aliasOf:canonical} : {}),
        parameters:(contract.parameters || []).map((parameter,index) =>
          ({...parameter, optional:index>=contract.minArgs}))};
    }
    return {kind:"type", documentation, children};
  };
  metadata.types.WasmWindow = browserType(metadata.wasm.windowMembers, "Contratos WASM do objeto de UI.");
  metadata.types.WasmIa = browserType(metadata.wasm.iaMembers, "Contratos da ponte WASM de IA, separados da sessao nativa.");
  const capabilities = JSON.parse(read("../docs/phase-1-backend-capabilities.json"));
  const capabilityStates = new Set(["implemented", "partial", "experimental", "unavailable", "unverified"]);
  const expectedBackends = ["interpreter", "cpp", "bytecode", "wasm", "distStatic", "nativeUi", "disc"];
  if (capabilities.schemaVersion !== 1 ||
      capabilities.backends.join() !== expectedBackends.join() ||
      !Object.keys(capabilities.resources).length ||
      Object.values(capabilities.resources).some(resource =>
        expectedBackends.some(backend => !capabilityStates.has(resource.states[backend])) ||
        resource.evidence.some(id => !Object.hasOwn(capabilities.evidence, id))))
    throw new Error("Matriz de capacidades oficial inválida");
  metadata.capabilities = capabilities;
  metadata.imports.sort();
  // Materialize capabilities in the official generator. The previous native
  // binary supplies actual router names; an offline bootstrap never invents them.
  const commandFile = "../docs/phase-1-command-inventory.json";
  if (fs.existsSync(path.join(sourceRoot, commandFile))) {
    const commandData = JSON.parse(read(commandFile));
    if (commandData.schemaVersion !== 1) throw new Error("Invalid command inventory schema");
    metadata.commands = commandData.commands;
  }
  for (const input of ["../vscode-extension/language/registry/capability-index.js",
    "../vscode-extension/scripts/capture-capability-commands.js",
    "application/cli/jls_cli.cpp", "application/cli/repl/repl_commands.cpp",
    "application/cli/developer_engine.hpp", "application/cli/command_router.cpp",
    "tooling/language/native_metadata.cpp", "tooling/language/capability_index.hpp"])
    read(input);
  const policy = JSON.parse(read("../docs/phase-1-capability-policies.json"));
  const {catalogInput, createCapabilityIndex, validateSerializedArtifact} = require("../language/registry/capability-index");
  metadata.capabilityIndex = JSON.parse(JSON.stringify(createCapabilityIndex(catalogInput(metadata), capabilities, policy,
    {deferCommands: !metadata.commands})));
  validateSerializedArtifact(metadata.capabilityIndex);
  metadata.provenance.files = [...files.keys()].sort();
  const hash = crypto.createHash("sha256");
  for (const file of metadata.provenance.files)
    hash.update(file).update("\0").update(files.get(file));
  metadata.provenance.sourceHash = hash.digest("hex");
  return metadata;
}

// Interface refinements below are checked against their source expressions.
// They connect interfaces across C++ helper boundaries; no invented members.
function enrich(metadata) {
  const fileMethods = read("runtime/files/file_methods.def");
  const fileSource = read("runtime/files/file_core_module.cpp");
  const civilSource = read("runtime/time/civil_time.cpp");
  for (const [method, language, type] of [
    ["agora", 1, "LocalDatePT"],
    ["now", 2, "LocalDateEN"],
  ]) {
    const children = {};
    for (const field of civilSource.matchAll(
      /field\(\s*"([^"]+)"\s*,\s*"([^"]+)"/g,
    ))
      children[field[language]] = {
        kind: "property",
        valueType: "number",
        type: "number",
      };
    metadata.types[type] = { kind: "type", children };
    metadata.roots.time.children[method].returnByArity = { 0: type };
  }
  const fileParameterAliases = new Map(
    [...fileSource.matchAll(/\{\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\}/g)].map(
      (match) => [match[1], match[2]],
    ),
  );
  const listParameterExpression =
    fileSource.match(/const bool isList\s*=\s*([^;]+);/)?.[1] || "";
  const listParameters = new Set(
    [...listParameterExpression.matchAll(/parameter\s*==\s*"([^"]+)"/g)].map(
      (match) => match[1],
    ),
  );
  const fileTypes = {
    FileInfo: { kind: "type", children: {} },
    FilePermissions: { kind: "type", children: {} },
    FileOccurrence: { kind: "type", children: {} },
    FileDate: { kind: "type", children: {} },
  };
  const fields = (type, body, variable) => {
    const pattern = new RegExp(
      `field\\(\\s*\\*${variable}\\s*,\\s*"([^"]+)"\\s*,\\s*"([^"]+)"\\s*,\\s*([^;]+)\\);`,
      "g",
    );
    for (const match of body.matchAll(pattern)) {
      const expression = match[3].trim();
      const valueType = expression.includes("fromString")
        ? "string"
        : expression.includes("fromBoolean")
          ? "boolean"
          : expression.startsWith("date(")
            ? "FileDate"
            : expression.startsWith("permissions(")
              ? "FilePermissions"
              : "number";
      for (const name of new Set([match[1], match[2]]))
        type.children[name] = { kind: "property", valueType, type: valueType };
    }
  };
  fields(
    fileTypes.FileInfo,
    fileSource.slice(
      fileSource.indexOf("Value metadataValue"),
      fileSource.indexOf("void registerMethods"),
    ),
    "result",
  );
  fields(
    fileTypes.FilePermissions,
    fileSource.slice(
      fileSource.indexOf("Value permissions"),
      fileSource.indexOf("const std::string& text"),
    ),
    "result",
  );
  fields(fileTypes.FileOccurrence, fileSource, "position");
  for (const match of civilSource.matchAll(
    /field\(\s*"([^"]+)"\s*,\s*"([^"]+)"/g,
  ))
    for (const name of new Set([match[1], match[2]]))
      fileTypes.FileDate.children[name] = {
        kind: "property",
        valueType: "number",
        type: "number",
      };
  if (civilSource.includes('definir("epochMs"'))
    fileTypes.FileDate.children.epochMs = {
      kind: "property",
      valueType: "number",
      type: "number",
    };
  Object.assign(metadata.types, fileTypes);
  const core = metadata.roots.arquivo;
  if (!core) throw new Error("Core file namespace was not registered");
  for (const match of fileMethods.matchAll(
    /JLS_FILE\((\w+),"([^"]+)","([^"]+)","([^"]+)","([^"]+)","([^"]+)","([^"]+)"\)/g,
  )) {
    const [
      ,
      operation,
      pt,
      en,
      parameters,
      returns,
      capability,
      documentation,
    ] = match;
    const element = returns.match(/^list<(.+)>$/)?.[1];
    const params = parameters.split(",").map((name) => ({
      name,
      type: listParameters.has(name) ? "list" : "string",
      ...(fileParameterAliases.has(name)
        ? { aliases: [fileParameterAliases.get(name)] }
        : {}),
    }));
    for (const name of new Set([pt, en])) {
      const node = {
        ...publicNode(
          "method",
          "runtime/files/file_methods.def",
          fileMethods,
          match.index,
        ),
        parameters: params,
        minArgs: params.length,
        maxArgs: params.length,
        signatureKnown: true,
        returnType: element ? "list" : returns.replace(/\|null$/, ""),
        ...(element ? { returnElementType: element } : {}),
        operation,
        securityCapability: capability,
        documentation,
        aliases: pt === en ? [] : [name === pt ? en : pt],
      };
      core.children[name] = node;
      if (metadata.roots.fs && !Object.hasOwn(metadata.roots.fs.children, name))
        metadata.roots.fs.children[name] = node;
    }
  }
  if (metadata.roots.fs?.children.info)
    metadata.roots.fs.children.info.returnType = "FileInfo";
  // The executable contract tables are the only source for native value methods.
  for (const name of ["List", "Object", "String"])
    metadata.types[name] = {
      ...(metadata.types[name] || { kind: "type" }),
      children: {},
    };
  for (const collectionFile of [
    "runtime/collections/collection_methods.def",
    "runtime/text/string_methods.def",
  ]) {
    const collectionSource = read(collectionFile);
    for (const match of collectionSource.matchAll(
      /JLS_METHOD\((LISTA|OBJECT|STRING),\s*(\w+),\s*"([^"]+)",\s*"([^"]+)",\s*(\d+),\s*(\d+),\s*(true|false),\s*"([^"]*)",\s*"([^"]*)",\s*"([^"]*)"\)/g,
    )) {
      const [
        ,
        receiver,
        operation,
        pt,
        en,
        min,
        max,
        mutates,
        returns,
        params,
        doc,
      ] = match;
      const typeName = { LISTA: "List", OBJECT: "Object", STRING: "String" }[
        receiver
      ];
      const type = (metadata.types[typeName] ||= {
        kind: "type",
        children: {},
      });
      const element = returns.match(/^list<(.+)>$/)?.[1];
      for (const name of new Set([pt, en])) {
        if (Object.hasOwn(type.children, name))
          throw new Error(`Duplicate native value method ${typeName}.${name}`);
        type.children[name] = {
          ...publicNode(
            "method",
            collectionFile,
            collectionSource,
            match.index,
          ),
          parameters: params
            ? params.split(",").map((name, index) => ({
                name,
                optional: index >= +min,
                ...(name === "func" ? { type: "function" } : {}),
              }))
            : [],
          minArgs: +min,
          maxArgs: +max,
          signatureKnown: true,
          returnType: element ? "list" : returns,
          ...(element ? { returnElementType: element } : {}),
          ...(+max > (params ? params.split(",").length : 0) || params.includes("...")
            ? { variadic: true }
            : {}),
          mutates: mutates === "true",
          aliases: pt === en ? [] : name === pt ? [en] : [pt],
          documentation:
            doc +
            (receiver === "STRING"
              ? " String imutavel; retorna valor novo."
              : mutates === "true"
                ? " Altera a instancia."
                : " Nao altera a instancia diretamente.") +
            (receiver === "LISTA" || receiver === "STRING"
              ? " Posicoes comecam em 0; o fim exclusivo e o tamanho."
              : ""),
        };
      }
    }
  }
  const setReturn = (module, names, type, evidence) => {
    if (evidence && !tokenize(read(evidence.file)).tokens.map(t => t.value).join(" ").includes(tokenize(evidence.expression).tokens.map(t => t.value).join(" ")))
      throw new Error(
        `Interface evidence changed: ${evidence.file}: ${evidence.expression}`,
      );
    const collectionAliasesFile="runtime/collections/collection_aliases.def";
    for(const m of read(collectionAliasesFile).matchAll(/JLS_COLLECTION_ALIAS\((LISTA|OBJECT),\s*"([^"]+)",\s*"([^"]+)"\)/g)){
      const [,receiver,alias,original]=m;
      const owner=metadata.types[receiver==="LISTA"?"List":"Object"].children;
      if(!owner[original])throw new Error(`Missing collection alias target: ${original}`);
      owner[alias]={...owner[original],aliasOf:original,aliases:[original],source:source(collectionAliasesFile,read(collectionAliasesFile),m.index)};
      owner[original].aliases=[...new Set([...(owner[original].aliases||[]),alias])];
    }
    for(const [name,example] of Object.entries({
      adicionar:'va valores=[1,2]\nvalores.adicionar(3,4)',
      adicionarInicio:'va valores=[3,4]\nvalores.adicionarInicio(1,2)',
      remover:'va valores=[1,2,1,3]\nmostrar(valores.remover(1,3))',
      inserir:'va valores=[10,40]\nvalores.inserir(1,20,30)',
      substituirEm:'va valores=[10,20,30]\nva removidos=valores.substituirEm(1,1,90,91)',
      atualizarEm:'va valores=[10,20,30]\nvalores.atualizarEm([[0,100],[2,300]])',
      removerEm:'va valores=[10,20,30]\nvalores.removerEm(0,2)',
      removerTodos:'va valores=[1,2,1]\nmostrar(valores.removerTodos(1))',
      mapearAchatar:'mostrar([1,2].mapearAchatar(func(n){retorne [n,n*2]}))'
    })) {
      const node=metadata.types.List.children[name];
      const errors = ["adicionar","adicionarInicio"].includes(name)
        ? "Exige ao menos um argumento, ate 65536; referencias ciclicas e profundidade excessiva sao rejeitadas."
        : ["remover","removerTodos"].includes(name)
          ? "Aridade invalida ou comparacao estrutural alem do limite de profundidade. Valores ausentes nao sao erro."
          : "Indices devem ser inteiros nao negativos validos. Lotes sao validados antes da mutacao; ciclos sao rejeitados.";
      for(const alias of [name,...(node.aliases||[])])Object.assign(metadata.types.List.children[alias],{example,errors});
    }
    // FunctionSpec aliases inherit the refined native return type automatically.
    // Adding a runtime alias must not require another manual runner name list.
    for (const [name, node] of Object.entries(
      metadata.roots[module]?.children || {},
    ))
      if (names.includes(name) || names.includes(node.aliasOf))
        node.returnType = type;
  };
  // Arithmetic overloads return a scalar or a list (vectors and matrices).
  // Keep the public union when numeric helpers are shared with list branches.
  setReturn("math", ["subtrair", "somar", "multiplicar"], "number|list", {
    file: "runtime/math/native_math.cpp", expression: "return criarMatriz(resultado)",
  });
  setReturn("process", ["iniciar"], "ProcessHandle", {
    file: "std/process/process_module.cpp", expression: "std::make_shared<ProcessHandle>",
  });
  setReturn(
    "database",
    ["sqlite", "connect", "conectar"],
    "DatabaseConnection",
  );
  setReturn(
    "api",
    ["servidor", "criarApi", "criarServidor", "criar", "create", "server"],
    "HttpServer",
    {
      file: "network/http/server/api_functions.cpp",
      expression: "std::make_shared<HttpServer>",
    },
  );
  setReturn("connector", ["usb", "ip", "adb", "bluetooth"], "Connection", {
    file: "std/connector/connector_module.cpp",
    expression: "std::shared_ptr<Connection>",
  });
  setReturn("mobile", ["conectar", "connect"], "AndroidDevice");
  setReturn(
    "style",
    [
      "criar",
      "create",
      "juntar",
      "merge",
      "tema",
      "theme",
      "class",
      "classe",
      "type",
      "tipo",
      "id",
    ],
    "StyleObject",
    {
      file: "std/style/style_module.cpp",
      expression: "std::make_shared<StyleObject>",
    },
  );
  const resultSource = read("network/http/server/api_functions.cpp");
  const httpResponse = (metadata.types.HttpResponse = {
    kind: "type",
    children: {},
    documentation: "Resultado de uma requisição HTTP real.",
  });
  for (const m of resultSource.matchAll(
    /resultado->definir\("([^"]+)"\s*,\s*([^;]+);/g,
  ))
    httpResponse.children[m[1]] = {
      ...publicNode(
        "property",
        "network/http/server/api_functions.cpp",
        resultSource,
        m.index,
      ),
      valueType: /binary/.test(m[2])
        ? "ByteBuffer"
        : inferReturn(`return ${m[2]}`) || "object",
    };
  setReturn(
    "api",
    [
      "api",
      "consultar",
      "obter",
      "requisitar",
      "enviar",
      "enviarJson",
      "atualizar",
      "modificar",
      "remover",
    ],
    "HttpResponse",
  );
  metadata.builtins.api.returnType = "HttpResponse";
  metadata.builtins.requisitar.returnType = "HttpResponse";
  metadata.builtins.criarApi.returnType = "HttpServer";
  for (const relative of implementationFiles("runtime/interpreter")) {
    const interpreter = read(relative);
    const stream = tokenize(interpreter);
    for (const [runtimeName, className] of [
      ["api", "HttpServer"],
      ["request", "RequestObject"],
      ["response", "ResponseObject"],
      ["timer", "TimerHandle"],
    ]) {
      const marker = interpreter.indexOf(
        `objeto.nativo->tipo() == "${runtimeName}"`,
      );
      if (marker < 0) continue;
      const index = stream.tokens.findIndex((t) => t.start >= marker);
      let bodyOpen = index;
      while (
        bodyOpen < stream.tokens.length &&
        stream.tokens[bodyOpen].value !== "{"
      )
        bodyOpen++;
      const bodyStart = stream.tokens[bodyOpen + 1]?.start ?? marker;
      const body = bodyAfter(stream, index);
      const type = (metadata.types[className] ||= {
        kind: "type",
        children: {},
        documentation: `Objeto público ${className}.`,
      });
      for (const m of body.matchAll(/node->metodo\s*==\s*"([^"]+)"/g))
        type.children[m[1]] ||= {
          ...publicNode("method", relative, interpreter, bodyStart + m.index),
          signatureKnown: false,
        };
      const bodyStream = tokenize(body);
      for (let j = 0; j < bodyStream.tokens.length - 1; j++) {
        if (
          bodyStream.tokens[j].value !== "if" ||
          bodyStream.tokens[j + 1]?.value !== "("
        )
          continue;
        const end = bodyStream.pairs.get(j + 1);
        if (end === undefined) continue;
        const condition = slice(bodyStream, j + 2, end);
        const names = [
          ...condition.matchAll(/node->metodo\s*==\s*"([^"]+)"/g),
        ].map((m) => m[1]);
        const exact = condition.match(
          /node->argumentos\.size\(\)\s*==\s*(\d+)/,
        )?.[1];
        const count = /node->argumentos\.empty\(\)/.test(condition)
          ? 0
          : exact === undefined
            ? undefined
            : +exact;
        if (count === undefined) continue;
        for (const name of names) {
          const node = type.children[name];
          const min =
            node.minArgs === undefined ? count : Math.min(node.minArgs, count);
          const max =
            node.maxArgs === undefined ? count : Math.max(node.maxArgs, count);
          Object.assign(node, {
            parameters: Array.from({ length: max }, (_, k) => ({
              name: `arg${k + 1}`,
              optional: k >= min,
              inferredName: true,
            })),
            minArgs: min,
            maxArgs: max,
            signatureKnown: true,
          });
        }
      }
    }
  }
  const server = metadata.types.HttpServer;
  for (const name of [
    "get",
    "pegar",
    "post",
    "postar",
    "put",
    "atualizar",
    "patch",
    "modificar",
    "delete",
    "remover",
    "head",
    "options",
    "opcoes",
  ])
    if (server?.children[name])
      Object.assign(server.children[name], {
        parameters: [
          { name: "caminho", optional: false, type: "string" },
          {
            name: "callback",
            optional: false,
            type: "function",
            callbackParameters: ["RequestObject", "ResponseObject"],
          },
        ],
        minArgs: 2,
        variadic: true,
        returnType: "null",
        documentation:
          "Registra rota HTTP; callback recebe requisição e resposta. Aceita middlewares antes do callback final.",
      });
  for (const name of ["parar", "stop"])
    if (server?.children[name])
      Object.assign(server.children[name], {
        parameters: [],
        minArgs: 0,
        maxArgs: 0,
        returnType: "null",
        signatureKnown: true,
      });
  for (const name of ["listen", "iniciar"])
    if (server?.children[name])
      Object.assign(server.children[name], {
        parameters: [
          { name: "port", type: "number|function", optional: true },
          { name: "callback", type: "function", optional: true },
        ],
        minArgs: 0,
        maxArgs: 2,
        returnType: "null",
        signatureKnown: true,
        documentation:
          "Inicia HTTP real e mantém o event loop até Ctrl+C/stop. Porta e callback opcionais.",
      });
  for (const name of ["url", "endereco", "openBrowser", "abrirNavegador"])
    if (server?.children[name])
      Object.assign(server.children[name], {
        parameters: [],
        minArgs: 0,
        maxArgs: 0,
        returnType: "string",
        signatureKnown: true,
      });
  for (const name of ["usar", "use"])
    if (server?.children[name])
      Object.assign(server.children[name], {
        parameters: [
          {
            name: "callback",
            type: "function",
            optional: false,
            callbackParameters: ["RequestObject", "ResponseObject", "function"],
          },
        ],
        minArgs: 1,
        maxArgs: 1,
      });
  if (server?.children.cors)
    Object.assign(server.children.cors, {
      parameters: [{ name: "config", type: "object", optional: false }],
      minArgs: 1,
      maxArgs: 1,
    });
  const sqlite = metadata.types.DatabaseConnection;
  for (const name of [
    "executar",
    "execute",
    "buscar",
    "query",
    "buscarUm",
    "queryOne",
  ])
    if (sqlite?.children[name])
      Object.assign(sqlite.children[name], {
        parameters: [
          { name: "sql", type: "string", optional: false },
          { name: "parametros", type: "list", optional: true },
        ],
        minArgs: 1,
        maxArgs: 2,
        returnType: /buscarUm|queryOne/.test(name)
          ? "object|null"
          : /buscar|query/.test(name)
            ? "list"
            : "number",
      });
  for (const [name, node] of Object.entries(sqlite?.children || {}))
    if (!node.parameters?.length && !/executar|execute|buscar|query/.test(name))
      Object.assign(node, {
        parameters: [],
        minArgs: 0,
        maxArgs: 0,
        signatureKnown: true,
      });
  if (metadata.roots.style?.call)
    metadata.roots.style.call.returnType = "StyleObject";
  const contract = (nodes, names, parameters, extra = {}) => {
    for (const name of names)
      if (nodes?.[name])
        Object.assign(nodes[name], {
          parameters,
          minArgs: parameters.filter((p) => !p.optional).length,
          signatureKnown: true,
          ...extra,
        });
  };
  const optionalPrompt = [{ name: "prompt", type: "string", optional: true }];
  contract(
    metadata.builtins,
    ["chat", "ler", "pausar", "confirmar", "confirm", "senha", "carregando"],
    optionalPrompt,
  );
  contract(
    metadata.builtins,
    ["str", "bool", "int", "float"],
    [{ name: "valor", optional: true }],
  );
  contract(
    metadata.builtins,
    ["mostrar", "show"],
    [{ name: "valores", optional: true }],
    { variadic: true },
  );
  contract(metadata.builtins, ["limpar"], []);
  contract(
    metadata.builtins,
    ["criarApi"],
    [{ name: "porta", type: "number", optional: true }],
  );
  contract(
    metadata.builtins,
    ["requisitar"],
    [
      { name: "metodo", type: "string", optional: false },
      { name: "url", type: "string", optional: false },
      { name: "corpo", optional: true },
      { name: "cabecalhos", type: "object", optional: true },
    ],
  );
  contract(
    metadata.builtins,
    ["esperar", "wait"],
    [{ name: "duracao", type: "duration|number", optional: false }],
    { maxArgs: 1 },
  );
  for (const name of [
    "chat",
    "ler",
    "pausar",
    "confirmar",
    "confirm",
    "senha",
    "carregando",
    "str",
    "bool",
    "int",
    "float",
    "mostrar",
    "show",
    "limpar",
    "criarApi",
    "requisitar",
  ])
    delete metadata.builtins[name].maxArgs;
  // inputFunc validates 0..1 arguments and reads an immediate string.
  contract(metadata.builtins, ["chat", "ler"], optionalPrompt, {
    maxArgs: 1,
    returnType: "string",
    documentation:
      "Lê imediatamente uma linha do terminal e retorna texto; preserva o prompt e os espaços digitados.",
  });
  for (const [names, documentation, example] of [
    [["mostrar", "show"], "Exibe os valores recebidos na saída do programa.", 'mostrar("Olá, JLScript!")'],
    [["int"], "Converte texto, número ou booleano em um número inteiro. Descarta a parte decimal; sem argumento retorna zero.", 'mostrar(int("42"))'],
    [["float"], "Converte texto, número ou booleano em um número decimal; sem argumento retorna zero.", 'mostrar(float("3.5"))'],
    [["str"], "Converte o valor para texto; sem argumento retorna texto vazio.", 'va texto = str(42)'],
    [["bool"], "Converte o valor para booleano usando as regras de verdade da linguagem.", 'mostrar(bool(1))'],
    [["esperar", "wait"], "Pausa a execução por uma duração. Valores numéricos representam milissegundos.", 'esperar(200 ms)'],
    [["limpar"], "Limpa a tela do terminal.", 'limpar()'],
    [["chat", "ler"], metadata.builtins.chat.documentation, 'va nome = chat("Nome: ")\nmostrar(nome)'],
  ]) for (const name of names) Object.assign(metadata.builtins[name], { documentation, example });
  contract(
    metadata.roots.connector.children,
    ["ip"],
    [
      { name: "address", type: "string", optional: false },
      { name: "port", type: "number", optional: false },
      { name: "timeout", type: "duration", optional: true },
    ],
    { minArgs: 2, maxArgs: 3, acceptsNamed: true },
  );
  contract(
    metadata.roots.connector.children,
    ["adb"],
    [
      { name: "address", type: "string", optional: false },
      { name: "port", type: "number", optional: true },
      { name: "timeout", type: "duration", optional: true },
    ],
    {
      minArgs: 1,
      maxArgs: 3,
      acceptsNamed: true,
      documentation:
        "Conecta ADB usando endereço + porta, ou endereço IP:porta. timeout pode ser informado por nome.",
    },
  );
  contract(
    metadata.types.ByteBuffer?.children,
    ["toString", "paraTexto"],
    [
      {
        name: "encoding",
        aliases: ["codificacao"],
        type: "string",
        optional: false,
      },
    ],
    { maxArgs: 1, acceptsNamed: true, returnType: "string" },
  );
  contract(
    metadata.types.ByteBuffer?.children,
    ["toHex", "paraHex", "toBase64", "paraBase64"],
    [],
    { maxArgs: 0, returnType: "string" },
  );
  for (const node of Object.values(metadata.types.ByteBuffer?.children || {}))
    if (node.kind === "property")
      Object.assign(node, { valueType: "number", returnType: "number" });
  // Native HTTP values use the same executable contract as the runtime.
  const apiContractFile = "runtime/http/api_contract.def";
  const apiContractText = read(apiContractFile);
  for (const match of apiContractText.matchAll(/JLS_API_MEMBER\((\w+),\s*(\w+),\s*(\w+),\s*(\w+),\s*(\d+),\s*(\d+),\s*"([^"]*)",\s*"([^"]*)"\)/g)) {
    const [, owner, name, kind, result, min, max, parameters, documentation] = match;
    const type = metadata.types[owner] ||= {kind: "type", children: {}};
    type.children[name] = {kind, documentation, source: source(apiContractFile, apiContractText, match.index),
      ...(kind === "property" ? {valueType: result} : {returnType: result, minArgs: Number(min), maxArgs: Number(max),
        parameters: parameters ? parameters.split(",").map((name,i)=>({name,optional:i>=Number(min)})) : []})};
  }
  const asyncType = metadata.types.AsyncValue ||= {kind: "type",children:{}};
  for(const name of ["carregando","loading","feito","done","falhou","failed","cancelado","cancelled"])
    asyncType.children[name]={kind:"property",valueType:"boolean",documentation:"Estado do mesmo valor assincrono."};
  asyncType.children.res={kind:"property",valueType:"dynamic"};
  for(const name of ["erro","error"])asyncType.children[name]={kind:"property",valueType:"ErrorValue"};
  for(const name of ["then","entao","catch","pegar","finally","fim"])
    asyncType.children[name]={kind:"method",returnType:"AsyncValue",minArgs:1,maxArgs:1,parameters:[{name:"callback",type:"function",callbackParameters:/catch|pegar/.test(name)?["ErrorValue"]:[]}],documentation:"Encadeia resultado, erro ou limpeza no contexto do runtime."};
  for(const name of ["cancel","cancelar"])asyncType.children[name]={kind:"method",returnType:"boolean",minArgs:0,maxArgs:0,parameters:[]};
  const request=metadata.types.ApiRequest;
  request.children={...asyncType.children,...request.children};request.awaitType="ApiResponse";
  request.children.res={kind:"property",valueType:"ApiResponse"};
  for(const name of ["then","entao"])request.children[name]={...request.children[name],parameters:[{name:"callback",type:"function",callbackParameters:["ApiResponse"]}]};
  const errorType=metadata.types.ErrorValue ||= {kind:"type",children:{}};
  for(const name of ["tipo","type","mensagem","message","url","metodo","method","code","codigo"])
    errorType.children[name]={kind:"property",valueType:"string"};
  for(const name of ["timeout","cancelled","cancelado"])errorType.children[name]={kind:"property",valueType:"boolean"};
  errorType.children.status={kind:"property",valueType:"number"};
  const apiRoot=metadata.roots.api;
  apiRoot.call={kind:"function",returnType:"ApiClient",minArgs:1,maxArgs:1,parameters:[{name:"url",type:"string"}],documentation:"Cria um cliente HTTP nativo. Nenhum import necessario."};
  for(const name of ["get","post","put","patch","delete","req"]) {
    const sendsBody=["post","put","patch"].includes(name);
    apiRoot.children[name]={...metadata.types.ApiClient.children[name],
      parameters:name==="req"?[{name:"config",type:"object"}]:[
        {name:"url",type:"string"},...(sendsBody?[{name:"data"}]:[]),{name:"config",type:"object",optional:true}],
      minArgs:name==="req"?1:sendsBody?2:1,maxArgs:name==="req"?1:sendsBody?3:2};
  }
  metadata.globals.push("api");metadata.globals=[...new Set(metadata.globals)];metadata.globalRoots.api="api";
  metadata.builtins.api={...apiRoot.call};
  for(const name of ["erro","error"])metadata.builtins[name]={kind:"function",returnType:"ErrorValue",minArgs:1,maxArgs:1,parameters:[{name:"message",type:"string"}],documentation:"Constroi um erro estruturado para lanca/throw."};
  // Freeze public maps at runtime, not here, so deterministic JSON stays simple.
}

function runtimeHeader(metadata) {
  const compact = (node) => {
    if(!node || typeof node!=="object")return node;
    const result={};
    for(const key of ["kind","returnType","valueType","signatureKnown","minArgs","maxArgs","variadic","call","parameters","callbackParameters","aliasOf","documentation","mutates","requires","pipelineRequires","pipelineReturnsReceiver","compatibility","deprecated","experimental","examples"])
      if(node[key]!==undefined)result[key]=node[key];
    if(node.children)result.children=Object.fromEntries(Object.entries(node.children).map(([name,child])=>[name,compact(child)]));
    return result;
  };
  const inspection={schemaVersion:1,imports:metadata.imports,roots:Object.fromEntries(Object.entries(metadata.roots).map(([name,node])=>[name,compact(node)])),types:Object.fromEntries(Object.entries(metadata.types).map(([name,node])=>[name,compact(node)])),builtins:Object.fromEntries(Object.entries(metadata.builtins).map(([name,node])=>[name,compact(node)])),globals:metadata.globals,globalRoots:metadata.globalRoots};
  for (const key of ["grammar", "keywords", "operators", "ui", "style", "wasm", "capabilities"])
    if (metadata[key] !== undefined) inspection[key] = metadata[key];
  const lines = [
    "// Generated from the same public catalog as VS Code. Do not edit.",
    "#pragma once",
    "#include <string>",
    "#include <vector>",
    "namespace jls::metadata::generated {",
    `inline constexpr const char* sourceHash = ${JSON.stringify(metadata.provenance.sourceHash)};`,
    `inline constexpr const char inspectionCatalog[] = ${JSON.stringify(JSON.stringify(inspection))};`,
    // Chunk the additional data into UTF-8-safe adjacent literals.
    "inline constexpr const char capabilityIndex[] =",
    ...JSON.stringify(metadata.capabilityIndex).match(/[\s\S]{1,4096}/gu).map(chunk=>JSON.stringify(chunk)),
    ";",
    "inline std::vector<std::string> members(const std::string& type) {",
  ];
  for (const type of Object.keys(metadata.types).sort()) {
    if (!/^[A-Za-z_]\w*$/.test(type)) continue;
    const names = Object.keys(metadata.types[type].children || {})
      .filter((name) => /^[A-Za-z_]\w*$/.test(name))
      .sort();
    if (names.length)
      lines.push(
        `    if (type == ${JSON.stringify(type)}) return {${names.map((name) => JSON.stringify(name)).join(",")}};`,
      );
  }
  lines.push("    return {};", "}", "}", "");
  return lines.join("\n");
}

function catalogChanges(previous, current) {
  const names = metadata => new Map([
    ...metadata.imports.map(name => ["#" + name, null]),
    ...Object.entries(metadata.builtins).map(([name, node]) => [name, node]),
    ...["roots", "types"].flatMap(section => Object.entries(metadata[section]).flatMap(([name, node]) =>
      Object.entries(node.children || {}).map(([member, child]) => [section + "." + name + "." + member, child]))),
    ...Object.entries(metadata.wasm?.windowMembers || {}).map(([name, node]) => ["wasm.UIWindow." + name, node]),
  ]);
  const before = names(previous);
  const after = names(current);
  const shape = node => JSON.stringify(node && [node.kind, node.parameters, node.minArgs, node.maxArgs, node.returnType, node.compatibility]);
  return {
    added: [...after.keys()].filter(name => !before.has(name)).sort(),
    removed: [...before.keys()].filter(name => !after.has(name)).sort(),
    changed: [...after.keys()].filter(name => before.has(name) && shape(before.get(name)) !== shape(after.get(name))).sort(),
  };
}

if (require.main === module) {
  const metadata = generate();
  const runtimeOutputFlag = process.argv.indexOf("--runtime-header");
  if (runtimeOutputFlag !== -1) {
    const destination = process.argv[runtimeOutputFlag + 1];
    if (!destination)
      throw new Error("--runtime-header requires a local output path");
    const header = runtimeHeader(metadata);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    if (!fs.existsSync(destination) || fs.readFileSync(destination, "utf8") !== header)
      fs.writeFileSync(destination, header);
    console.log(
      "Native completion metadata generated from the public runtime catalog.",
    );
    return;
  }
  const text = JSON.stringify(metadata, null, 2) + "\n";
  if (process.argv.includes("--report")) {
    const previous = JSON.parse(fs.readFileSync(output, "utf8"));
    console.log(JSON.stringify(catalogChanges(previous, metadata), null, 2));
    return;
  }
  require("./generate-grammar")(metadata, process.argv.includes("--check"));
  if (process.argv.includes("--check")) {
    if (!fs.existsSync(output) || fs.readFileSync(output, "utf8") !== text) {
      console.error(
        "Public library metadata is stale. Run npm run generate:metadata.",
      );
      process.exitCode = 1;
    } else console.log("Public JLScript library metadata is current.");
  } else {
    fs.mkdirSync(path.dirname(output), { recursive: true });
    const previous = fs.existsSync(output) ? fs.readFileSync(output, "utf8") : null;
    if (previous && previous !== text) {
      const changes = catalogChanges(JSON.parse(previous), metadata);
      console.log(`Contrato público: +${changes.added.length}, -${changes.removed.length}, ${changes.changed.length} assinaturas alteradas.`);
    }
    if (previous !== text)
      fs.writeFileSync(output, text);
    console.log(
      `Public metadata: ${metadata.imports.length} imports, ${Object.keys(metadata.types).length} object types, ${Object.keys(metadata.builtins).length} builtins.`,
    );
    for (const warning of warnings) console.warn(warning);
  }
}
module.exports = { generate, tokenize, args, extractModule, runtimeHeader };
