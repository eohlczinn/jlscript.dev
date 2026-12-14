const vscode = require("vscode");
const parser = require("../model/parser");
const resolution = require("../model/resolution");
const flow = require("../context/flow-context");
const registry = require("../registry/library-registry");
const { documentation } = require("./presentation");
const { memberContext } = require("../context/member-context");
const { uiContextAt, elementDocumentation, attributeDocumentation, lastCodeIndex } = require("../context/ui-context");
const { styleContextAt, styleProperties, stylePropertyPosition } = require("../context/style-context");
const operatorHelp = new Map([
  [">>", "Pipeline. Encaminha o resultado para a etapa seguinte."],
  ["<<", "Extract. Seleciona uma propriedade do objeto ou um índice da lista."],
  [">>>", "Deslocamento de bits para a direita."],
  ["<<<", "Deslocamento de bits para a esquerda."],
  ["->", "Corpo de expressão de uma função curta. A expressão fornece o retorno."],
]);

function operatorHover(document, position, model) {
  const offset = document.offsetAt(position);
  let entry = parser.tokenAt(model, offset, true);
  const next = entry && model.code[entry.index + 1];
  if (next?.offset === offset) entry = { token: next, index: entry.index + 1 };
  const token = entry?.token;
  if (token?.kind !== "operator" || offset >= token.end) return null;
  const markdown = new vscode.MarkdownString();
  if (token.value === "?") {
    markdown.appendMarkdown("**JLScript · operador de pergunta**\n\n");
    let start = entry.index;
    for (let index = start - 1; index >= 0; index--) {
      const previous = model.code[index];
      if ([")", "]"].includes(previous.value) && model.pairs.has(index)) {
        start = index = model.pairs.get(index);
        continue;
      }
      if (previous.kind !== "string" && ["&&", "||", "e", "ou", "(", "{", ";"].includes(previous.value)) break;
      start = index;
    }
    const condition = model.text.slice(model.code[start].offset, token.offset).trim();
    if (condition) {
      markdown.appendText("Condição avaliada nesta etapa");
      markdown.appendCodeblock(condition, "jls");
    }
    markdown.appendText("O marcador encerra uma subcondição e não altera o resultado. O bloco depende da condição inteira, incluindo as ligações por “e” e “ou”.");
  } else if (operatorHelp.has(token.value)) {
    markdown.appendCodeblock(token.value, "jls");
    markdown.appendText(operatorHelp.get(token.value));
  } else return null;
  return new vscode.Hover(markdown, new vscode.Range(document.positionAt(token.offset), document.positionAt(token.end)));
}
module.exports = {
  provideHover(document, position, cancellation) {
    if (
      cancellation?.isCancellationRequested ||
      !parser.isCodeAt(document, position)
    )
      return null;
    const model = parser.analyze(document);
    const operator = operatorHover(document, position, model);
    if (operator) return operator;
    const range = document.getWordRangeAtPosition(position);
    if (!range) return null;
    const name = document.getText(range);
    const end = document.offsetAt(range.end);
    const stage=flow.targetAt(model,document.offsetAt(range.start),end);
    if(stage) return new vscode.Hover(new vscode.MarkdownString(documentation(name,stage.node)),range);
    const ui = uiContextAt(model, end, name);
    if (ui) {
      const node = ui.kind === "element" ? registry.ui.elements[registry.ui.aliases[name] || name] : registry.ui.attributes[name];
      if (node) return new vscode.Hover(new vscode.MarkdownString(ui.kind === "element"
        ? elementDocumentation(name, node) : attributeDocumentation(name, node)), range);
    }
    const style = styleContextAt(model, end);
    const following = model.code[lastCodeIndex(model, end) + 1];
    const property = style && stylePropertyPosition(model, document.offsetAt(range.start)) && ["=", ":", "(", "{"].includes(following?.value) && styleProperties(style, name).find(item => item.name === name);
    if (property) return new vscode.Hover(new vscode.MarkdownString(`**${name}** · ${property.type}\n\n${property.description}`), range);
    const member = memberContext(parser.analyze(document), document.offsetAt(range.end));
    const chain = member && `${member.chain}.${name}`;
    const native = chain && resolution.member(document, position, chain);
    if (native)
      return new vscode.Hover(
        new vscode.MarkdownString(
          documentation(chain, { ...native.value, module: native.module }),
        ),
        range,
      );
    if (chain) return null; // Unknown object members are not global built-ins.
    const local = resolution.symbol(document, position, name);
    if (local) {
      const type =
        local.type || resolution.inferredType(document, position, local);
      const text = local.parameters
        ? documentation(local.name, {
            ...local,
            kind: "function",
            documentation: "Função declarada neste projeto.",
          })
        : local.module
          ? documentation(local.name, { ...registry.getRoot(local.module), module: local.module }) +
            "\n\n```jls\nimport #" + local.module + (local.name !== local.module ? " como " + local.name : "") + "\n```"
          : "```jls\n" +
            local.name +
            (type ? " : " + type : "") +
            "\n```\n\n" +
            (local.parameter
              ? "Parâmetro."
              : local.constant
                ? "Vínculo constante."
                : "Variável local.");
      return new vscode.Hover(new vscode.MarkdownString(text), range);
    }
    const builtin = registry.builtins?.[name] || registry.nativeConstants?.[name];
    if (builtin)
      return new vscode.Hover(
        new vscode.MarkdownString(documentation(name, builtin)),
        range,
      );
    return null;
  },
};
