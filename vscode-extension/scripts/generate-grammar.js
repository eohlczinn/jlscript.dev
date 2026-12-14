"use strict";

// Generate only schema-dependent rules; preserve the hand-written string,
// comment and delimiter grammar. Themes keep control of the actual colors.
const fs = require("fs");
const path = require("path");
module.exports = function updateGrammar(metadata, check = false) {
  const filename = path.resolve(__dirname, "../syntaxes/jls.tmLanguage.json");
  const original = fs.readFileSync(filename, "utf8"), grammar = JSON.parse(original);
  const names = values => values.sort((a,b) => b.length - a.length || a.localeCompare(b)).join("|");
  const escape = lexeme => lexeme.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
  const symbols = Object.entries(metadata.operators)
    .filter(([, entry]) => !entry.word)
    .map(([lexeme]) => lexeme)
    .sort((a,b) => b.length - a.length || (a < b ? -1 : a > b ? 1 : 0));
  grammar.repository.operators = {
    patterns: [{ match: symbols.map(escape).join("|"), name: "keyword.operator.jls" }],
  };
  const tags = names([...Object.keys(metadata.ui.elements), ...Object.keys(metadata.ui.aliases)]);
  const attributes = names(Object.keys(metadata.ui.attributes));
  const properties = names(Object.keys(metadata.style.properties));
  const pseudoStates = names([...metadata.ui.pseudoStates, ...Object.keys(metadata.ui.pseudoAliases)]);
  const nested = body => ({ begin: "\\{", end: "\\}", patterns: [{ include: body }] });
  grammar.repository["ui-block"] = {
    begin: "\\.\\s*(ui)\\s*\\(\\s*\\{", end: "\\}\\s*\\)",
    beginCaptures: { "1": {name:"entity.name.function.member.jls"} },
    patterns: [{ include: "#ui-body" }],
  };
  grammar.repository["ui-body"] = { patterns: [
    {include:"#comments"}, {include:"#strings"},
    {name:"entity.other.attribute-name.jls",match:`\\b(${attributes})\\b(?=\\s*=)`},
    {name:"entity.name.tag.jls",match:`\\b(${tags})\\b(?=\\s*(?:[({=;}]|$))`},
    nested("#ui-body"),
    ...["constants","numbers","functions","operators","punctuation"].map(name=>({include:"#"+name})),
  ] };
  grammar.repository["style-block"] = {
    begin:"\\.\\s*(style)\\s*(?:\\(\\s*)?\\{", end:"\\}\\s*\\)?",
    beginCaptures:{"1":{name:"entity.name.function.member.jls"}},
    patterns:[{include:"#style-body"}],
  };
  grammar.repository["style-body"] = {patterns:[
    {include:"#comments"}, {include:"#strings"},
    {name:"constant.other.color.rgb-value.jls",match:"#[0-9A-Fa-f]{3,8}\\b(?!\\s*(?::[A-Za-z_-][A-Za-z0-9_-]*\\s*)?\\{)"},
    {name:"entity.other.attribute-name.pseudo-class.jls",match:`:(${pseudoStates})\\b(?=\\s*\\{)`},
    {name:"support.type.property-name.jls",match:`\\b(${properties})\\b(?=\\s*[:=({])`},
    {name:"entity.other.attribute-name.class.jls",match:"[.#][A-Za-z_][A-Za-z0-9_-]*"},
    nested("#style-body"),
    ...["constants","numbers","functions","operators","punctuation"].map(name=>({include:"#"+name})),
  ]};
  grammar.patterns = grammar.patterns.filter(rule=>!["#ui-block","#style-block"].includes(rule.include));
  const at = grammar.patterns.findIndex(rule=>rule.include==="#imports");
  grammar.patterns.splice(at,0,{include:"#ui-block"},{include:"#style-block"});
  grammar.repository.functions.patterns[0] = {name:"support.function.builtin.jls", match:`\\b(${names(Object.keys(metadata.builtins))})\\b(?=\\s*\\()`};
  const text = JSON.stringify(grammar,null,2)+"\n";
  if (check && original !== text) throw new Error("Syntax grammar is stale. Run npm run generate:metadata.");
  if (!check && original !== text) fs.writeFileSync(filename,text);
};
