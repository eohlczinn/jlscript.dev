"use strict";
const fs=require("fs"),path=require("path");
const root=path.resolve(__dirname,"../..");
const metadata=require("./generate-library-metadata").generate();
const source=fs.readFileSync(path.join(root,"src/std/calc/calc_functions.def"),"utf8");
const scopes={root:metadata.roots.calc,stats:metadata.roots.calc.children.estatistica,linear:metadata.roots.calc.children.algebraLinear,probability:metadata.roots.calc.children.probabilidade,finance:metadata.roots.calc.children.financeiro,units:metadata.roots.calc.children.unidades,optimization:metadata.roots.calc.children.otimizar};
const owners={root:'calc',stats:'calc.estatistica',linear:'calc.algebraLinear',probability:'calc.probabilidade',finance:'calc.financeiro',units:'calc.unidades',optimization:'calc.otimizar'};
const lines=['# Calc Engine V2 — referência pública','',
'Gerado pelo registro executável `src/std/calc/calc_functions.def` e metadados do editor. Regenerar: `node vscode-extension/scripts/generate-calc-docs.js`. Estado: 2.0.0-dev, complete=false.','',
'As APIs matemáticas herdadas do Core mantêm seus contratos anteriores. Esta referência enumera as operações registradas pelo Calc Engine. Para contexto, precisão e convenções consulte README.md e os guias por área. Argumentos nomeados usam os nomes canônicos apresentados, também nos aliases EN.',''];
for(const match of source.matchAll(/JLS_CALC\((\w+),\s*\w+,\s*"([^"]+)",\s*"([^"]+)"/g)){
  const [,scope,pt,en]=match,node=scopes[scope].children[pt];
  const parameters=node.parameterDetails.map(p=>p.name+(p.optional?'?':'')).join(', ');
  lines.push('## '+owners[scope]+'.'+pt,'',
    '`'+owners[scope]+'.'+pt+'('+parameters+') → '+node.returnType+'`','',
    'Alias: `'+en+'`. Categoria: '+node.category+'. Calc Engine '+node.version+'.','',
    node.documentation,'','Precisão: '+node.precision,'',
    ...node.parameterDetails.map(p=>'- `'+p.name+'`'+(p.optional?' (opcional)':'')+': '+p.documentation),'',
    '```jls','import #calc','mostrar('+node.example+')','```','',
    'Erros: '+node.errors,'');
}
fs.writeFileSync(path.join(root,'docs/calc/API.md'),lines.join('\n')+'\n');
console.log('Calc API generated from executable catalog.');
