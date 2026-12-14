const net = require("net");
const crypto = require("crypto");
const os = require("os");
const path = require("path");
const fs = require("fs");
const { EventEmitter } = require("events");

const MAX_FRAME = 65536;
const projectOperations = new Set([
  "runManifest", "preview", "previewWasm", "buildProject", "distProject",
  "distWasm", "distPwa", "discProject", "testProject", "listModules", "checkFile", "runAi", "watchAi",
]);
class LocalBridgeHost extends EventEmitter {
  constructor(workspace, trusted) {
    super();
    this.workspace = workspace;
    this.trusted = trusted;
    this.token = crypto.randomBytes(32).toString("hex");
    const id = crypto.randomBytes(16).toString("hex");
    this.endpoint = process.platform === "win32"
      ? `\\\\.\\pipe\\jlshell-${id}`
      : path.join(os.tmpdir(), `jlshell-${id}.sock`);
    this.pending = new Map();
    this.capabilities = new Set();
    this.connected = false;
    this.ready = false;
    this.disposed = false;
  }

  async start() {
    if (!this.trusted()) throw new Error("Workspace não confiável: JLShell bloqueado.");
    this.server = net.createServer((socket) => this.accept(socket));
    this.server.maxConnections = 2;
    await new Promise((resolve, reject) => {
      this.server.once("error", reject);
      this.server.listen(this.endpoint, () => {
        this.server.removeListener("error", reject);
        resolve();
      });
    });
    this.server.on("error", () => this.emit("failure", "Falha no pipe local do JLShell."));
    if (process.platform !== "win32") fs.chmodSync(this.endpoint, 0o600);
    return {
      JLS_BRIDGE_PIPE: this.endpoint,
      JLS_BRIDGE_TOKEN: this.token,
      JLS_BRIDGE_OWNER_PID: String(process.pid),
    };
  }

  accept(socket) {
    let pending = Buffer.alloc(0), authenticated = false;
    const timer = setTimeout(() => socket.destroy(), 5000);
    socket.on("error", () => socket.destroy());
    socket.on("close", () => {
      clearTimeout(timer);
      if (this.socket === socket) {
        this.socket = null;
        this.capabilities.clear();
        this.connected = false;
        this.ready = false;
        for (const entry of this.pending.values()) {
          clearTimeout(entry.timer);
          entry.reject(new Error("A conexão com o JLShell foi encerrada."));
        }
        this.pending.clear();
        this.emit("disconnected");
      }
    });
    socket.on("data", (chunk) => {
      pending = Buffer.concat([pending, chunk]);
      if (pending.length > MAX_FRAME) return socket.destroy();
      let end;
      while ((end = pending.indexOf(10)) !== -1) {
        let message;
        try { message = JSON.parse(pending.subarray(0, end).toString("utf8")); }
        catch (_) { return socket.destroy(); }
        pending = pending.subarray(end + 1);
        if (!message || Array.isArray(message) || message.protocolVersion !== 1) return socket.destroy();
        if (!authenticated) {
          if (this.socket || !this.trusted() || message.type !== "hello" ||
              typeof message.token !== "string" || !/^[a-f0-9]{64}$/.test(message.token) ||
              !crypto.timingSafeEqual(Buffer.from(message.token), Buffer.from(this.token)) ||
              !Array.isArray(message.capabilities) || !message.capabilities.includes("runFile") ||
              typeof message.sessionId !== "string" || message.sessionId.length > 128) return socket.destroy();
          authenticated = true;
          this.capabilities = new Set(message.capabilities.filter(item => typeof item === "string"));
          this.socket = socket;
          clearTimeout(timer);
          this.send({ type: "hello", client: "vscode", clientVersion: "1",
            workspace: this.workspace, trusted: true, token: this.token });
        } else if (message.type === "event") {
          if (message.event === "connected") {
            this.connected = true;
            this.emit("connected");
          } else if (message.event === "state" && typeof message.executing === "boolean") {
            this.emit("state", message.executing);
          } else if (message.event === "ready" && typeof message.ready === "boolean") {
            this.ready = message.ready;
            this.emit("ready", message.ready);
          } else if (message.event === "clearScreen") {
            this.emit("clearScreen");
          } else return socket.destroy();
        } else if (message.type === "response" && typeof message.id === "string" && typeof message.ok === "boolean") {
          const entry = this.pending.get(message.id);
          if (!entry) continue;
          this.pending.delete(message.id);
          clearTimeout(entry.timer);
          if (message.ok) entry.resolve(message);
          else {
            const error = new Error(typeof message.error === "string" ? message.error.slice(0, 1024) : "O runtime recusou a operação.");
            error.exitCode = message.exitCode;
            if (message.diagnostic && typeof message.diagnostic === "object") error.diagnostic = message.diagnostic;
            entry.reject(error);
          }
        } else return socket.destroy();
      }
    });
  }

  send(message) {
    if (!this.socket || this.socket.destroyed) throw new Error("JLShell desconectado.");
    const frame = Buffer.from(JSON.stringify({ protocolVersion: 1, ...message }) + "\n");
    if (frame.length > MAX_FRAME) throw new Error("Mensagem maior que o limite local.");
    if (this.socket.writableLength > MAX_FRAME * 2) throw new Error("Pipe local ocupado.");
    this.socket.write(frame);
  }

  waitConnected(timeout = 10000) {
    if (this.connected) return Promise.resolve();
    if (this.disposed) return Promise.reject(new Error("JLShell encerrado."));
    return new Promise((resolve, reject) => {
      const finish = (error) => {
        clearTimeout(timer);
        this.off("connected", ready);
        this.off("disconnected", closed);
        error ? reject(error) : resolve();
      };
      const ready = () => finish();
      const closed = () => finish(new Error("O JLShell fechou antes do handshake."));
      const timer = setTimeout(() => finish(new Error("O runtime não confirmou o bridge local. Verifique se o jls.exe está atualizado.")), timeout);
      this.once("connected", ready);
      this.once("disconnected", closed);
    });
  }

  request(op, fields = {}, timeout = 10000) {
    if (!this.connected || !this.trusted()) return Promise.reject(new Error("JLShell desconectado ou workspace não confiável."));
    if ((!["runFile", "runWeb", "stop", "status"].includes(op) && !projectOperations.has(op)) || this.pending.size >= 8)
      return Promise.reject(new Error("Operação local indisponível."));
    if (projectOperations.has(op) && !this.capabilities.has("projectCommands"))
      return Promise.reject(new Error("Atualize o jls.exe para encaminhar este comando ao terminal."));
    if (op === "runWeb" && !this.capabilities.has("runWeb"))
      return Promise.reject(new Error("Atualize o jls.exe para executar o preview web neste terminal."));
    const id = crypto.randomBytes(16).toString("hex");
    return new Promise((resolve, reject) => {
      const timer = timeout ? setTimeout(() => {
        this.pending.delete(id);
        reject(new Error("O JLShell não confirmou a operação dentro do prazo."));
      }, timeout) : null;
      this.pending.set(id, { resolve, reject, timer });
      try { this.send({ type: "request", id, op, ...fields }); }
      catch (error) { this.pending.delete(id); clearTimeout(timer); reject(error); }
    });
  }

  waitReady(timeout = 3000) {
    if (this.ready) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const finish = (error) => {
        clearTimeout(timer);
        this.off("ready", changed);
        this.off("disconnected", closed);
        error ? reject(error) : resolve();
      };
      const changed = (ready) => { if (ready) finish(); };
      const closed = () => finish(new Error("JLShell desconectado."));
      const timer = setTimeout(() => finish(new Error("JLShell ocupado. Conclua ou cancele a entrada atual.")), timeout);
      this.on("ready", changed);
      this.once("disconnected", closed);
    });
  }

  dispose() {
    this.disposed = true;
    this.socket?.destroy();
    this.server?.close();
    this.emit("disconnected");
  }
}

module.exports = { LocalBridgeHost, MAX_FRAME };
