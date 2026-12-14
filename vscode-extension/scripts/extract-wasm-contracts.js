// Keep browser-only contracts separate from native ones.
module.exports = (read, windowType) => {
  const generator = read("application/cli/wasm_ui_generator.hpp");
  const runtime = read("application/cli/wasm_ui_runtime.hpp");
  const bridge = read("application/cli/wasm_native_bridge.hpp");
  const shared = read("std/ui/ui_shared_methods.def");
  const windowMembers = {};
  const iaMembers = {};
  const browser = "WASM no navegador";
  const both = "Nativo e WASM";
  const from = (file, code, offset) => ({
    file: "src/" + file, line: code.slice(0, offset).split(/\r?\n/).length,
  });
  const node = (returnType, documentation, names, min, max, compatibility, source) => ({
    kind: "method", returnType, signatureKnown: true, minArgs: min, maxArgs: max,
    compatibility, documentation, source,
    parameters: names.map(([name, type]) => ({ name, type })),
  });
  const entries = [...shared.matchAll(/^JLS_UI\(\s*(\w+)\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*"([^"]+)"\s*,\s*"([^"]*)"\s*,\s*"([^"]*)"\s*\)/gm)];
  const declared = (shared.match(/^\s*JLS_UI\(/gm) || []).length;
  if (!entries.length || entries.length !== declared || !generator.includes("JlsUIShared::find(name)"))
    throw new Error("O contrato compartilhado de UIWindow mudou.");
  const native = read("std/ui/ui_module.cpp");
  if (!native.includes("JlsUIShared::find(name)")) throw new Error("Métodos compartilhados removidos do UIWindow nativo.");
  for (const [line, id, pt, en, min, max, result, params, doc] of entries) {
    const type = name => name === "id" || name === "chave" || name === "texto" ? "string" :
      id === "progress" && name === "valor" ? "number" : "any";
    const signature = node(result, doc, params.split(",").filter(Boolean).map(n => [n, type(n)]),
      Number(min), Number(max), both, from("std/ui/ui_shared_methods.def", shared, shared.indexOf(line)));
    for (const [name, alias] of [[pt, en], [en, pt]]) {
      windowType.children[name] = { ...windowType.children[name], ...signature, aliases: name === alias ? [] : [alias] };
      windowMembers[name] = windowType.children[name];
    }
  }
  const opt = (name,type) => [name,type];
  const add = (names, result, doc, params, min=params.length, max=params.length) => {
    for (const name of names) {
      const at = generator.indexOf('name=="' + name + '"');
      if (at === -1) throw new Error("Método WASM ausente do gerador: " + name);
      windowMembers[name] = {
        ...node(result, doc, params, min, max, browser, from("application/cli/wasm_ui_generator.hpp", generator, at)),
        aliases: names.filter(n => n !== name),
      };
    }
  };
  add(["uiAppend"], "null", "Acrescenta uma árvore declarativa.", [opt("elementos","UIElement")]);
  add(["montar"], "null", "Monta uma árvore declarativa no elemento indicado.", [opt("id","string"),opt("elementos","UIElement")]);
  add(["store"], "null", "Salva JSON no armazenamento local.", [opt("chave","string"),opt("valor","any")]);
  add(["load"], "any", "Lê um valor salvo.", [opt("chave","string")]);
  add(["removeStore"], "null", "Remove a chave do armazenamento local.", [opt("chave","string")]);
  add(["route"], "null", "Associa um caminho a um elemento.", [opt("caminho","string"),opt("id","string")]);
  add(["navegar","navigate"], "null", "Ativa uma rota registrada ou um caminho concreto.", [opt("caminho","string")]);
  add(["iniciar"], "null", "Define a página inicial.", [opt("pagina","string")]);
  add(["paginaAtual"], "any", "Retorna o identificador da página ativa ou null.", []);
  add(["parametroRota","routeParam"], "any", "Lê parâmetro da rota ativa ou retorna null.", [opt("nome","string")]);
  add(["protegerPagina"], "null", "Guarda visual da rota; a autorização dos dados é feita no host.", [opt("pagina","string"),opt("login","string")]);
  add(["aoFrame","onFrame"], "null", "Agenda quadro síncrono com delta em ms e FPS limitado.", [opt("evento","function"),opt("fps","number")],1,2);
  add(["pararFrame","stopFrame"], "null", "Encerra o callback de quadro.", []);
  add(["agendar","schedule"], "null", "Agenda callback único com atraso limitado.", [opt("ms","number"),opt("evento","function")]);
  add(["estiloElemento","elementStyle"], "null", "Aplica estilo validado a um elemento ou restaura o base.", [opt("id","string"),opt("estilo","any")]);
  add(["rolar","scroll"], "null", "Rola um elemento, opcionalmente até a posição informada.", [opt("id","string"),opt("posicao","number")],1,2);
  add(["markdown","renderMarkdown"], "null", "Renderiza Markdown em um elemento.", [opt("id","string"),opt("texto","string")]);
  add(["skeleton","carregamento"], "null", "Ativa ou desativa o carregamento visual.", [opt("id","string"),opt("ativo","boolean")]);
  add(["limparElemento","clearElement"], "null", "Limpa o conteúdo de um elemento.", [opt("id","string")]);
  add(["removerElemento","removeElement"], "null", "Remove um elemento da página.", [opt("id","string")]);
  add(["valor","value"], "any", "Consulta ou altera o valor de um elemento.", [opt("id","string"),opt("valor","any")],1,2);
  add(["atributo","setAttribute"], "null", "Altera um atributo de um elemento.", [opt("id","string"),opt("nome","string"),opt("valor","any")]);
  add(["titulo","title"], "null", "Define o título do documento.", [opt("titulo","string")]);
  add(["motor","backend"], "null", "No WASM, aceita o literal web.", [opt("motor","string")]);
  add(["abrir","open"], "null", "Indica que o app deve ser exibido; não abre uma nova janela no WASM.", []);
  add(["atualizar","update"], "null", "Compatibilidade com UI: o DOM é atualizado pelo host.", []);
  const done = opt("sucesso","function"), fail = opt("falha","function");
  const requestOptions = ["method","headers","body","timeout"];
  for (const key of requestOptions)
    if (!runtime.includes("config." + key) && !runtime.includes('config, "' + key + '"'))
      throw new Error("A configuração de request no WASM mudou: " + key);
  const methods = runtime.match(/\[(?:"[A-Z]+"(?:,\s*)?)+\]\.includes\(method\)/)?.[0]?.match(/[A-Z]+/g);
  if (!methods) throw new Error("A lista de métodos HTTP WASM mudou no runtime.");
  add(["fetch"], "null", "Executa GET assíncrono, com callbacks de sucesso e de erro.", [opt("url","string"),done,fail]);
  add(["request"], "null", "Executa HTTP assíncrono: " + methods.join(", ") + ". Opções: method, headers, body e timeout.", [opt("url","string"),opt("opcoes","object"),done,fail]);
  add(["stream","transmitir"], "null", "Executa streaming HTTP com callbacks de dados, fim e erro.", [opt("url","string"),opt("opcoes","object"),opt("dados","function"),done,fail]);
  add(["nativo","native"], "null", "Solicita operação autorizada do Native Bridge.", [opt("operacao","string"),opt("argumentos","list"),done,fail]);
  for (const name of ["ui","style","wind"]) {
    if (!windowType.children[name] || !generator.includes('name=="' + name + '"')) throw new Error("Contrato WASM ausente: " + name);
    windowMembers[name] = { ...windowType.children[name], compatibility: name === "style" ? both + " (subconjunto de estilo)" : both };
  }
  const addIA = (names, args, op, doc, returnType = "null") => {
    if (op ? !bridge.includes('"ia.' + op + '"') : !runtime.includes("web_native_cancel()")) throw new Error("Operação da ponte #ia ausente: " + op);
    for (const name of names) {
      const at = generator.indexOf('name=="' + name + '"', generator.indexOf('if(isModule(m->objeto,"ia"))'));
      if (at === -1) throw new Error("Método WASM #ia ausente: " + name);
      const params = op ? [...args, done, fail] : args;
      iaMembers[name] = { ...node(returnType, doc + (op ? " Requer Native Bridge ativa." : ""), params, params.length, params.length,
        browser, from("application/cli/wasm_ui_generator.hpp", generator, at)), aliases: names.filter(n => n !== name) };
    }
  };
  addIA(["perguntar","conversar","ask"], [opt("texto","string")], "perguntar", "Envia texto e recebe a resposta no callback.");
  addIA(["embeddings"], [opt("texto","string")], "embeddings", "Recebe os embeddings no callback.");
  addIA(["estado"], [], "estado", "Consulta se a ponte está ativa e seu backend.");
  addIA(["historico"], [], "historico", "Consulta as mensagens da sessão.");
  addIA(["limparHistorico"], [], "limparHistorico", "Limpa as mensagens.");
  addIA(["configuracao"], [], "configuracao", "Consulta os parâmetros da sessão.");
  addIA(["estatisticas"], [], "estatisticas", "Consulta as estatísticas da sessão.");
  addIA(["regenerarTransmitindo","streamRegenerate"], [opt("trecho","function")], "regenerarTransmitindo", "Substitui o ultimo turno somente ao concluir a regeneracao em streaming.");
 addIA(["regenerar"], [], "regenerar", "Regenera a última resposta.");
  addIA(["transmitir","streamChat"], [opt("texto","string"),opt("trecho","function")], "transmitir", "Entrega trechos reais sem esperar a resposta completa.");
  addIA(["cancelar","cancelStream"], [], null, "Interrompe o streaming ativo na página.", "boolean");
  return { windowMembers, iaMembers };
};
