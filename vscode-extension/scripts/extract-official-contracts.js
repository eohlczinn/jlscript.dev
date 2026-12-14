"use strict";

// Read helper registrations and dispatch contracts from the runtime itself.
// This module emits the same catalog for the editor and native JLShell header.
module.exports = function ({metadata:m,read,tokenize,args,strings,source,extractModule,inferReturn,collectHelpers,specNode}) {
  const type = name => (m.types[name] ||= {kind:"type",children:{}});
  const method = (parameters,returnType,documentation,location) => ({kind:"method",parameters,minArgs:parameters.filter(p=>!p.optional).length,maxArgs:parameters.length,signatureKnown:true,returnType,documentation,...(location?{source:location}:{})});
  const prop = valueType => ({kind:"property",valueType});
  for (const [relative,root] of [["std/cli/cli_terminal.cpp",m.roots.cli],["std/fs/fs_operations.cpp",m.roots.fs],["std/whatsapp/whatsapp_local.cpp",m.roots.whatsapp]]) {
    extractModule(relative,{module:root});
  }
  // The filesystem's add(name, alias, ParameterSpecs, callback) helper.
  const relative="std/fs/fs_operations.cpp",text=read(relative),stream=tokenize(text),helpers=collectHelpers(stream);
  const expressionParameters = expression => {
    const result=[];
    const tokens=tokenize(expression);
    for(let i=0;i<tokens.tokens.length;i++) {
      const token=tokens.tokens[i];
      if(tokens.tokens[i+1]?.value!=="(")continue;
      const values=args(tokens,i+1),body=helpers.get(token.value);
      if(!body)continue;
      const p=body.match(/ParameterSpec(?:\s+\w+)?\s*\(\s*(name|"[^"]+")\s*,\s*\{\s*ValueType::(\w+)/);
      if(!p)continue;
      result.push({name:p[1]==="name"?strings(values[0])[0]:strings(p[1])[0],type:{STRING:"string",OBJECT:"object"}[p[2]]||"unknown",optional:/\.optional\(/.test(body)});
      i=tokens.pairs.get(i+1)??i;
    }
    return result;
  };
  for(let i=0;i<stream.tokens.length;i++) {
    if(stream.tokens[i].value!=="add"||stream.tokens[i+1]?.value!=="(")continue;
    const values=args(stream,i+1);if(values.length!==4)continue;
    let names=strings(values[0]),aliases=strings(values[1]);
    if(!names.length) {
      const prefix=text.slice(0,stream.tokens[i].start),loop=prefix.slice(prefix.lastIndexOf("for ("));
      const pairs=[...loop.matchAll(/\{\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\}/g)];names=pairs.map(p=>p[1]);aliases=pairs.map(p=>p[2]);
    }
    const parameters=expressionParameters(values[2]);
    const node=method(parameters,inferReturn(values[3],helpers)||(/listPaths/.test(values[3])?"list":"unknown"),"Operacao de filesystem; caminhos validados pelo servico nativo.",source(relative,text,stream.tokens[i].start));
    names.forEach((name,index)=>{m.roots.fs.children[name]=node;const alias=aliases[index];if(alias&&alias!==name)m.roots.fs.children[alias]={...node,aliasOf:name};});
  }
  for(const root of [m.roots.cli,m.roots.json])for(const node of Object.values(root.children))if(node.returnType==="native")delete node.returnType;
  const fsWatch=m.roots.fs.children.observar;
  if(fsWatch){fsWatch.returnType="FileWatcher";const callback=fsWatch.parameters?.find(p=>p.type==="function");if(callback)callback.callbackParameters=["FsEvent"];m.roots.fs.children.watch={...fsWatch,aliasOf:"observar"};}
  type("FsEvent").children=Object.fromEntries(["tipo","type","caminho","path","anterior","previous"].map(k=>[k,prop(["anterior","previous"].includes(k)?"string|null":"string")]));
  for(const name of ["eArquivo","isFile","ePasta","isDirectory"])type("FileInfo").children[name]=prop("boolean");
  m.roots.fs.children.pasta.call=method([{name:"path",type:"string"}],"string","Diretorio pai do caminho.");
  m.roots.fs.children.folder.call=m.roots.fs.children.pasta.call;
  const terminalText=read("std/cli/cli_terminal.cpp");
  for(const match of terminalText.matchAll(/\{\s*"([^"]+)"\s*,\s*ColorToken::\w+\s*\}/g))m.roots.cli.children[match[1]]=method([{name:"text",type:"string"}],"string","Aplica uma cor respeitando a configuracao do terminal.",source("std/cli/cli_terminal.cpp",terminalText,match.index));
  // Dynamic CLI callbacks expose the context created by CliApp, not global names.
  const app=type("CliApp"),command=type("CliCommandDefinition");
  for(const name of ["criar","create"])m.roots.cli.children[name].returnType="CliApp";
  for(const name of ["comando","command"])if(app.children[name])app.children[name].returnType="CliCommandDefinition";
  for(const name of ["executar","action","handle"])if(command.children[name])command.children[name].parameters=[{name:"callback",type:"function",callbackParameters:["CliContext"]}];
  // Keep the callback context in the editor derived from the native object.
  // Do not expose these helpers as global functions: they only exist inside a
  // callback registered with CliCommandDefinition.executar/action/handle.
  const contextFile="std/cli/cli_context.cpp",contextText=read(contextFile);
  const contextMethod=(names,parameters,returnType,documentation)=> {
    const position=Math.max(0,contextText.indexOf(`name == \"${names[0]}\"`));
    const node=method(parameters,returnType,documentation,source(contextFile,contextText,position));
    return Object.fromEntries(names.map(name=>[name,name===names[0]?{...node}:{...node,aliasOf:names[0]}]));
  };
  const context=type("CliContext");
  context.children={
    comando:prop("string"),command:prop("string"),
    args:prop("object"),opcoes:prop("object"),options:prop("object"),flags:prop("object"),
    cwd:prop("string"),diretorio:prop("string"),
    cancelado:prop("boolean"),cancelled:prop("boolean"),
    codigo:prop("number"),exitCode:prop("number"),
    ...contextMethod(["numero","number"],[{name:"nome",type:"string"},{name:"padrao",type:"number",optional:true}],"number","Lê um argumento ou opção numérica validada."),
    ...contextMethod(["texto","text"],[{name:"nome",type:"string"},{name:"padrao",type:"string",optional:true}],"string","Lê um argumento ou opção textual validada."),
    ...contextMethod(["flag"],[{name:"nome",type:"string"},{name:"padrao",type:"boolean",optional:true}],"boolean","Lê uma flag booleana validada."),
    ...contextMethod(["ler","read"],[{name:"prompt",type:"string",optional:true}],"string|null","Exibe o prompt opcional e lê uma linha da entrada da CLI."),
    ...contextMethod(["escrever","write"],[{name:"valor",type:"unknown"}],"null","Escreve uma linha na saída padrão da CLI."),
    ...contextMethod(["erro","error"],[{name:"valor",type:"unknown"}],"null","Escreve uma linha na saída de erro da CLI."),
    ...contextMethod(["sair","exit"],[{name:"codigo",type:"number",optional:true}],"null","Encerra a execução da CLI com código entre 0 e 255."),
    ...contextMethod(["cancelar","cancel"],[],"null","Solicita o cancelamento cooperativo da execução atual."),
    ...contextMethod(["codigoSaida","setExitCode"],[{name:"codigo",type:"number",optional:true}],"null","Define o código de saída sem encerrar imediatamente a sessão.")
  };
  // JSON helper dispatch appends the newValue parameter only for set.
  const jsonText=read("std/json/json_module.cpp");
  for(const pair of jsonText.matchAll(/\{\s*"(obter|definir|remover|tem)"\s*,\s*"([^"]+)"\s*\}/g)) {
    const [pt,en]=[pair[1],pair[2]],node=m.roots.json.children[pt];if(!node)continue;
    if(en==="set"&&node.parameters.length===2)node.parameters.push({name:"newValue",optional:false});
    node.minArgs=node.maxArgs=node.parameters.length;
    delete node.aliasOf;
    node.returnType=en==="has"||en==="remove"?"boolean":"unknown";
    m.roots.json.children[en]={...node,aliasOf:pt};
  }
  // Local WhatsApp dispatch and properties are declared once in this .def.
  const waFile="std/whatsapp/whatsapp_methods.def",wa=read(waFile);
  const kinds=Object.fromEntries([...wa.matchAll(/WA_TYPE\((\w+),\s*(\w+)\)/g)].map(match=>match.slice(1,3)));
  const pending=result=>{
    const key="WhatsAppPending."+result;
    type(key).awaitType=result;
    type(key).children={...m.types.AsyncValue?.children};
    return key;
  };
  for(const match of wa.matchAll(/WA_METHOD\((\w+),\s*(\w+),\s*(\w+),\s*\w+,\s*"([^"]*)",\s*"([^"]*)",\s*"([^"]*)",\s*"([^"]*)"\)/g)) {
    const [,kind,pt,en,signature,names,contract,doc]=match;
    const namesByPosition=names.split(",");
    const parameters=[...signature].map((char,index)=>({name:namesByPosition[index],type:{s:"string",n:"number",o:"object",l:"list",f:"function"}[char],...(char==="f"?{callbackParameters:[contract.slice("event:".length)]}:{})}));
    const result=contract.startsWith("event:")?"null":contract.startsWith("await:")?pending(contract.slice("await:".length)):contract;
    const node=method(parameters,result,doc,source(waFile,wa,match.index));
    type(kinds[kind]).children[pt]=node;if(pt!==en)type(kinds[kind]).children[en]={...node,aliasOf:pt};
  }
  for(const match of wa.matchAll(/WA_PROPERTY\((\w+),\s*(\w+),\s*(\w+),\s*(\w+)\)/g)) {
    const [,kind,pt,en,valueType]=match;for(const name of new Set([pt,en]))type(kinds[kind]).children[name]=prop(valueType);
  }
  for(const name of ["cliente","client"])if(m.roots.whatsapp.children[name])m.roots.whatsapp.children[name].returnType="WhatsAppLocalClient";
  // Task outcome keys come from the bilingual runtime builder, not a second list.
  const taskFile="std/thread/thread_task.cpp",taskText=read(taskFile),outcome=type("ThreadResult");
  for(const match of taskText.matchAll(/put\(\s*"([^"]+)"\s*,\s*"([^"]+)"/g))
    for(const name of new Set(match.slice(1,3)))outcome.children[name]={...prop(["valor","value"].includes(name)?"unknown":["erro","error"].includes(name)?"string|null":"boolean"),source:source(taskFile,taskText,match.index)};
  for(const name of ["esperarResultado","waitResult"])Object.assign(type("ThreadTask").children[name],{returnType:"ThreadResult",parameters:[{name:"timeout",type:"duration|number",optional:true}],minArgs:0,maxArgs:1,documentation:"Aguarda resultado estruturado; timeout nao cancela a tarefa."});
  for(const name of ["esperar","wait"])Object.assign(type("ThreadTask").children[name],{parameters:[{name:"timeout",type:"duration|number",optional:true}],minArgs:0,maxArgs:1,documentation:"Retorna o resultado; no contrato legado false tambem indica timeout. Prefira waitResult para distinguir."});
  for(const name of ["equals","igual","compare","comparar"])type("SqlInteger").children[name].returnType=["equals","igual"].includes(name)?"boolean":"number";

};
