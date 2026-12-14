const vscode=require("vscode");
const parser=require("../model/parser");
module.exports={provideCodeActions(document,range,context){
  const result=[];
  for(const diagnostic of context.diagnostics || []) {
    if(diagnostic.code!=="deprecated-math") continue;
    const model=parser.analyze(document);
    const imported=model.importItems.find(item=>item.module==="math" && item.targetOffset===document.offsetAt(diagnostic.range.start));
    if(!imported) continue;
    const action=new vscode.CodeAction("Migrar para #calc preservando o nome local",vscode.CodeActionKind.QuickFix);
    action.diagnostics=[diagnostic];
    action.edit=new vscode.WorkspaceEdit();
    action.edit.replace(document.uri,diagnostic.range,imported.alias?"calc":"calc como math");
    result.push(action);
  }
  return result;
}};
