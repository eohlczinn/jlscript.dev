function parameters(node) {
  const values = node.parameterDetails || node.parameters;
  return Array.isArray(values)
    ? values.map((p) => (typeof p === "string" ? { name: p } : p))
    : null;
}
function parameterLabel(p) {
  return (
    p.name +
    (p.optional ? "?" : "") +
    (p.type && p.type !== "ANY" ? ": " + p.type : "")
  );
}
function signatureLabel(name, node) {
  const params = parameters(node);
  return (
    name +
    "(" +
    (params ? params.map(parameterLabel).join(", ") : "…") +
    ")" +
    (node.returnType ? " → " + node.returnType : "")
  );
}
function snippetPreview(snippet) {
  return snippet
    .replace(/\$\{\d+\|([^}]+)\|\}/g, (_, choices) => choices.split(",")[0])
    .replace(/\$\{\d+:([^}]*)\}/g, "$1")
    .replace(/\$\{\d+\}|\$\d+/g, "")
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""))
    .join("\n");
}
function documentation(name, node, snippet) {
  const parts = [];
  if (node.module)
    parts.push("Módulo: `#" + node.module.replace(/^#/, "") + "`");
  if (node.kind === "function" || node.kind === "method" || node.parameters)
    parts.push("```jls\n" + signatureLabel(name, node) + "\n```");
  if (node.documentation && node.documentation !== "Interface pública do runtime JLScript.") parts.push(node.documentation);
  if (node.category) parts.push("**Categoria:** " + node.category + ".");
  if (node.mathematicalDomain) parts.push("**Domínio:** " + node.mathematicalDomain);
  if (node.precision) parts.push("**Precisão:** " + node.precision);
  if (node.limitations && node.limitations !== node.mathematicalDomain) parts.push("**Limitações:** " + node.limitations);
  if (node.version) parts.push("**Calc Engine:** `" + node.version + "`.");
  if (node.returnType) parts.push("**Retorna:** `" + node.returnType + "`.");
  if (node.variadic) parts.push(`**Argumentos:** mínimo ${node.minArgs ?? 0}; aceita argumentos variáveis${node.maxArgs ? ` (limite ${node.maxArgs})` : ""}.`);
  if (typeof node.mutates === "boolean") parts.push(node.mutates ? "**Mutação:** altera a instância original." : "**Mutação:** preserva a instância original.");
  if (node.errors) parts.push("**Possíveis erros:** " + node.errors);
  if (node.compatibility) parts.push("**Compatibilidade** · " + node.compatibility);
  if (node.flowInput) {
    parts.push(`**Pipeline:** entrada inferida \`${node.flowInput}\`${node.flowAdapter ? "; o adaptador reutiliza o método do valor" : "; fornecida como primeiro argumento"}.`);
    parts.push("Cada etapa executa uma vez. Tipo ou argumentos incompatíveis interrompem a cadeia. Funções assíncronas exigem aguarda/await antes do Flow V1.");
    if(node.flowAdapter && node.mutates) parts.push("Altera a mesma instância e a encaminha; o retorno da chamada tradicional do método permanece inalterado.");
  }
  if (node.kind === "module" && node.children) {
    const names = Object.keys(node.children);
    parts.push("**Membros:** " + names.slice(0, 14).map(name => "`" + name + "`").join(", ") +
      (names.length > 14 ? ` e mais ${names.length - 14}. Digite o nome do módulo seguido de ponto para consultar todos.` : "."));
  }
  if (node.aliasOf) parts.push("Alias de `" + node.aliasOf + "`.");
  if (node.example) parts.push("**Exemplo**\n\n```jls\n" + node.example + "\n```");
  if (snippet) parts.push("```jls\n" + snippetPreview(snippet) + "\n```");
  for (const param of parameters(node) || []) {
    if (param.documentation || param.aliases?.length)
      parts.push(
        "`" +
          param.name +
          "`" +
          (param.aliases?.length
            ? " (aliases: " + param.aliases.join(", ") + ")"
            : "") +
          ": " +
          (param.documentation || ""),
      );
  }
  return parts.join("\n\n");
}
module.exports = {
  parameters,
  parameterLabel,
  signatureLabel,
  documentation,
  snippetPreview,
};
