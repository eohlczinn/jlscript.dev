"use strict";
// Bootstrap from the already validated runtime, not the future candidate.
// The release guard compares these identities to the new live CommandRouter.
const fs = require("node:fs");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const {commandIssues} = require("./architecture-guard");
const root = path.resolve(__dirname,"../..");
const [exe,...extra] = process.argv.slice(2);
if (!exe || extra.length) throw new Error("Uso: node capture-capability-commands.js CAMINHO-JLS");
const run = spawnSync(path.resolve(exe),["--no-color","metadata","--json"],{
  encoding:"utf8",windowsHide:true,timeout:60000,maxBuffer:16*1024*1024,
  env:{...process.env,JLS_NO_UPDATE_CHECK:"1"}
});
if (run.error || run.status !== 0) throw new Error("Falha ao consultar o runtime: " + (run.error || run.stderr));
const data = JSON.parse(run.stdout);
if (data.schemaVersion !== 1 || !/^[a-f0-9]{64}$/i.test(data.sourceHash) ||
    commandIssues(data.commands).length || !data.commands.cli.length || !data.commands.jlshell.length)
  throw new Error("Inventario real de comandos invalido");
const file = path.join(root,"docs/phase-1-command-inventory.json");
// Only public router fields used by the inventory; no session aliases.
const commands = Object.fromEntries(["cli","jlshell"].map(scope=>[scope,data.commands[scope].map(({name,aliases,description})=>({name,aliases,description}))]));
const text = JSON.stringify({schemaVersion:1,commands},null,2)+"\n";
if (!fs.existsSync(file) || fs.readFileSync(file,"utf8") !== text) fs.writeFileSync(file,text);
console.log(`CommandRouter: ${commands.cli.length} CLI, ${commands.jlshell.length} JLShell; fonte ${data.sourceHash}`);
