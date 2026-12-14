// Model-backed suggestions. Session consent, trusted workspace, bounded context and Tab acceptance.
const { spawn } = require("child_process");
const { StringDecoder } = require("string_decoder");
const core = require("../core-api");

class NativeCopilotClient {
  constructor(executable, cwd, spawnProcess = spawn) {
    this.cwd = cwd;
    this.pending = new Map();
    this.next = 0;
    this.child = spawnProcess(
      executable,
      ["--no-color", "ai", "copilot-worker"],
      {
        cwd,
        windowsHide: true,
        shell: false,
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
    const decoder = new StringDecoder("utf8");
    let buffer = "";
    this.child.stdout.on("data", (chunk) => {
      buffer += decoder.write(chunk);
      if (buffer.length > 524288) return this.dispose();
      let end;
      while ((end = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 1);
        try {
          const event = JSON.parse(line);
          const pending = this.pending.get(event.id);
          if (event.type === "error" && event.id == null) {
            this.dead = true;
            this.fail(
              Object.assign(new Error(event.error || "worker_unavailable"), {
                code: event.code,
              }),
            );
            continue;
          }
          if (!pending) continue;
          this.pending.delete(event.id);
          pending.cleanup();
          if (event.type === "suggestion") pending.resolve(event);
          else
            pending.reject(
              Object.assign(
                new Error(event.error || event.code || "provider_error"),
                { code: event.code },
              ),
            );
        } catch {
          /* native non-protocol banners are ignored */
        }
      }
    });
    // Drain stderr, but never log prompts, file contents or provider credentials.
    this.child.stderr.on("data", () => {});
    this.child.stdin.on("error", () => this.fail());
    this.child.on("error", () => {
      this.dead = true;
      this.fail();
    });
    this.child.on("exit", () => {
      this.dead = true;
      this.fail();
    });
  }
  fail(
    error = Object.assign(new Error("worker_unavailable"), {
      code: "worker_unavailable",
    }),
  ) {
    for (const pending of this.pending.values()) {
      pending.cleanup();
      pending.reject(error);
    }
    this.pending.clear();
  }
  request(prefix, suffix, token, timeout = 60, languageContext = "") {
    if (this.dead || this.closing)
      return Promise.reject(new Error("worker_unavailable"));
    for (const [id, pending] of this.pending) {
      this.child.stdin.write(JSON.stringify({ id, cancel: true }) + "\n");
      pending.cleanup();
      pending.resolve(null);
      this.pending.delete(id);
    }
    return new Promise((resolve, reject) => {
      const id = ++this.next;
      let subscription;
      const cancel = (reason) => {
        if (!this.pending.has(id)) return;
        this.child.stdin.write(JSON.stringify({ id, cancel: true }) + "\n");
        this.pending.delete(id);
        cleanup();
        if (reason === "timeout")
          reject(
            Object.assign(new Error("Tempo da sugestão esgotado."), {
              code: "timeout",
            }),
          );
        else resolve(null);
      };
      timeout = Math.max(5, Math.min(120, Number(timeout) || 60));
      const timer = setTimeout(() => cancel("timeout"), (timeout + 3) * 1000);
      const cleanup = () => {
        clearTimeout(timer);
        subscription?.dispose();
      };
      this.pending.set(id, { resolve, reject, cleanup });
      subscription = token?.onCancellationRequested?.(cancel);
      if (token?.isCancellationRequested) return cancel();
      this.child.stdin.write(
        JSON.stringify({
          id,
          operation: "complete",
          prefix,
          suffix,
          language_context: languageContext,
          approved: true,
          timeout,
        }) + "\n",
      );
    });
  }
  dispose() {
    if (this.closing) return;
    this.closing = true;
    for (const id of this.pending.keys())
      this.child.stdin.write(JSON.stringify({ id, cancel: true }) + "\n");
    this.fail();
    this.child.stdin.end();
    const child = this.child;
    const timer = setTimeout(() => {
      if (this.dead) return;
      if (process.platform === "win32" && child.pid) {
        const killer = spawn(
          "taskkill",
          ["/PID", String(child.pid), "/T", "/F"],
          { windowsHide: true, shell: false, stdio: "ignore" },
        );
        killer.on("error", () => {});
      } else child.kill();
    }, 1500);
    timer.unref?.();
  }
}

function createItem(vscode, document, position, context, suggestion) {
  if (
    !suggestion ||
    typeof suggestion.text !== "string" ||
    !suggestion.text ||
    suggestion.text.length > 4000 ||
    /[\x00-\x08\x0b-\x0c\x0e-\x1f\x7f]/.test(suggestion.text) ||
    typeof suggestion.replace_line !== "boolean"
  )
    return null;
  const line = document.lineAt(position.line).text;
  let text = suggestion.text;
  if (
    suggestion.replace_line &&
    (line.length > 4000 ||
      line.length - position.character > 1000 ||
      line === text ||
      text.includes("\n"))
  )
    return null;
  if (!suggestion.replace_line) {
    // Keep closing parentheses/quotes already present after the cursor.
    const tail = line.slice(position.character);
    for (let size = Math.min(tail.length, text.length); size > 0; size--) {
      if (text.endsWith(tail.slice(0, size))) {
        text = text.slice(0, -size);
        break;
      }
    }
    if (!text) return null;
  }
  let range = suggestion.replace_line
    ? new vscode.Range(position.line, 0, position.line, line.length)
    : new vscode.Range(position, position);
  const selected = context?.selectedCompletionInfo;
  if (selected) {
    const chosen = selected.range;
    if (
      chosen.start.line !== position.line ||
      chosen.end.line !== position.line ||
      chosen.start.character > position.character ||
      chosen.end.character < position.character
    )
      return null;
    if (suggestion.replace_line) {
      const before = line.slice(0, chosen.start.character);
      const after = line.slice(chosen.end.character);
      if (!text.startsWith(before) || (after && !text.endsWith(after)))
        return null;
      text = text.slice(before.length, after ? -after.length : undefined);
    } else {
      text =
        line.slice(chosen.start.character, position.character) +
        text +
        line.slice(position.character, chosen.end.character);
    }
    // VS Code only displays inline items extending the selected completion and its range.
    if (!text.startsWith(selected.text)) return null;
    range = chosen;
  }
  const item = new vscode.InlineCompletionItem(text, range);
  if (suggestion.replace_line)
    item.filterText = selected ? selected.text : line;
  return item;
}

function createProvider(
  vscode,
  enabled,
  request,
  report = () => {},
  stateChanged = () => {},
  options = {},
) {
  let serial = 0;
  let lastError = 0;
  const cache = new Map();
  return {
    clear() {
      serial++;
      cache.clear();
    },
    async provideInlineCompletionItems(document, position, context, token) {
      const current = ++serial;
      if (
        !enabled() ||
        vscode.workspace.isTrusted === false ||
        token?.isCancellationRequested ||
        !["jls", "jlscript"].includes(document.languageId) ||
        !["file", "untitled"].includes(document.uri.scheme)
      )
        return [];
      if (options.isCodeAt && !options.isCodeAt(document, position)) return [];
      const fallback = () => options.fallback?.(document, position, context, token) || [];
      const source = document.getText();
      if (source.length > 128000) return [];
      const offset = document.offsetAt(position);
      const version = document.version;
      const prefix = source.slice(Math.max(0, offset - 4000), offset);
      const suffix = source.slice(offset, offset + 1000);
      if (!prefix.trim()) return fallback();
      await new Promise((resolve) => setTimeout(resolve, Math.max(150, Math.min(2000, Number(options.debounce?.()) || 350))));
      if (
        current !== serial ||
        token?.isCancellationRequested ||
        document.version !== version ||
        !enabled()
      )
        return [];
      const key = document.uri.toString() + "|" + version + "|" + offset;
      try {
        let result = cache.get(key);
        if (!result || Date.now() - result.time > 30000) {
          stateChanged("thinking");
          const value = await request(prefix, suffix, token, source, document, offset);
          result = { value, time: Date.now() };
          if (value) cache.set(key, result);
          if (cache.size > 16) cache.delete(cache.keys().next().value);
        }
        if (
          !enabled() ||
          vscode.workspace.isTrusted === false ||
          current !== serial ||
          token?.isCancellationRequested ||
          document.version !== version
        )
          return [];
        const item = createItem(
          vscode,
          document,
          position,
          context,
          result.value,
        );
        stateChanged(item ? "suggestion" : "ready");
        return item ? [item] : fallback();
      } catch (error) {
        if (current !== serial || token?.isCancellationRequested) return [];
        stateChanged("error");
        if (Date.now() - lastError > 30000) {
          lastError = Date.now();
          report(error);
        }
        return fallback();
      }
    },
  };
}

function register(vscode, context, executable) {
  if (!vscode.languages?.registerInlineCompletionItemProvider) return;
  const consentKey = "jls.ai.copilotConsent.v1";
  let allowed = context.workspaceState?.get(consentKey, false) === true;
  let client;
  let phase = "ready";
  const status = vscode.window.createStatusBarItem?.(
    vscode.StatusBarAlignment.Right,
    20,
  );
  const output = vscode.window.createOutputChannel("JLS AI Copilot");
  if (status) {
    status.command = "jls.ai.toggleCopilot";
    context.subscriptions.push(status);
  }
  context.subscriptions.push(output);
  const editorScope = () => {
    const document = vscode.window.activeTextEditor?.document;
    return {
      uri: document?.uri,
      languageId: ["jls", "jlscript"].includes(document?.languageId)
        ? document.languageId
        : "jls",
    };
  };
  const enabled = () =>
    allowed &&
    vscode.workspace.isTrusted !== false &&
    vscode.workspace.getConfiguration("jls").get("ai.inline.enabled", true) !==
      false &&
    vscode.workspace
      .getConfiguration("editor", editorScope())
      .get("inlineSuggest.enabled", true) !== false;
  const refresh = () => {
    vscode.commands.executeCommand(
      "setContext",
      "jls.ai.copilotActive",
      enabled(),
    );
    if (!status) return;
    const document = vscode.window.activeTextEditor?.document;
    if (!document || !["jls", "jlscript"].includes(document.languageId)) {
      status.hide();
      return;
    }
    status.text = !enabled()
      ? "$(circle-slash) Copilot JLS: desligado"
      : phase === "thinking"
        ? "$(loading~spin) Copilot JLS"
        : phase === "error"
          ? "$(warning) Copilot JLS"
          : "$(sparkle) Copilot JLS: ativo";
    status.tooltip = enabled()
      ? "Sugestões da JLS AI. Tab aceita, Esc ignora; continuar digitando preserva seu código. Clique para desativar."
      : "Clique para ativar a assistência da JLS AI neste workspace.";
    status.show();
  };
  const report = (error) => {
    output.appendLine(
      "Falha na sugestão: " +
        String(error.code || "worker_unavailable").replace(
          /[^a-zA-Z0-9_-]/g,
          "",
        ),
    );
    vscode.window.showWarningMessage(
      "JLS AI: sugestão indisponível (" +
        (error.code || "worker_unavailable") +
        "). Confira o .env indicado por jls ai env.",
    );
  };
  const provider = createProvider(
    vscode,
    enabled,
    (prefix, suffix, token, source, document, offset) => {
      const cwd =
        (document &&
          vscode.workspace.getWorkspaceFolder?.(document.uri)?.uri.fsPath) ||
        vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
      if (!client || client.dead || client.cwd !== cwd) {
        client?.dispose();
        client = new NativeCopilotClient(executable(), cwd);
      }
      return client.request(
        prefix,
        suffix,
        token,
        vscode.workspace.getConfiguration("jls").get("ai.inline.timeout", 60),
        core.copilotContext(source, document, offset),
      );
    },
    report,
    (state) => {
      phase = state;
      refresh();
    },
    { fallback: core.localInline, isCodeAt: core.isCodeAt, debounce: () => vscode.workspace.getConfiguration("jls").get("ai.inline.debounceMs", 350) },
  );
  const stop = async (forget = true) => {
    allowed = false;
    client?.dispose();
    client = undefined;
    provider.clear();
    phase = "ready";
    if (forget) await context.workspaceState?.update(consentKey, false);
    refresh();
  };
  context.subscriptions.push({
    dispose: () => {
      allowed = false;
      client?.dispose();
      provider.clear();
    },
  });
  context.subscriptions.push(
    vscode.languages.registerInlineCompletionItemProvider(
      [{ language: "jls" }, { language: "jlscript" }],
      provider,
    ),
  );
  const activate = async () => {
    if (vscode.workspace.isTrusted === false) return;
    if (!allowed) {
      const answer = await vscode.window.showInformationMessage(
        "Ativar o Copilot neste workspace? Até 4.000 caracteres antes e 1.000 depois do cursor serão enviados às APIs configuradas no .env, com fallback GGUF. Tab aceita; continuar digitando não aplica a sugestão.",
        { modal: true },
        "Ativar neste workspace",
      );
      if (answer !== "Ativar neste workspace") return;
      await context.workspaceState?.update(consentKey, true);
    }
    const editor = vscode.window.activeTextEditor;
    const target = vscode.workspace.workspaceFolders?.length
      ? vscode.ConfigurationTarget.Workspace
      : vscode.ConfigurationTarget.Global;
    await vscode.workspace
      .getConfiguration("jls")
      .update("ai.inline.enabled", true, target);
    // A disabled VS Code inline setting prevents the provider from ever being called.
    await vscode.workspace
      .getConfiguration("editor", editorScope())
      .update("inlineSuggest.enabled", true, target, true);
    allowed = true;
    phase = "ready";
    refresh();
    await vscode.commands.executeCommand("editor.action.inlineSuggest.trigger");
  };
  context.subscriptions.push(
    vscode.commands.registerCommand("jls.ai.enableCopilot", activate),
  );
  context.subscriptions.push(
    vscode.commands.registerCommand("jls.ai.disableCopilot", stop),
  );
  context.subscriptions.push(
    vscode.commands.registerCommand("jls.ai.toggleCopilot", () =>
      enabled() ? stop() : activate(),
    ),
  );
  if (vscode.window.onDidChangeActiveTextEditor)
    context.subscriptions.push(
      vscode.window.onDidChangeActiveTextEditor(refresh),
    );
  if (vscode.workspace.onDidChangeConfiguration)
    context.subscriptions.push(
      vscode.workspace.onDidChangeConfiguration((event) => {
        if (
          event.affectsConfiguration("jls.ai.inline") ||
          event.affectsConfiguration("editor.inlineSuggest.enabled")
        ) {
          provider.clear();
          if (!enabled()) {
            client?.dispose();
            client = undefined;
          }
          refresh();
        }
      }),
    );
  refresh();
  return { enabled };
}
module.exports = { register, createProvider, createItem, NativeCopilotClient };
