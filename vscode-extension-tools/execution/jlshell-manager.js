const path = require("path");
const fs = require("fs");
const os = require("os");
const { LocalBridgeHost } = require("./local-bridge");

function shellLaunch(executable) {
  return { shellPath: executable, shellArgs: [] };
}

function resolvedExecutable(executable) {
  if (path.isAbsolute(executable)) return executable;
  const directories = (process.env.PATH || "").split(path.delimiter).map((part) => part.replace(/^"|"$/g, ""));
  const extensions = process.platform === "win32"
    ? (process.env.PATHEXT || ".EXE;.CMD;.BAT;.COM").split(";")
    : [""];
  for (const directory of directories) {
    for (const extension of extensions) {
      const candidate = path.join(directory, path.extname(executable) ? executable : executable + extension.toLowerCase());
      try { if (fs.statSync(candidate).isFile()) return candidate; } catch {}
    }
  }
  return null;
}

function executableStamp(executable) {
  const resolved = resolvedExecutable(executable);
  if (!resolved) return null;
  try {
    const stat = fs.statSync(resolved);
    return { path: resolved, value: `${stat.size}:${stat.mtimeMs}:${stat.ctimeMs}` };
  } catch { return null; }
}

class JLShellManager {
  constructor(vscode, resolver, output, context, options = {}) {
    this.vscode = vscode;
    this.resolver = resolver;
    this.output = output;
    this.context = context;
    this.bridgeFactory = options.bridgeFactory || ((root, trusted) => new LocalBridgeHost(root, trusted));
    this.sessions = new Map();
    this.starting = new Map();
    this.profileBridges = new Set();
    this.warnedScroll = false;
    this.disposed = false;
    this.status = vscode.window.createStatusBarItem?.(vscode.StatusBarAlignment?.Left, 25);
    if (this.status) {
      this.status.command = "jls.abrirJLShell";
      this.status.text = "$(terminal) JLShell";
      this.status.tooltip = "Abrir JLShell oficial do JLScript";
      this.status.show();
    }
    this.closed = vscode.window.onDidCloseTerminal((terminal) => {
      for (const [key, session] of this.sessions) if (session.terminal === terminal) {
        session.host.dispose();
        this.sessions.delete(key);
        this.update("JLShell");
      }
      for (const profile of this.profileBridges)
        if (terminal === profile.terminal || terminal.creationOptions?.env?.JLS_BRIDGE_PIPE === profile.pipe)
          this.retireProfile(profile);
    });
    this.opened = vscode.window.onDidOpenTerminal?.((terminal) => {
      for (const profile of this.profileBridges)
        if (terminal.creationOptions?.env?.JLS_BRIDGE_PIPE === profile.pipe) profile.terminal = terminal;
    });
  }

  retireProfile(profile) {
    if (profile.runtimeTimer) clearInterval(profile.runtimeTimer);
    profile.host.dispose();
    this.profileBridges.delete(profile);
  }

  watchProfileRuntime(profile, executable) {
    if (!profile.runtimeStamp) return;
    profile.runtimeTimer = setInterval(async () => {
      const current = executableStamp(executable);
      if (!current || current.value === profile.runtimeStamp || profile.runtimeWarningShown) return;
      profile.runtimeWarningShown = true;
      clearInterval(profile.runtimeTimer);
      const action = await this.vscode.window.showWarningMessage(
        "O runtime do JLScript foi atualizado. Este JLShell ainda está aberto com a versão antiga; feche e abra um novo JLShell para aplicar a atualização.",
        "Fechar JLShell antigo"
      );
      if (action !== "Fechar JLShell antigo") return;
      const terminal = profile.terminal || this.vscode.window.terminals?.find(
        (item) => item.creationOptions?.env?.JLS_BRIDGE_PIPE === profile.pipe
      );
      if (terminal) terminal.dispose();
      else this.retireProfile(profile);
    }, 2000);
    profile.runtimeTimer.unref?.();
  }

  update(label) { if (this.status) this.status.text = `$(terminal) ${label}`; }

  async clearTerminal(terminal) {
    // The command operates on the active frontend, never another/background tab.
    if (this.disposed || this.vscode.workspace.isTrusted === false || !terminal || terminal !== this.vscode.window.activeTerminal) return;
    try { await this.vscode.commands.executeCommand("workbench.action.terminal.clear"); }
    catch (error) { this.output.appendLine(`JLShell clear: ${error.message}`); }
  }

  checkTrust() {
    if (this.disposed) throw new Error("Integração JLShell encerrada.");
    if (this.vscode.workspace.isTrusted === false) throw new Error("Revise e confie no workspace antes de executar JLScript.");
  }

  root(document) {
    return path.resolve((document?.uri ? this.vscode.workspace.getWorkspaceFolder?.(document.uri)?.uri.fsPath : undefined) ||
      this.vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ||
      (document ? path.dirname(document.fileName) : os.homedir()));
  }

  warnScroll() {
    if (this.warnedScroll || this.context.globalState?.get("jlshell.scrollWarningShown")) return;
    if (this.vscode.workspace.getConfiguration("terminal.integrated").get("scrollToBottomOnInput") !== false) return;
    this.warnedScroll = true;
    this.context.globalState?.update("jlshell.scrollWarningShown", true);
    Promise.resolve(this.vscode.window.showInformationMessage(
      "Para o JLShell acompanhar a entrada automaticamente, ative terminal.integrated.scrollToBottomOnInput.",
      "Abrir configurações")).then((action) => {
      if (action) this.vscode.commands.executeCommand("workbench.action.openSettings", "terminal.integrated.scrollToBottomOnInput");
    });
  }

  async open(document) {
    this.checkTrust();
    const root = this.root(document);
    let session = this.sessions.get(root);
    if (!session) {
      if (!this.starting.has(root)) {
        const starting = this.create(root).finally(() => this.starting.delete(root));
        this.starting.set(root, starting);
      }
      session = await this.starting.get(root);
    }
    this.checkTrust();
    session.terminal.show(false);
    this.warnScroll();
    return session;
  }

  async startBridge(root) {
    const host = this.bridgeFactory(root, () => this.vscode.workspace.isTrusted !== false && !this.disposed);
    try {
      const env = await host.start();
      this.checkTrust();
      const executable = this.resolver();
      if (path.isAbsolute(executable) && !fs.existsSync(executable)) throw new Error(`Interpretador não encontrado: ${executable}`);
      const runtime = executableStamp(executable);
      const options = { name: "JLShell", ...shellLaunch(runtime?.path || executable),
        cwd: root, env: { ...env, JLS_EDITOR_INPUT_TOKEN: "" } };
      return { host, executable, runtime, options };
    } catch (error) { host.dispose(); throw error; }
  }

  async create(root) {
    const { host, runtime, options } = await this.startBridge(root);
    try {
      this.checkTrust();
      const terminal = this.vscode.window.createTerminal(options);
      const session = { terminal, host, running: false, runtimePath: runtime?.path || null, runtimeStamp: runtime?.value || null };
      this.sessions.set(root, session);
      host.on("connected", () => this.update("JLShell conectado"));
      host.on("clearScreen", () => this.clearTerminal(terminal));
      host.once("disconnected", () => {
        // The terminal can now be at its parent shell prompt. Never send a
        // future run request to that retired REPL or reuse its capability.
        if (this.sessions.get(root) === session) this.sessions.delete(root);
        if (!host.disposed) host.dispose();
        this.update("JLShell");
      });
      host.on("failure", (message) => { this.update("JLShell erro"); this.output.appendLine(message); });
      host.on("state", (running) => {
        session.running = running;
        this.update(running ? "JLShell executando" : "JLShell conectado");
      });
      return session;
    } catch (error) { host.dispose(); throw error; }
  }

  async run(document, mode = "script") {
    this.checkTrust();
    if (!document || document.isUntitled || ![".jls", ".jlb"].includes(path.extname(document.fileName).toLowerCase())) throw new Error("Abra e salve um arquivo .jls antes de executar.");
    if (document.isDirty && !(await document.save())) throw new Error("Não foi possível salvar o arquivo JLScript.");
    let session = await this.open(document);
    const executable = this.resolver();
    const currentRuntime = executableStamp(executable);
    if (session.runtimeStamp && currentRuntime && session.runtimeStamp !== currentRuntime.value) {
      if (session.running) {
        await this.vscode.window.showWarningMessage(
          "O runtime do JLScript foi atualizado, mas este JLShell ainda está executando a versão antiga. Pare a execução e execute novamente para reiniciar a sessão."
        );
        return { mode: "terminal", requested: false, runtimeOutdated: true };
      }
      const action = await this.vscode.window.showWarningMessage(
        "O runtime do JLScript foi atualizado. O JLShell atual continua usando o executável antigo.",
        "Reiniciar JLShell e executar"
      );
      if (action !== "Reiniciar JLShell e executar")
        return { mode: "terminal", requested: false, runtimeOutdated: true };
      session.host.dispose();
      if (this.sessions.get(this.root(document)) === session) this.sessions.delete(this.root(document));
      session.terminal.dispose();
      session = await this.open(document);
    }
    await session.host.waitConnected();
    if (session.running) throw new Error("O JLShell já está executando um programa. Use Parar ou Ctrl+C.");
    await session.host.waitReady();
    this.checkTrust();
    // No sendText and no shell interpolation: the runtime receives one typed,
    // authenticated runFile request and validates containment again.
    const completion = session.host.request(mode === "web" ? "runWeb" : mode === "script" ? "runFile" : mode, { path: path.resolve(document.fileName), explicitAction: true }, 0);
    completion.catch((error) => {
      if (error.exitCode === 130) {
        this.update("JLShell conectado");
        return;
      }
      this.update("JLShell erro");
      this.vscode.window.showErrorMessage(error.message);
    });
    return { mode: "terminal", requested: true, terminal: session.terminal, completion };
  }

  async stop() {
    let requested = false;
    for (const session of this.sessions.values()) if (session.running && session.host.connected) {
      await session.host.request("stop", { explicitAction: true });
      requested = true;
    }
    return requested;
  }

  async restart(document) {
    this.checkTrust();
    const root = this.root(document);
    const session = this.sessions.get(root) || await this.starting.get(root);
    if (session?.running) throw new Error("Interrompa a execução atual antes de reiniciar o JLShell.");
    if (session) {
      this.sessions.delete(root);
      session.host.dispose();
      session.terminal.dispose();
    }
    return this.open(document);
  }

  async clear(document) {
    this.checkTrust();
    const terminal = this.sessions.get(this.root(document))?.terminal;
    if (terminal !== this.vscode.window.activeTerminal || !terminal)
      throw new Error("Ative a sessão JLShell que deseja limpar.");
    await this.clearTerminal(terminal);
  }

  async profile() {
    this.checkTrust();
    const { host, executable, runtime, options } = await this.startBridge(this.root());
    try {
      this.checkTrust();
      const profile = { host, pipe: options.env.JLS_BRIDGE_PIPE, runtimeStamp: runtime?.value || null, terminal: null };
      this.profileBridges.add(profile);
      host.once("disconnected", () => {
        this.retireProfile(profile);
      });
      host.on("clearScreen", () => this.clearTerminal(this.vscode.window.terminals?.find(
        (terminal) => terminal.creationOptions?.env?.JLS_BRIDGE_PIPE === profile.pipe)));
      this.watchProfileRuntime(profile, executable);
      host.waitConnected().catch(() => this.retireProfile(profile));
      return new this.vscode.TerminalProfile(options);
    } catch (error) { host.dispose(); throw error; }
  }

  dispose() {
    this.disposed = true;
    this.closed.dispose();
    this.opened?.dispose();
    for (const profile of [...this.profileBridges]) this.retireProfile(profile);
    for (const session of this.sessions.values()) session.host.dispose();
    this.sessions.clear();
    this.status?.dispose();
  }
}

module.exports = { JLShellManager, shellLaunch, executableStamp };
