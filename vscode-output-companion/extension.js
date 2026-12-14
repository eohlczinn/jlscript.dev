'use strict';
const vscode = require('vscode');
const { spawn } = require('child_process');
const path = require('path');
const { StringDecoder } = require('string_decoder');
let active, output;
function activate(context) {
  output = vscode.window.createOutputChannel('JLScript • Execução');
  context.subscriptions.push(output,
    vscode.commands.registerCommand('jlsOutput.run', () => launch(false)),
    vscode.commands.registerCommand('jlsOutput.preview', () => launch(true)),
    vscode.commands.registerCommand('jlsOutput.stop', stop));
}
async function launch(web) {
  if (!vscode.workspace.isTrusted) return vscode.window.showErrorMessage('JLScript: espaço de trabalho não confiável.');
  if (active) return vscode.window.showWarningMessage('JLScript: pare a execução atual antes de iniciar outra.');
  const doc = vscode.window.activeTextEditor?.document;
  if (!doc || doc.uri.scheme !== 'file' || !/\.jl[bs]$/i.test(doc.fileName)) return vscode.window.showWarningMessage('Abra um arquivo .jls ou .jlb.');
  if (doc.isDirty && !await doc.save()) return;
  if (active) return;
  const cfg = vscode.workspace.getConfiguration('jlsOutput', doc.uri);
  const executable = cfg.get('executable', 'jls');
  const port = cfg.get('port', 'auto');
  if (web && port !== 'auto' && (!/^\d{1,5}$/.test(port) || Number(port)<1024 || Number(port)>65535)) return vscode.window.showErrorMessage('JLScript: porta inválida.');
  const args = web ? ['--no-color','dev',doc.fileName,'--backup','--port',port] : ['--no-color','run',doc.fileName];
  if (web && cfg.get('enableIA', false)) args.push('--ia');
  const cwd = path.dirname(doc.fileName);
  output.clear(); output.show(true);output.appendLine(`[JLScript] ${executable} ${args.map(x=>JSON.stringify(x)).join(' ')}`);output.appendLine(`[Projeto] ${cwd}`);
  let child;
  try { child=spawn(executable,args,{cwd,shell:false,windowsHide:true,stdio:['ignore','pipe','pipe'],env:{...process.env,NO_COLOR:'1'}}); }
  catch(e) { output.appendLine(`[ERRO] ${e.message}`);return; }
  active=child;vscode.commands.executeCommand('setContext','jlsOutput.running',true);
  let tail='', opened=false;
  const stdoutDecoder=new StringDecoder('utf8'),stderrDecoder=new StringDecoder('utf8');
  const clean=s=>s.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,'').replace(/\r(?!\n)/g,'\n');
  function stdout(text) {
    output.append(clean(text));
    if(!web||opened)return;
    tail=(tail+text).slice(-4096);
    const match=tail.match(/Preview HTTP: (http:\/\/127\.0\.0\.1:(\d{1,5}))(?:\s|$)/);
    if(match && Number(match[2])>=1024 && Number(match[2])<=65535 && /\(Ctrl\+C/.test(tail)) {
      opened=true;
      if(cfg.get('openBrowser',true)) void vscode.env.openExternal(vscode.Uri.parse(match[1]));
    }
  }
  child.stdout.on('data',b=>stdout(stdoutDecoder.write(b)));
  child.stderr.on('data',b=>output.append(clean(stderrDecoder.write(b))));
  child.on('error',e=>output.appendLine(`\n[ERRO] ${e.message}`));
  child.on('close',(code,signal)=>{
    stdout(stdoutDecoder.end());output.append(clean(stderrDecoder.end()));
    output.appendLine(`\n[JLScript] ${signal ? 'Sinal '+signal : 'Saída '+code}`);
    if(active===child){active=undefined;vscode.commands.executeCommand('setContext','jlsOutput.running',false);}
  });
}
function stop(){if(active){output.appendLine('\n[JLScript] Encerrando processo...');active.kill();}}
function deactivate(){stop();}
module.exports={activate,deactivate};
