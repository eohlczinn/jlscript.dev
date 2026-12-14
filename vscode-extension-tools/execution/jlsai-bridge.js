const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { StringDecoder } = require("string_decoder");

function parseBoolean(value, fallback) {
  if (value === undefined) return fallback;
  if (["1", "true", "on", "ligar"].includes(String(value).toLowerCase()))
    return true;
  if (["0", "false", "off", "desligar"].includes(String(value).toLowerCase()))
    return false;
  return fallback;
}

function loadJlsAiSettings() {
  const explicit =
    process.env.JLS_CONFIG_PATH || process.env.JLS_AI_SETTINGS_PATH;
  const configPath = explicit || path.join(os.homedir(), ".jls", "config.txt");
  const values = {};
  try {
    for (const line of fs.readFileSync(configPath, "utf8").split(/\r?\n/)) {
      const separator = line.indexOf("=");
      if (separator > 0)
        values[line.slice(0, separator)] = line.slice(separator + 1);
    }
  } catch (_) {
    // A ausência do arquivo usa os padrões seguros do perfil assistido.
  }

  const diagnostics = String(values.aiDiagnostics || "both").toLowerCase();
  return {
    agentEnabled: parseBoolean(values.aiAgentEnabled, true),
    // A legacy flag is not a running filesystem watcher or user consent.
    watch: false,
    aiDiagnostics: parseBoolean(
      values.aiDiagnosticsEnabled,
      diagnostics === "ai" || diagnostics === "both",
    ),
    nativeDiagnostics: parseBoolean(
      values.aiNativeDiagnostics,
      diagnostics === "native" || diagnostics === "both",
    ),
    autoExplain: parseBoolean(values.aiAutoExplain, true),
    suggestions: parseBoolean(values.aiSuggestions, true),
    notifications: parseBoolean(values.aiNotifications, false),
    debug: parseBoolean(values.aiDebug, false),
  };
}

const { processResult } = require("../core-api");

class JLSAIBridge {
  constructor(vscode, executableResolver, output, options = {}) {
    this.vscode = vscode;
    this.executableResolver = executableResolver;
    this.output = output;
    this.spawnProcess = options.spawnProcess || spawn;
    this.settingsProvider = options.settingsProvider || loadJlsAiSettings;
    this.events = [];
    this.lastContext = null;
  }

  activeFileContext(editor) {
    const document = editor.document;
    const workspace = this.vscode.workspace.getWorkspaceFolder?.(document.uri);
    const diagnostics = (
      this.vscode.languages.getDiagnostics?.(document.uri) || []
    ).map((item) => ({
      code: typeof item.code === "object" ? item.code?.value : item.code,
      message: item.message,
      severity: item.severity,
      line: (item.range?.start?.line ?? 0) + 1,
      column: (item.range?.start?.character ?? 0) + 1,
    }));
    const selection = editor.selection;
    return {
      file: document.fileName,
      fileName: path.basename(document.fileName),
      workspace: workspace?.uri?.fsPath || path.dirname(document.fileName),
      languageId: document.languageId,
      selectedText:
        selection && !selection.isEmpty ? document.getText(selection) : "",
      cursor: {
        line: (selection?.active?.line ?? 0) + 1,
        column: (selection?.active?.character ?? 0) + 1,
      },
      diagnostics,
    };
  }

  event(type, details = {}) {
    const item = { type, timestamp: new Date().toISOString(), ...details };
    this.events.push(item);
    this.events = this.events.slice(-100);
    return item;
  }

  debug(settings, label, value) {
    if (!settings.debug) return;
    this.output.appendLine(
      `[debug] ${label}: ${typeof value === "string" ? value : JSON.stringify(value)}`,
    );
  }

  async execute(editor) {
    const settings = this.settingsProvider();
    const context = this.activeFileContext(editor);
    const executable = this.executableResolver();
    const cwd = path.dirname(context.file);
    const runtimeArgs = ["--no-color", "run", context.file];
    this.lastContext = context;
    this.events = [];

    this.output.clear();
    this.output.show(true);
    this.output.appendLine("[ JLS AI ]");
    this.output.appendLine("");
    this.output.appendLine(`Executando ${context.fileName}...`);
    this.output.appendLine("");
    this.debug(settings, "VSCode command triggered", "jls.executarIA");
    this.debug(settings, "active file", context);
    this.debug(settings, "resolved executable", executable);
    this.debug(settings, "execution request", runtimeArgs);

    if (settings.watch)
      this.event("FILE_EXECUTION_STARTED", { file: context.file });
    const runtime = await processResult(
      executable,
      runtimeArgs,
      { cwd, windowsHide: true },
      (text) => {
        if (settings.nativeDiagnostics) this.output.append(text);
      },
      this.spawnProcess,
    );

    if (runtime.error) {
      this.event("RUNTIME_ERROR", {
        file: context.file,
        message: runtime.error.message,
      });
      this.output.appendLine(
        `Falha ao iniciar o runtime JLScript: ${runtime.error.message}`,
      );
      this.output.appendLine(`Executável procurado: ${executable}`);
      this.vscode.window.showErrorMessage(
        `Não foi possível iniciar a JLS AI: ${runtime.error.message}`,
      );
      return { ...runtime, context, events: this.events };
    }

    const combined = `${runtime.stdout}\n${runtime.stderr}`;
    const diagnosticCodes = [...new Set(combined.match(/JL\d{3}/g) || [])];
    const failed = runtime.exitCode !== 0 || diagnosticCodes.length > 0;
    for (const code of diagnosticCodes) {
      this.event("DIAGNOSTIC_FOUND", { file: context.file, code });
    }
    if (!settings.nativeDiagnostics && !failed && combined.trim()) {
      this.output.append(combined);
      if (!combined.endsWith("\n")) this.output.appendLine("");
    }
    if (!failed) {
      if (settings.watch)
        this.event("FILE_EXECUTION_FINISHED", {
          file: context.file,
          exitCode: 0,
        });
      if (combined && !combined.endsWith("\n")) this.output.appendLine("");
      this.output.appendLine("Execução concluída.");
      if (settings.notifications)
        this.vscode.window.showInformationMessage(
          `${context.fileName} executado com JLS AI.`,
        );
    } else {
      this.event("RUNTIME_ERROR", {
        file: context.file,
        exitCode: runtime.exitCode,
        diagnostics: diagnosticCodes,
      });
      this.output.appendLine("");
      this.output.appendLine(
        runtime.exitCode === 0 && diagnosticCodes.length
          ? `Execução finalizada com diagnóstico ${diagnosticCodes.join(", ")}.`
          : `Execução finalizada com erro (código ${runtime.exitCode}).`,
      );
      if (settings.agentEnabled && settings.aiDiagnostics) {
        const analysis = await this.analyzeFailure(
          executable,
          context,
          runtime,
          settings,
        );
        if (analysis.text) {
          this.output.appendLine("");
          this.output.appendLine("JLS AI:");
          this.output.append(analysis.text);
          if (!analysis.text.endsWith("\n")) this.output.appendLine("");
        }
      }
      if (settings.notifications)
        this.vscode.window.showErrorMessage(
          `${context.fileName} terminou com erro.`,
        );
      if (settings.watch)
        this.event("FILE_EXECUTION_FINISHED", {
          file: context.file,
          exitCode: runtime.exitCode,
          failed: true,
        });
    }

    this.debug(settings, "runtime result", { exitCode: runtime.exitCode });
    this.debug(settings, "diagnostics", diagnosticCodes);
    this.debug(settings, "events", this.events);
    return {
      ...runtime,
      failed,
      context,
      events: this.events,
      diagnosticCodes,
    };
  }

  async analyzeFailure(executable, context, runtime, settings) {
    const approved = await this.vscode.window.showWarningMessage?.(
      "Enviar este código JLScript e os diagnósticos ao Ollama Cloud para análise?",
      { modal: true },
      "Enviar",
    );
    if (approved !== "Enviar")
      return { exitCode: 0, cancelled: true, text: "Transmissão à nuvem cancelada; nenhum código foi enviado." };
    const request = [
      "Explique de forma curta o diagnóstico desta execução JLScript.",
      "Não invente código nem outro runtime.",
      `ActiveFileContext: ${JSON.stringify(context)}`,
      `Runtime exit code: ${runtime.exitCode}`,
      `Runtime output:\n${runtime.stdout}${runtime.stderr}`,
    ].join("\n");
    const encoded = Buffer.from(request, "utf8").toString("base64");
    const args = ["--no-color", "ai", "ask-b64", encoded, "--cloud-approved"];
    this.debug(settings, "JLSAI process", {
      executable,
      args: ["--no-color", "ai", "ask-b64", "<base64>"],
    });
    const result = await processResult(
      executable,
      args,
      { cwd: path.dirname(context.file), windowsHide: true },
      null,
      this.spawnProcess,
    );
    return { ...result, text: `${result.stdout}${result.stderr}`.trim() };
  }
}

module.exports = { JLSAIBridge, loadJlsAiSettings, processResult };
