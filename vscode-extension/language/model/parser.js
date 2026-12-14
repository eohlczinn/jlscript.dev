const { tokenize } = require("./tokenizer");
const { parseImports } = require("./imports");
const { parseExpression, expressionEnd } = require("./expressions");
const cache = new Map();
let sourceIndex = null;
let backendFor = () => "auto";
const controls = new Set([
  "if",
  "se",
  "for",
  "para",
  "while",
  "enquanto",
  "switch",
  "escolha",
  "catch",
  "capture",
]);
const reserved = new Set([
  ...controls,
  "func",
  "try",
  "tente",
  "tenta",
  "fluxo",
  "async",
  "aguarda",
  "await",
  "fim",
  "lanca",
  "throw",
  "else",
  "senao",
  "finally",
  "finalmente",
  "import",
  "como",
  "as",
  "retorne",
  "return",
  "va",
  "let",
  "ins",
]);
const opening = new Map([
  ["(", ")"],
  ["[", "]"],
  ["{", "}"],
]);
function pairDelimiters(code) {
  const pairs = new Map(),
    stack = [],
    diagnostics = [];
  for (let i = 0; i < code.length; i++) {
    const token = code[i];
    if (opening.has(token.value)) {
      stack.push(i);
      continue;
    }
    if (![")", "]", "}"].includes(token.value)) continue;
    let match = stack.length - 1;
    while (match >= 0 && opening.get(code[stack[match]].value) !== token.value)
      match--;
    if (match < 0) {
      diagnostics.push({
        ...token,
        code: "JLS_DELIMITER",
        message: `Delimitador '${token.value}' sem abertura correspondente.`,
      });
      continue;
    }
    while (stack.length - 1 > match) {
      const missing = code[stack.pop()];
      diagnostics.push({
        ...missing,
        code: "JLS_DELIMITER",
        message: `Esperado '${opening.get(missing.value)}' antes de '${token.value}'.`,
      });
    }
    const start = stack.pop();
    pairs.set(start, i);
    pairs.set(i, start);
  }
  // Unclosed openings are expected while editing. Runtime diagnostics remain the
  // authority for syntax; this model reports only incompatible closing tokens.
  return { pairs, diagnostics, unclosed: stack };
}
function parameters(model, start, end) {
  const result = [];
  for (let i = start; i < end; ) {
    const token = model.code[i];
    if (token.kind !== "identifier") break;
    let next = i + 1,
      initializer = null;
    if (model.code[next]?.value === "=") {
      const finish = expressionEnd(model, next + 1, end, true);
      initializer = parseExpression(model, next + 1, finish);
      next = finish;
    }
    result.push({
      name: token.value,
      token,
      optional: !!initializer,
      defaultExpression: initializer,
      defaultValue: initializer
        ? model.text.slice(
            model.code[i + 2]?.offset ?? token.end,
            model.code[next - 1]?.end ?? token.end,
          )
        : undefined,
    });
    if (model.code[next]?.value !== ",") break;
    i = next + 1;
  }
  return result;
}
function isCatch(model,index) {
  const {code,pairs}=model;
  if ([".","func"].includes(code[index-1]?.value)) return false;
  if (["catch","capture"].includes(code[index]?.value)) return true;
  const open=pairs.get(index-1);
  return code[index]?.value==="pegar" && code[index-1]?.value==="}" &&
    open!==undefined && ["tenta","try","tente"].includes(code[open-1]?.value);
}
function functionDescriptors(model) {
  const result = [],
    occupied = new Set(),
    { code, pairs } = model;
  for (let i = 0; i < code.length; i++) {
    if (isCatch(model,i)) continue;
    if (code[i].value === "(" && pairs.has(i)) {
      const close = pairs.get(i);
      if (code[close + 1]?.value === "->") {
        const end = expressionEnd(model, close + 2, model.code.length, true);
        occupied.add(i);
        result.push({ nameToken: null, asynchronous: false, start: i, paren: i,
          close, body: close + 2, end: Math.max(close + 2, end), arrow: true,
          parameters: parameters(model, i + 1, close) });
        continue;
      }
    }
    let nameToken = null,
      paren = -1,
      start = i;
    if (code[i].value === "func") {
      if (code[i + 1]?.kind === "identifier" && code[i + 2]?.value === "(") {
        nameToken = code[i + 1];
        paren = i + 2;
      } else if (code[i + 1]?.value === "(") paren = i + 1;
    } else if (
      code[i].kind === "identifier" &&
      !reserved.has(code[i].value) &&
      code[i + 1]?.value === "(" &&
      ![".", "func"].includes(code[i - 1]?.value)
    ) {
      nameToken = code[i];
      paren = i + 1;
    }
    if (paren < 0 || occupied.has(paren)) continue;
    const close = pairs.get(paren),
      body = close !== undefined ? close + 1 : -1;
    if (body < 0 || code[body]?.value !== "{") continue;
    // A call followed by a block can only be the language's short declaration
    // at a statement boundary. Named/member calls must never become functions.
    if (
      code[i].value !== "func" &&
      ["=", ",", "(", "retorne", "return"].includes(code[i - 1]?.value)
    )
      continue;
    occupied.add(paren);
    result.push({
      nameToken,
      asynchronous: ["fluxo", "async"].includes(code[start - 1]?.value),
      start,
      paren,
      close,
      body,
      end: pairs.get(body),
      parameters: parameters(model, paren + 1, close),
    });
  }
  return result;
}
function callbackContext(model, fn) {
  if (fn.nameToken) return null;
  const { code, pairs } = model;
  for (let open = fn.start - 1; open >= 0; open--) {
    if (code[open].value !== "(" || (pairs.get(open) ?? code.length) < fn.start)
      continue;
    let start = open - 1;
    if (code[start]?.kind !== "identifier") continue;
    // Receivers can contain calls/indexes: api(url).get().then(...).
    while (start >= 0) {
      if ([")", "]"].includes(code[start]?.value) && pairs.has(start)) {
        start = pairs.get(start) - 1;
        continue;
      }
      if (code[start]?.kind === "identifier" && code[start - 1]?.value === ".") {
        start -= 2;
        continue;
      }
      break;
    }
    let argument = 0;
    for (let cursor = open + 1; cursor < fn.start; cursor++) {
      if (code[cursor].value === ",") argument++;
      if (["(", "[", "{"].includes(code[cursor].value) && pairs.has(cursor))
        cursor = pairs.get(cursor);
    }
    return { callee: parseExpression(model, start, open), argument };
  }
  return null;
}
function analyzeText(text, options = {}) {
  const uri = options.uri || null,
    uriKey = uri?.toString?.() || "<text>";
  const tokens = tokenize(text),
    code = tokens.filter((t) => t.kind !== "comment");
  const delimiters = pairDelimiters(code);
  const model = {
    text,
    uri,
    uriKey,
    tokens,
    code,
    pairs: delimiters.pairs,
    variables: [],
    functions: [],
    bindings: [],
    imports: [],
    aliases: new Map(),
    importItems: [],
    sourceImports: [],
    importErrors: [],
    objects: new Map(),
    scopes: [
      { id: 0, parent: null, start: 0, end: text.length + 1, kind: "global" },
    ],
    diagnostics: delimiters.diagnostics,
    delimiterErrors: delimiters.diagnostics,
    unclosed: delimiters.unclosed,
  };
  const descriptors = functionDescriptors(model);
  const scopeDescriptors = descriptors.map((fn) => ({
    start: code[fn.paren].offset,
    end: code[fn.end]?.offset ?? text.length + 1,
    kind: "function",
    descriptor: fn,
  }));
  for (let i = 0; i < code.length; i++) {
    if (
      !isCatch(model,i) ||
      code[i + 1]?.value !== "("
    )
      continue;
    const close = model.pairs.get(i + 1),
      body = close !== undefined ? close + 1 : -1;
    if (body >= 0 && code[body]?.value === "{")
      scopeDescriptors.push({
        start: code[i + 1].offset,
        end: code[model.pairs.get(body)]?.offset ?? text.length + 1,
        kind: "catch",
        parameter: code[i + 2],
        errorType: code.slice(model.pairs.get(i-1) ?? i,i).some(token=>
          ["aguarda","await","erro","error"].includes(token.value)) ? "ErrorValue" : undefined,
        body,
      });
  }
  scopeDescriptors.sort((a, b) => a.start - b.start || b.end - a.end);
  const stack = [model.scopes[0]];
  for (const scope of scopeDescriptors) {
    while (stack.length > 1 && scope.start >= stack.at(-1).end) stack.pop();
    scope.id = model.scopes.length;
    scope.parent = stack.at(-1).id;
    model.scopes.push(scope);
    stack.push(scope);
    if (scope.descriptor) scope.descriptor.scopeId = scope.id;
  }
  for (const token of tokens) token.scope = scopeAt(model, token.offset);
  const add = (group, token, extra = {}) => {
    const value = {
      name: token.value,
      offset: token.offset,
      end: token.end,
      scope: token.scope,
      kind: group === "functions" ? "function" : "variable",
      id: `${uriKey}:${token.offset}`,
      uri,
      sourceUri: uri,
      depth: 0,
      availableFrom: token.offset,
      ...extra,
    };
    model[group].push(value);
    return value;
  };
  for (const fn of descriptors) {
    const details = fn.parameters.map((p) => ({
      name: p.name,
      optional: p.optional,
      defaultValue: p.defaultValue,
    }));
    if (fn.nameToken)
      fn.symbol = add("functions", fn.nameToken, {
        scope: model.scopes[fn.scopeId].parent,
        parameters: details.map((p) => p.name),
        parameterDetails: details,
        bodyScope: fn.scopeId,
        asynchronous: fn.asynchronous,
        fullStart: code[fn.start].offset,
        fullEnd: code[fn.end]?.end ?? text.length,
        returnExpressions: [],
      });
    const context = callbackContext(model, fn);
    for (
      let parameterIndex = 0;
      parameterIndex < fn.parameters.length;
      parameterIndex++
    ) {
      const parameter = fn.parameters[parameterIndex];
      add("variables", parameter.token, {
        scope: fn.scopeId,
        parameter: true,
        optional: parameter.optional,
        initializer: parameter.defaultExpression,
        availableFrom: code[fn.paren].offset,
        callbackContext: context && { ...context, parameterIndex },
      });
    }
  }
  for (const scope of scopeDescriptors.filter((s) => s.kind === "catch")) {
    if (scope.parameter?.kind === "identifier")
      add("variables", scope.parameter, {
        scope: scope.id,
        parameter: true,
        catchParameter: true,
        type: scope.errorType,
      });
  }
  for (let i = 0; i < code.length; i++) {
    const token = code[i],
      next = code[i + 1];
    if (["va","let","ins"].includes(token.value) && ["{","["].includes(next?.value)) {
      const close=model.pairs.get(i+1);
      if (close!==undefined && code[close+1]?.value==="<<") {
        const start=close+2, finish=expressionEnd(model,start);
        const source=parseExpression(model,start,finish), seen=new Set();
        let element=0;
        for (let field=i+2;field<close;field++) {
          const name=code[field];
          if (name.value===",") continue;
          if (name.kind!=="identifier") break;
          if (seen.has(name.value)) model.diagnostics.push({...name,code:"extract-duplicate",message:`Nome duplicado na extração: ${name.value}.`});
          seen.add(name.value);
          add("variables",name,{scope:token.scope,constant:false,
            initializer:{kind:"extract",source,key:next.value==="{"?name.value:null,index:element++},
            availableFrom:code[finish-1]?.end ?? name.end,fullStart:token.offset,fullEnd:code[finish-1]?.end ?? name.end});
        }
      }
    }
    if (
      ["va", "let", "ins"].includes(token.value) &&
      next?.kind === "identifier" &&
      code[i - 1]?.value !== "."
    ) {
      const start = code[i + 2]?.value === "=" ? i + 3 : -1;
      const finish = start >= 0 ? expressionEnd(model, start) : start;
      const initializer =
        start >= 0 ? parseExpression(model, start, finish) : null;
      const value = add("variables", next, {
        // `va`, `let` and `ins` are parser/runtime declaration aliases. The
        // runtime permits later assignment for all three spellings.
        constant: false,
        initializer,
        availableFrom: code[finish - 1]?.end ?? next.end,
        fullStart: token.offset,
        fullEnd: code[finish - 1]?.end ?? next.end,
      });
      const anonymous =
        initializer?.kind === "function"
          ? descriptors.find((fn) => fn.paren === initializer.paren)
          : null;
      if (anonymous) {
        value.parameters = anonymous.parameters.map((p) => p.name);
        value.parameterDetails = anonymous.parameters.map((p) => ({
          name: p.name,
          optional: p.optional,
          defaultValue: p.defaultValue,
        }));
        value.bodyScope = anonymous.scopeId;
        value.asynchronous = anonymous.asynchronous;
        value.kind = "function";
        value.returnExpressions = [];
      }
      if (initializer?.kind === "object")
        model.objects.set(next.value, Object.keys(initializer.properties));
    }
    // Named objects are real variable declarations, not additional lexical scopes.
    if (
      token.kind === "identifier" &&
      !reserved.has(token.value) &&
      next?.value === "{" &&
      ![".", ")"].includes(code[i - 1]?.value) &&
      !descriptors.some((fn) => fn.nameToken === token)
    ) {
      const end = model.pairs.get(i + 1);
      const first = code[i + 2];
      if (
        end !== undefined &&
        ((first?.kind === "identifier" && code[i + 3]?.value === ":") ||
          first?.value === "}")
      ) {
        const initializer = parseExpression(model, i + 1, end + 1);
        if (
          initializer?.kind === "object" &&
          !insideDeclarativeBlock(model, i + 1)
        ) {
          add("variables", token, {
            initializer,
            object: true,
            availableFrom: code[end].end,
            fullEnd: code[end].end,
          });
          model.objects.set(token.value, Object.keys(initializer.properties));
        }
      }
    }
    if (["retorne", "return"].includes(token.value)) {
      const scope = model.scopes[token.scope];
      const fn = [...model.functions, ...model.variables].find(
        (s) => s.bodyScope === scope.id,
      );
      if (fn)
        fn.returnExpressions.push(
          parseExpression(model, i + 1, expressionEnd(model, i + 1)),
        );
    }
  }
  parseImports(model, add);
  for (const token of tokens) {
    if (
      (token.kind === "string" ||
        (token.kind === "comment" && token.value.startsWith("/*"))) &&
      !token.closed
    )
      model.diagnostics.push({
        ...token,
        code: "JLS_UNTERMINATED",
        message:
          token.kind === "string"
            ? "String não finalizada."
            : "Comentário de bloco não finalizado.",
      });
  }
  model.diagnostics.push(
    ...model.importErrors.map((error) => ({ ...error, code: "JLS_IMPORT" })),
  );
  return model;
}
function insideDeclarativeBlock(model, index) {
  for (let i = index - 1; i >= 0; i--) {
    if (
      model.code[i].value !== "(" ||
      !["ui", "style", "estilo", "interface"].includes(model.code[i - 1]?.value)
    )
      continue;
    const end = model.pairs.get(i);
    if (end === undefined || end > index) return true;
  }
  return false;
}
function augmentSources(model, visited = new Set()) {
  if (!sourceIndex || visited.has(model.uriKey)) return;
  visited.add(model.uriKey);
  for (const item of model.importItems.filter(item => item.packageImport && item.alias)) {
    const resolved = sourceIndex.resolvePackage(model.uri, item.path);
    item.target = resolved?.document?.uri;
    if (!resolved?.model) {
      model.diagnostics.push({...item, offset: item.targetOffset, end: item.targetEnd,
        code: "JLS_IMPORT", message: resolved?.error || `Pacote indisponível: ${item.path}`});
      continue;
    }
    const binding = model.bindings.find(b => b.offset === item.offset && b.name === item.alias);
    if (binding) binding.packageModel = resolved.model;
  }
  for (const item of model.sourceImports) {
    if (item.alias || !item.path.endsWith(".jls")) continue;
    const resolved = sourceIndex.resolve(model.uri, item.path);
    item.target = resolved?.document?.uri;
    item.error = resolved?.error;
    if (!resolved?.model) {
      model.diagnostics.push({
        ...item,
        code: "JLS_IMPORT",
        message: item.error || `Arquivo importado não encontrado: ${item.path}`,
      });
      continue;
    }
    const dependency = resolved.model;
    if (visited.has(dependency.uriKey)) {
      item.error = `Import circular detectado: ${item.path}`;
      model.diagnostics.push({
        ...item,
        code: "JLS_IMPORT",
        message: item.error,
      });
      continue;
    }
    // Work on a fresh projection so importing in different scopes/documents never
    // mutates another document's cached declarations.
    const projected = {
      ...dependency,
      variables: [...dependency.variables],
      functions: [...dependency.functions],
      bindings: [...dependency.bindings],
      diagnostics: [...dependency.diagnostics],
    };
    augmentSources(projected, new Set(visited));
    for (const group of ["variables", "functions", "bindings"]) {
      for (const symbol of projected[group].filter((s) => s.scope === 0)) {
        if (
          model[group].some((s) => s.id === symbol.id && s.scope === item.scope)
        )
          continue;
        model[group].push({
          ...symbol,
          scope: item.scope,
          availableFrom: item.end,
          imported: true,
          ownerModel: projected,
          importOffset: item.importOffset,
          importEnd: item.end,
        });
      }
    }
  }
}
function isWebModel(model) {
  if (!model.importItems.some(item => item.module === "ui")) return false;
  return model.code.some((token, i, code) =>
    (token.value === "motor" || token.value === "backend") &&
    code[i - 1]?.value === "." && code[i + 1]?.value === "(" &&
    code[i + 2]?.kind === "string" && /^(?:"web"|'web'|web)$/.test(code[i + 2].value) &&
    code[i + 3]?.value === ")"
  );
}
function analyze(document) {
  const key = document.uri.toString(),
    previous = cache.get(key),
    text = document.getText();
  const epoch = sourceIndex?.epoch ?? 0;
  const backend = backendFor(document);
  if (
    previous?.version === document.version &&
    previous.backend === backend &&
    previous.epoch === epoch &&
    previous.text === text
  )
    return previous.symbols;
  const symbols = analyzeText(text, { uri: document.uri });
  symbols.backend = backend === "native" || backend === "wasm"
    ? backend : isWebModel(symbols) ? "wasm" : "native";
  if (sourceIndex && document.uri?.fsPath) {
    try {
      for (const binding of require("./jlb-index").linkedBindings(document.uri.fsPath))
        symbols.bindings.push({ name: binding.alias, module: binding.module, kind: "module",
          scope: 0, offset: 0, end: 0, availableFrom: 0,
          id: symbols.uriKey + ":jlb:" + binding.alias, uri: symbols.uri, imported: true });
    } catch { /* Inaccessible manifests never produce speculative suggestions. */ }
  }
  augmentSources(symbols);
  cache.set(key, {
    version: document.version,
    backend,
    epoch: sourceIndex?.epoch ?? 0,
    text,
    symbols,
  });
  return symbols;
}
function clear(document) {
  cache.delete(document.uri.toString());
}
function clearAll() {
  cache.clear();
}
function setSourceIndex(value) {
  sourceIndex = value;
  clearAll();
}
function setBackendResolver(resolver) {
  backendFor = resolver;
  clearAll();
}
function getSourceIndex() {
  return sourceIndex;
}
function scopeAt(model, offset) {
  let lo = 0,
    hi = model.scopes.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (model.scopes[mid].start <= offset) lo = mid;
    else hi = mid - 1;
  }
  let found = model.scopes[lo];
  while (found.parent !== null && offset > found.end)
    found = model.scopes[found.parent];
  return found.id;
}
function visible(model, offset, group = "variables") {
  const rank = new Map();
  let depth = 0;
  for (
    let id = scopeAt(model, offset);
    id !== null;
    id = model.scopes[id].parent
  )
    rank.set(id, depth++);
  const selected = new Map();
  // Shadowing applies across categories, not separately to variables/modules/functions.
  for (const symbol of [
    ...model.variables,
    ...model.functions,
    ...model.bindings,
  ]) {
    if (
      (symbol.availableFrom ?? symbol.offset) > offset ||
      !rank.has(symbol.scope)
    )
      continue;
    const old = selected.get(symbol.name);
    if (
      !old ||
      rank.get(symbol.scope) < rank.get(old.scope) ||
      (symbol.scope === old.scope &&
        (symbol.availableFrom ?? symbol.offset) >=
          (old.availableFrom ?? old.offset))
    )
      selected.set(symbol.name, symbol);
  }
  const requested = new Set(model[group]);
  return [...selected.values()].filter((s) => requested.has(s));
}
function visibleSymbols(document, position) {
  return visible(analyze(document), document.offsetAt(position));
}
function lookup(model, offset, name) {
  const index = symbolIndex(model),
    rank = new Map();
  let depth = 0;
  for (
    let scope = scopeAt(model, offset);
    scope !== null;
    scope = model.scopes[scope].parent
  )
    rank.set(scope, depth++);
  let result = null;
  for (const symbol of index.get(name) || []) {
    if (
      (symbol.availableFrom ?? symbol.offset) > offset ||
      !rank.has(symbol.scope)
    )
      continue;
    if (
      !result ||
      rank.get(symbol.scope) < rank.get(result.scope) ||
      (symbol.scope === result.scope &&
        (symbol.availableFrom ?? symbol.offset) >=
          (result.availableFrom ?? result.offset))
    )
      result = symbol;
  }
  return result;
}
function symbolIndex(model) {
  const groups = [model.variables, model.functions, model.bindings];
  if (
    model.symbolIndex &&
    groups.every(
      (group, i) =>
        group === model.symbolIndexGroups[i] &&
        group.length === model.symbolIndexLengths[i],
    )
  )
    return model.symbolIndex;
  const index = new Map();
  for (const symbol of groups.flat()) {
    if (!index.has(symbol.name)) index.set(symbol.name, []);
    index.get(symbol.name).push(symbol);
  }
  model.symbolIndex = index;
  model.symbolIndexGroups = groups;
  model.symbolIndexLengths = groups.map((g) => g.length);
  return index;
}
function tokenAt(model, offset, codeOnly = false) {
  const tokens = codeOnly ? model.code : model.tokens;
  if (!tokens.length) return null;
  let lo = 0,
    hi = tokens.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (tokens[mid].offset <= offset) lo = mid;
    else hi = mid - 1;
  }
  if (tokens[lo].offset > offset) return null;
  if (lo > 0 && tokens[lo].offset === offset && tokens[lo - 1].end === offset)
    lo--;
  return { token: tokens[lo], index: lo };
}
function resolveBinding(document, position, name) {
  const symbol = lookup(analyze(document), document.offsetAt(position), name);
  return symbol
    ? symbol.module || null
    : ["system", "time", "tempo"].includes(name)
      ? name
      : null;
}
function isCodeAt(document, position) {
  const offset = document.offsetAt(position);
  const token = tokenAt(analyze(document), offset)?.token;
  return !(
    token &&
    ["comment", "string"].includes(token.kind) &&
    token.offset < offset &&
    (offset < token.end || (offset === token.end && !token.closed))
  );
}
module.exports = {
  analyze,
  analyzeText,
  clear,
  clearAll,
  visible,
  visibleSymbols,
  resolveBinding,
  isCodeAt,
  setSourceIndex,
  setBackendResolver,
  isWebModel,
  getSourceIndex,
  scopeAt,
  lookup,
  pairDelimiters,
  tokenAt,
  symbolIndex,
};
