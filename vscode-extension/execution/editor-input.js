// Explicit, nonce-bound requests from Console::entrada; never guess from stdout.
class EditorInput {
  constructor(vscode, child, token, output, isActive) {
    this.vscode = vscode;
    this.child = child;
    this.prefix = `\x1eJLS_INPUT ${token} `;
    this.output = output;
    this.isActive = isActive;
    this.buffer = "";
    this.queue = Promise.resolve();
    this.disposed = false;
    this.cancellation = null;
    child.stdin?.on?.("error", () => {
      if (!this.disposed && this.isActive()) {
        this.output.appendLine(
          "Não foi possível enviar a resposta ao runtime.",
        );
        this.cancel();
      }
    });
  }

  filter(text, stderr) {
    if (!stderr) return text;
    this.buffer += text;
    let visible = "";
    while (this.buffer) {
      const start = this.buffer.indexOf(this.prefix);
      if (start < 0) {
        let keep = 0;
        for (
          let n = Math.min(this.prefix.length - 1, this.buffer.length);
          n > 0;
          n--
        ) {
          if (this.prefix.startsWith(this.buffer.slice(-n))) {
            keep = n;
            break;
          }
        }
        visible += this.buffer.slice(0, this.buffer.length - keep);
        this.buffer = keep ? this.buffer.slice(-keep) : "";
        break;
      }
      visible += this.buffer.slice(0, start);
      this.buffer = this.buffer.slice(start);
      const end = this.buffer.indexOf("\n");
      if (end < 0) {
        if (this.buffer.length > 65536) {
          this.cancel();
          this.buffer = "";
        }
        break;
      }
      const frame = this.buffer.slice(this.prefix.length, end);
      this.buffer = this.buffer.slice(end + 1);
      try {
        const request = JSON.parse(frame);
        if (
          typeof request.prompt !== "string" ||
          request.prompt.length > 32768 ||
          typeof request.password !== "boolean"
        )
          throw new Error("Solicitação de entrada inválida.");
        this.queue = this.queue
          .then(() => this.ask(request))
          .catch((error) => {
            if (!this.disposed && this.isActive())
              this.output.appendLine(`Falha na entrada: ${error.message}`);
            this.cancel();
          });
      } catch (_) {
        this.output.appendLine(
          "Solicitação de entrada inválida; execução interrompida.",
        );
        this.cancel();
      }
    }
    return visible;
  }

  async ask(request) {
    if (this.disposed || !this.isActive()) return;
    this.cancellation =
      typeof this.vscode.CancellationTokenSource === "function"
        ? new this.vscode.CancellationTokenSource()
        : null;
    const answer = await this.vscode.window.showInputBox(
      {
        title: "JLScript — entrada de texto",
        prompt: request.prompt || "Digite a resposta solicitada pelo programa.",
        password: request.password,
        ignoreFocusOut: true,
        validateInput: (value) =>
          /[\r\n\0]/.test(value)
            ? "Digite uma única linha."
            : value.length > 32768
              ? "Resposta muito longa."
              : undefined,
      },
      this.cancellation?.token,
    );
    this.cancellation?.dispose();
    this.cancellation = null;
    if (this.disposed || !this.isActive()) return;
    if (answer === undefined) {
      this.output.appendLine("\nEntrada cancelada; execução interrompida.");
      this.cancel();
      return;
    }
    if (
      !this.child.stdin ||
      this.child.stdin.destroyed ||
      !this.child.stdin.writable
    )
      throw new Error("Entrada do processo indisponível.");
    this.child.stdin.write(answer + "\n", "utf8");
  }

  cancel() {
    this.dispose();
    if (typeof this.child.kill === "function" && !this.child.killed)
      this.child.kill();
  }

  dispose() {
    this.disposed = true;
    this.cancellation?.cancel();
    this.cancellation?.dispose();
    this.cancellation = null;
  }
}

module.exports = { EditorInput };
