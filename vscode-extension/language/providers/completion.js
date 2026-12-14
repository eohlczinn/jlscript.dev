const vscode = require("vscode");
const parser = require("../model/parser");
const resolution = require("../model/resolution");
const flow = require("../context/flow-context");
const registry = require("../registry/library-registry");
const templates = require("../../snippets/jls.json");
const { signatureLabel, documentation } = require("./presentation");
const { memberContext } = require("../context/member-context");
const { completionContext } = require("../context/completion-context");
const { installedModuleNames } = require("../model/source-index");
const { styleContextAt, styleProperties, stylePropertyPosition, pseudoStateContextAt } = require("../context/style-context");
const { uiContextAt, elementDocumentation, attributeDocumentation, canRenderChildren } = require("../context/ui-context");
function item(name, node, priority, range, snippet) {
  const kinds = vscode.CompletionItemKind;
  const kind =
    node.kind === "module"
      ? kinds.Module
      : node.kind === "property" || node.kind === "field"
        ? kinds.Property
        : node.kind === "constant"
          ? kinds.Constant
          : node.kind === "method"
            ? kinds.Method
            : node.kind === "function"
              ? kinds.Function
              : node.kind === "keyword"
                ? kinds.Keyword
                : node.kind === "snippet"
                  ? kinds.Snippet
                  : kinds.Variable;
  const result = new vscode.CompletionItem(name, kind);
  result.range = range;
  result.sortText = String(priority).padStart(2, "0") + "_" + name;
  result.detail =
    node.kind === "method" || node.kind === "function"
      ? signatureLabel(name, node)
      : node.type || node.module || ({ keyword: "Palavra-chave JLScript", snippet: "Estrutura JLScript", module: "Biblioteca JLScript" }[node.kind] || node.kind);
  if (node.deprecated) {
    result.detail = "DeprecatedModuleWarning · " + result.detail;
    if (vscode.CompletionItemTag)
      result.tags = [vscode.CompletionItemTag.Deprecated];
  }
  // CompletionItem.detail survives VS Code's provider RPC. labelDetails is an
  // LSP field, not a CompletionItem API property, and was silently discarded.
  if (node.module && result.detail !== node.module)
    result.detail += " · " + node.module;
  if (node.documentation || node.parameters || snippet)
    result.documentation = new vscode.MarkdownString(
      documentation(name, node, snippet),
    );
  if (snippet) result.insertText = new vscode.SnippetString(snippet);
  else if (["function", "method"].includes(node.kind))
    result.insertText = new vscode.SnippetString(name + "($0)");
  return result;
}
function rangeFor(document, start, end) {
  const suffix = document.getText().slice(end).match(/^[A-Za-z0-9_]*/)[0];
  return new vscode.Range(document.positionAt(start), document.positionAt(end + suffix.length));
}
function preserveCall(document, candidate) {
  if (![vscode.CompletionItemKind.Function, vscode.CompletionItemKind.Method].includes(candidate.kind))
    return candidate;
  const after = document.getText().slice(document.offsetAt(candidate.range.end));
  if (/^[ \t]*\(/.test(after)) candidate.insertText = candidate.label;
  else candidate.command = { command: "editor.action.triggerParameterHints", title: "Mostrar parâmetros" };
  return candidate;
}
function keywords() {
  return Array.isArray(registry.keywords)
    ? registry.keywords
    : Object.keys(registry.keywords || {});
}
function templateItems(prefix, range, context) {
  const result = new Map();
  for (const value of Object.values(templates)) {
    const prefixes = Array.isArray(value.prefix)
      ? value.prefix
      : [value.prefix];
    for (const name of prefixes) {
      if (
        !name ||
        (name.startsWith("jls-") && !prefix.startsWith("jls-")) ||
        !name.startsWith(prefix)
      )
        continue;
      if (
        !context.allowsTemplate(name) ||
        (registry.keywords?.[name] &&
          !context.allowsKeyword(registry.keywords[name]))
      )
        continue;
      let body = value.body.join("\n");
      if (context.expression && ["lista", "objeto"].includes(name))
        body = body.replace(/^(?:va|let|ins)\s+\$\{\d+:[^}]+\}\s*=\s*/, "");
      result.set(
        name,
        item(
          name,
          {
            kind: registry.keywords?.[name] ? "keyword" : "snippet",
            documentation: value.description,
          },
          6,
          range,
          body,
        ),
      );
    }
  }
  return result;
}
module.exports = {
  provideCompletionItems(document, position, cancellation) {
    if (cancellation?.isCancellationRequested) return [];
    const offset = document.offsetAt(position);
    const before = document.getText().slice(0, offset);
    const model = parser.analyze(document);
    const scopedImport = model.importItems.find(item => item.packageImport &&
      item.targetOffset < offset && offset <= item.targetEnd);
    if (scopedImport) {
      const start = scopedImport.targetOffset + 1;
      const end = scopedImport.targetEnd - Number(Boolean(scopedImport.token.closed));
      const prefix = document.getText().slice(start, offset);
      const range = new vscode.Range(document.positionAt(start), document.positionAt(end));
      return installedModuleNames(document.uri).filter(name => name.startsWith(prefix))
        .map(name => item(name, {kind: "module"}, 0, range));
    }
    if (!parser.isCodeAt(document, position)) return [];
    let currentWord = before.match(/[A-Za-z_][A-Za-z0-9_-]*$/)?.[0] || "";
    let replace = rangeFor(document, offset - currentWord.length, offset);
    const importing = before.match(
      /\bimport\s*(?:\[\s*)?(?:#[A-Za-z_]\w*(?:\s+(?:como|as)\s+[A-Za-z_]\w*)?\s*,\s*)*#(\w*)$/,
    );
    if (importing) {
      const range = rangeFor(
        document,
        offset - importing[1].length - 1,
        offset,
      );
      return registry.imports
        .filter((name) => name.startsWith(importing[1]))
        .map((name) =>
          item(
            "#" + name,
            {
              kind: "module",
              documentation: registry.roots[name]?.documentation,
              deprecated: registry.deprecatedModules?.[name]?.deprecated,
            },
            registry.deprecatedModules?.[name] ? 9 : 0,
            range,
          ),
        );
    }
    if (/\bimport\s+(?:\[\s*)?#[A-Za-z_]\w*\s+(?:como|as)\s*$/.test(before))
      return [
        item(
          "alias",
          {
            kind: "variable",
            documentation: "Nome local escolhido por você para o módulo.",
          },
          0,
          replace,
          "${1:alias}",
        ),
      ];
    const flowContext=flow.stageAt(model,offset-currentWord.length);
    if(flowContext && (model.code[flowContext.start]?.offset ?? offset)===offset-currentWord.length)
      return [...flow.suggestions(model,flowContext)].filter(([name])=>name.startsWith(currentWord))
        .map(([name,node])=>preserveCall(document,item(name,node,0,replace)));
    const extracted=flow.extractProperties(model,offset-currentWord.length);
    if(extracted) return extracted.filter(([name])=>name.startsWith(currentWord))
      .map(([name,node])=>item(name,node,0,replace,name));
    const member = memberContext(model, offset);
    if (member) {
      const resolved = resolution.member(document, position, member.chain);
      const node = resolved?.value;
      if (!node?.children) return [];
      const range = rangeFor(document, offset - member.prefix.length, offset);
      return Object.entries(node.children)
        .filter(([name]) => name.startsWith(member.prefix))
        .map(([name, value]) => preserveCall(document, item(name, {
          ...value,
          module: value.module || (resolved.module ? "#" + resolved.module : undefined),
        }, 0, range)));
    }
    const uiContext = uiContextAt(model, offset, currentWord);
    if (uiContext) {
      const after = document.getText().slice(document.offsetAt(replace.end));
      if (uiContext.kind === "attribute")
        return Object.entries(registry.ui.attributes)
          .filter(([name, value]) => name.startsWith(currentWord) &&
            (!value.elements.length || value.elements.includes(uiContext.element)) &&
            !uiContext.used.has(value.aliasOf || name))
          .map(([name, value]) => item(name, { kind: "property", type: value.kind,
            documentation: attributeDocumentation(name, value) }, 0, replace,
            /^[ \t]*=/.test(after) || value.kind === "Boolean" ? name : `${name}=$0`));
      if (uiContext.parent && !canRenderChildren(uiContext.parent)) return [];
      return Object.entries({ ...registry.ui.elements, ...Object.fromEntries(
        Object.entries(registry.ui.aliases).map(([name, canonical]) => [name, registry.ui.elements[canonical]])) })
        .filter(([name, value]) => name.startsWith(currentWord) && (value.webSupported ?? value.nativeSupported) &&
          (!uiContext.parent?.allowedChildren || uiContext.parent.allowedChildren.includes(registry.ui.aliases[name] || name)))
        .map(([name, value]) => item(name, { kind: "snippet", type: "Elemento UI · " + value.category,
          documentation: elementDocumentation(name, value) }, 0, replace,
          /^[ \t]*[({=]/.test(after) ? name : canRenderChildren(value) && (value.category === "container" || value.allowedChildren?.length)
            ? `${name} {\n\t$0\n}` : value.acceptsText ? `${name}($0)` : name));
    }
    if (/\bimport\b[^\n;]*$/.test(before)) return [];
    // After a declaration keyword the next token is a new user-chosen name,
    // not a statement, library API or control-flow keyword.
    if (/(?:^|[\n;{}])\s*(?:va|let|ins|func)\s+[A-Za-z_\w]*$/.test(before))
      return [];
    if (/\b(?:como|as)\s+[A-Za-z_\w]*$/.test(before)) return [];
    const pseudoStates = pseudoStateContextAt(model, offset, currentWord);
    if (pseudoStates) return pseudoStates.map(name => item(name, {
      kind: "property", type: "Pseudoestado CSS",
      documentation: `Estado visual \`${name}\` no seletor da folha de estilos.`,
    }, 0, replace, name));
    const context = completionContext(model, offset, currentWord);
    if (context.expression && currentWord.includes("-")) {
      currentWord = currentWord.match(/[A-Za-z_]\w*$/)?.[0] || "";
      replace = rangeFor(document, offset - currentWord.length, offset);
    }
    const result = new Map();
    const add = (completion) => {
      if (!result.has(completion.label))
        result.set(completion.label, preserveCall(document, completion));
    };
    const styleContext = styleContextAt(model, offset);
    for(const [name,node] of Object.entries(registry.nativeConstants || {}))
      if(name.startsWith(currentWord)) add(item(name,node,0,replace,name));
    if (styleContext && stylePropertyPosition(model, offset - currentWord.length)) {
      for (const property of styleProperties(styleContext, currentWord))
        add(item(property.name, {
          kind: "property",
          type: property.type,
          documentation: property.description,
        }, 0, replace, /^[ \t]*[:=(]/.test(document.getText().slice(document.offsetAt(replace.end)))
          ? property.name : property.kind === "State" ? `${property.name}${["terminal", "ui", "hover", "focus", "foco", "active", "ativo"].includes(property.name) ? "" : ":"} {\n\t$0\n}` : `${property.name}: $0`));
      // Ordinary language statements are not valid style property names.
      if (result.size) return [...result.values()];
    }
    for (const symbol of parser.visibleSymbols(document, position))
      if (symbol.name.startsWith(currentWord))
        add(
          item(
            symbol.name,
            { ...symbol, kind: symbol.constant ? "constant" : "variable" },
            symbol.parameter ? 1 : 0,
            replace,
          ),
        );
    for (const symbol of parser.visible(model, offset, "functions"))
      if (symbol.name.startsWith(currentWord))
        add(item(symbol.name, { ...symbol, kind: "function" }, 2, replace));
    for (const symbol of parser.visible(model, offset, "bindings"))
      if (symbol.name.startsWith(currentWord))
        add(
          item(
            symbol.name,
            { kind: "module", module: "#" + symbol.module },
            3,
            replace,
          ),
        );
    // Offer discoverable, executable calls only from imports visible here.
    // Keep the receiver in the inserted text: an imported module does not
    // inject all its functions into the global runtime scope.
    if (currentWord.length >= 2)
      for (const binding of parser.visible(model, offset, "bindings")) {
        const root = registry.getRoot(binding.module);
        for (const [name, value] of Object.entries(root?.children || {})) {
          if (!name.startsWith(currentWord)) continue;
          const qualified = binding.name + "." + name;
          const candidate = item(qualified, {
            ...value,
            module: "#" + binding.module,
          }, 3, replace);
          candidate.filterText = name + " " + qualified;
          add(candidate);
        }
      }
    for (const [name, value] of Object.entries(registry.builtins || {}))
      if (name.startsWith(currentWord)) add(item(name, value, 4, replace));
    for (const name of registry.globals || [])
      if (name.startsWith(currentWord))
        add(
          item(
            name,
            {
              ...registry.getRoot(name),
              module:
                registry.getRoot(name)?.kind === "constant" ? undefined : name,
            },
            4,
            replace,
          ),
        );
    const snippets = templateItems(currentWord, replace, context);
    for (const name of keywords())
      if (
        name.startsWith(currentWord) &&
        context.allowsKeyword(registry.keywords?.[name])
      ) {
        // `func` in an expression denotes an anonymous function, not a named declaration.
        const template =
          context.expression && name === "func"
            ? snippets.get("func-anonima")
            : snippets.get(name);
        if (template && template.label !== name) {
          const anonymous = Object.values(templates).find(
            (value) => value.prefix === "func-anonima",
          );
          add(
            item(
              name,
              { kind: "keyword", documentation: anonymous.description },
              5,
              replace,
              anonymous.body.join("\n"),
            ),
          );
        } else add(template || item(name, { kind: "keyword" }, 5, replace));
      }
    for (const value of snippets.values()) add(value);
    return [...result.values()];
  },
};
