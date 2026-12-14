const vscode = require("vscode");
const parser = require("../model/parser");
const resolution = require("../model/resolution");
const registry = require("../registry/library-registry");
const flow = require("../context/flow-context");
module.exports = function diagnostics(document) {
  const model = parser.analyze(document),
    errors = [],
    seen = new Set();
  function add(token, message, code, warning=false) {
    const key = token.offset + ":" + message;
    if (seen.has(key)) return;
    seen.add(key);
    const diagnostic = new vscode.Diagnostic(
      new vscode.Range(
        document.positionAt(token.offset),
        document.positionAt(token.end),
      ),
      message,
      warning ? vscode.DiagnosticSeverity.Warning : vscode.DiagnosticSeverity.Error,
    );
    diagnostic.source = "JLScript";
    diagnostic.code = code;
    errors.push(diagnostic);
  }
  for(const imported of model.importItems || [])
    if(imported.module==="math") add({...imported,offset:imported.targetOffset,end:imported.targetEnd},
      "#math é compatibilidade temporária. Use matemática nativa ou #calc.","deprecated-math",true);
  for(let i=0;i<model.code.length;i++) {
    const token=model.code[i];
    if(token.value!==">>") continue;
    const target=model.code[i+1];
    if(!target || target.kind!=="identifier") continue;
    const context=flow.stageAt(model,target.offset);
    const stage=flow.targetAt(model,target.offset,target.end);
    const name=registry.flow?.adapterAliases?.[target.value] || target.value;
    const knownAdapter=Object.values(registry.types).some(type=>type.children?.[name]?.kind==="method");
    if(context?.input && stage && !flow.compatible(stage.node,context.input,stage.node.flowAdapter))
      add(target,`Entrada ${flow.typeOf(context.input)} incompatível com ${target.value}().`,"flow-type");
    else if(context?.input && !stage && knownAdapter && !parser.lookup(model,target.offset,target.value))
      add(target,`${target.value}() não é um adaptador de ${flow.typeOf(context.input)}.`,"flow-type");
  }
  for (const binding of model.bindings)
    if (binding.module && !registry.imports.includes(binding.module))
      add(
        binding,
        "Módulo desconhecido '#" + binding.module + "'.",
        "unknown-module",
      );
  for (const imported of model.sourceImports || [])
    if (imported.error) add(imported, imported.error, "source-import");
  for (const problem of model.importErrors || [])
    if (problem.message) add(problem, problem.message, "source-import");
  for (const problem of model.diagnostics || [])
    if (problem.message && Number.isInteger(problem.offset))
      add(problem, problem.message, problem.code || "syntax");
  const tokens = model.tokens.filter(
    (t) => !["comment", "string"].includes(t.kind),
  );
  for (let i = 0; i < tokens.length - 2; i++) {
    const root = tokens[i];
    if (
      root.kind !== "identifier" ||
      tokens[i + 1].value !== "." ||
      tokens[i + 2].kind !== "identifier" ||
      tokens[i - 1]?.value === "."
    )
      continue;
    const pos = document.positionAt(root.end);
    const resolved = resolution.member(document, pos, root.value);
    if (!resolved) {
      const local = resolution.symbol(document, pos, root.value);
      if (!local && !registry.builtins?.[root.value])
        add(
          root,
          "Identificador não definido: '" + root.value + "'.",
          "undefined-name",
        );
      continue;
    }
    let current = resolved.value,
      chain = root.value;
    for (
      let p = i + 1;
      tokens[p]?.value === "." && tokens[p + 1]?.kind === "identifier";
      p += 2
    ) {
      const member = tokens[p + 1];
      if (!current?.children) break; // Dynamic or unknown type: absence isn't proof of error.
      if (!Object.hasOwn(current.children, member.value)) {
        add(
          member,
          "'" +
            (resolved.module ? "#" + resolved.module : chain) +
            "' não possui membro '" +
            member.value +
            "'.",
          "unknown-member",
        );
        break;
      }
      current = current.children[member.value];
      chain += "." + member.value;
    }
  }
  return errors;
};
