let api;

function connect(language) {
  if (language?.version !== 1 || typeof language.processResult !== "function")
    throw new Error("Atualize a extensão JLScript Language para usar JLScript Tools.");
  api = language;
}

function processResult(...args) {
  if (!api) throw new Error("JLScript Language ainda não foi ativada.");
  return api.processResult(...args);
}

function copilotContext(...args) {
  return typeof api?.copilotContext === "function" ? api.copilotContext(...args) : "";
}

module.exports = { connect, processResult, copilotContext, localInline: (...args) => api?.localInline?.(...args) || [], isCodeAt: (...args) => api?.isCodeAt?.(...args) ?? true };
