const parser = require("../model/parser");
const resolution = require("../model/resolution");
const registry = require("../registry/library-registry");
const {parseExpression}=require("../model/expressions");
const continuing=new Set([">>","+","-","*","/","%","&&","||","==","!=","<",">","<=",">="]);
function inputStart(model,end) {
  const {code,pairs}=model;
  for(let i=end-1;i>=0;i--) {
    if(i+1<end && code[i].line<code[i+1].line && !continuing.has(code[i].value) && !continuing.has(code[i+1].value)) return i+1;
    if ([")","]","}"].includes(code[i].value) && pairs.has(i)){i=pairs.get(i);continue;}
    if (["=",";","(","[","{",",","retorne","return"].includes(code[i].value)) return i+1;
  }
  return 0;
}
function stageAt(model,offset) {
  const {code}=model;
  let start=code.findIndex(t=>t.offset>=offset);
  if(start<0) start=code.length;
  while(start>=2 && code[start-1]?.value==="." && code[start-2]?.kind==="identifier") start-=2;
  const pipe=start-1;
  if(code[pipe]?.value!==">>") return null;
  const expression=parseExpression(model,inputStart(model,pipe),pipe);
  const input=resolution.inference(model,expression,code[pipe].offset);
  return {input,expression,start,pipe,offset:code[pipe].offset};
}
function typeOf(value){return value?.valueType || value?.type;}
function compatible(node,input,adapter=false) {
  if(!node || !["function","method"].includes(node.kind)) return false;
  if(adapter) return true;
  if(node.maxArgs===0) return false;
  const expected=node.parameters?.[0]?.type?.toLowerCase(), received=typeOf(input)?.toLowerCase();
  if(!expected || expected==="any" || !received) return true;
  return expected.split("|").map(x=>x.trim()).includes(received);
}
function suggestions(model,context) {
  const results=new Map();
  for(const [name,node] of Object.entries(registry.builtins)) if(compatible(node,context.input)) results.set(name,{...node,flowInput:typeOf(context.input)});
  for(const fn of parser.visible(model,context.offset,"functions")) {
    if(!fn.asynchronous && fn.parameters.length) results.set(fn.name,{...fn,kind:"function",flowInput:typeOf(context.input)});
  }
  // Bindings shadow Core names and adapters, including non-callable values.
  for(const variable of parser.visible(model,context.offset,"variables")) {
    results.delete(variable.name);
    if(variable.parameters?.length && !variable.asynchronous) results.set(variable.name,{...variable,kind:"function",flowInput:typeOf(context.input)});
  }
  for(const [name,node] of Object.entries(context.input?.children || {})) {
    if(!results.has(name) && !parser.lookup(model,context.offset,name) && compatible(node,context.input,true))
      results.set(name,{...node,flowAdapter:true,flowInput:typeOf(context.input),returnType:node.mutates?typeOf(context.input):node.returnType});
  }
  for(const [name,target] of Object.entries(registry.flow?.adapterAliases || {})) if(results.has(target)) results.set(name,{...results.get(target),aliasOf:target});
  return results;
}
function targetAt(model,offset,end) {
  const context=stageAt(model,offset);
  if(!context)return null;
  const finish=model.code.findIndex(t=>t.offset>=end);
  const target=parseExpression(model,context.start,finish<0?model.code.length:finish);
  const node=resolution.flowTarget(model,context.input,target,context.offset);
  return node ? {...context,node:{...node,flowInput:typeOf(context.input)}} : null;
}
function extractProperties(model,offset) {
  const {code,pairs}=model;
  let open=-1;
  for(let i=code.length-1;i>=0;i--) if(code[i].value==="{" && code[i].offset<offset &&
    (pairs.get(i)===undefined || code[pairs.get(i)]?.offset>=offset)){open=i;break;}
  if(open<1 || !["va","let","ins"].includes(code[open-1]?.value)) return null;
  const close=pairs.get(open);
  if(close===undefined || code[close+1]?.value!=="<<") return null;
  const {expressionEnd}=require("../model/expressions");
  const source=parseExpression(model,close+2,expressionEnd(model,close+2));
  const value=resolution.inference(model,source,code[close+1].offset);
  const used=new Set(code.slice(open+1,close).filter(t=>t.kind==="identifier" && t.end<offset).map(t=>t.value));
  return Object.entries(value?.children || {}).filter(([name,node])=>node.kind==="property" && !used.has(name));
}
module.exports={stageAt,targetAt,suggestions,compatible,typeOf,extractProperties};
