"use strict";

// Editor contracts come from the same schemas validated by the native parser.
module.exports = function extractUISchema({ metadata, read, source }) {
  const file = "std/ui/ui_schema.cpp";
  const text = read(file);
  const ui = metadata.ui = { elements: {}, aliases: { btn: "button" }, attributes: {}, selectors: ["element", "class", "id"] };
  for (const match of text.matchAll(/add\("([^"]+)",\s*"([^"]+)",\s*(true|false),\s*(true|false),\s*(true|false),\s*Renderer::(\w+)\)/g))
    for (const name of match[1].split(/\s+/).filter(name => name !== "root"))
      ui.elements[name] = { category: match[2], acceptsText: match[3] === "true", acceptsChildren: match[4] === "true",
        voidElement: match[5] === "true", renderer: match[6], nativeSupported: match[6] !== "Unsupported", source: source(file, text, match.index) };
  for (const match of text.matchAll(/children\("([^"]+)",\s*"([^"]+)"\)/g))
    if (ui.elements[match[1]]) ui.elements[match[1]].allowedChildren = match[2].split(/\s+/);
  // The schema shares the same child restriction for each table section.
  const sections = text.match(/for\s*\(const auto \*\s*group:\s*\{([\s\S]*?)\}\)\s*children\(group,\s*"([^"]+)"\)/);
  if (sections) for (const match of sections[1].matchAll(/"([^"]+)"/g))
    ui.elements[match[1]].allowedChildren = sections[2].split(/\s+/);
  for (const match of text.matchAll(/add\("([^"]+)",\s*Kind::(\w+)(?:,\s*"([^"]*)")?\)/g))
    for (const name of match[1].split(/\s+/))
      ui.attributes[name] = { kind: match[2], elements: (match[3] || "").split(/\s+/).filter(Boolean), source: source(file, text, match.index) };
  const aliasBody = text.slice(text.indexOf("UIElements::attributeName"), text.indexOf("UIElements::booleanAttribute"));
  for (const match of aliasBody.matchAll(/\{\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\}/g))
    if (ui.attributes[match[2]]) ui.attributes[match[1]] = { ...ui.attributes[match[2]], aliasOf: match[2] };

  ui.events = Object.fromEntries(Object.entries(ui.attributes).filter(([, contract]) => contract.kind === "Event"));
  const parserFile = "frontend/parser/ui_style.cpp", parserText = read(parserFile);
  ui.pseudoStates = [...new Set([...parserText.matchAll(/pseudo\s*!=\s*"([^"]+)"/g)].map(match => match[1]))];
  ui.pseudoAliases = Object.fromEntries([...parserText.matchAll(/if\s*\(pseudo\s*==\s*"([^"]+)"\)\s*pseudo\s*=\s*"([^"]+)"/g)].map(match => [match[1], match[2]]));
  const webText = read("std/ui/ui_web_document.cpp");
  const webGate = webText.match(/definition\.renderer\s*==\s*UIElements::Renderer::Unsupported([\s\S]*?)\)\s*fail/);
  const webExcluded = new Set([...(webGate?.[1] || "").matchAll(/elementType\s*==\s*"([^"]+)"/g)].map(match => match[1]));
  for (const [name, node] of Object.entries(ui.elements)) node.webSupported = node.nativeSupported && !webExcluded.has(name);

  const styleFile = "std/style/style_schema.cpp", style = read(styleFile);
  metadata.style = { properties: {} };
  const types = { Color: "Color | String", Boolean: "Boolean", Dimension: "Number | StyleLength | String", Spacing: "Number | StyleLength | String", Opacity: "Number (0..1)", Text: "String", State: "Object" };
  for (const match of style.matchAll(/\{\s*"([^"]+)"\s*,\s*\{\s*"([^"]+)"\s*,\s*Kind::(\w+)\s*\}\s*\}/g)) {
    const [, name, canonical, kind] = match;
    const terminal = ["cor", "fundo", "negrito", "italico", "sublinhado"].includes(canonical);
    metadata.style.properties[name] = { canonical, kind, type: types[kind] || "Object | String | Number",
      contexts: terminal ? ["terminal", "ui", "base"] : ["ui", "base"],
      description: `Define ${canonical}.` + (name !== canonical ? ` Alias de \`${canonical}\`.` : ""), source: source(styleFile, style, match.index) };
  }
  // Read the additional schema's direct, loop and alias registrations in the
  // same order as C++. No editor-only CSS property catalog is maintained here.
  const extraStart = style.indexOf("additionalProperties()");
  const extraEnd = style.indexOf("void enrich", extraStart);
  const extra = style.slice(extraStart, extraEnd);
  const record = (name, canonical, kind, at) => {
    metadata.style.properties[name] = {
      canonical, kind, type: types[kind] || "Object | String | Number",
      contexts: ["ui", "base"], nativeSupported: false,
      description: `Define ${canonical}. Reconhecida pelo schema; a aplicação depende das capacidades do backend. A renderização Win32 não implementa esta propriedade.` + (name !== canonical ? ` Alias de \`${canonical}\`.` : ""),
      source: source(styleFile, style, extraStart + at),
    };
  };
  for (const match of extra.matchAll(/add\("([^"]+)",\s*"([^"]*)",\s*Kind::(\w+)\)/g))
    for (const name of new Set([match[1], match[2]].filter(Boolean))) record(name, match[2] || match[1], match[3], match.index);
  for (const match of extra.matchAll(/for\s*\(const char \*\s*property\s*:\s*\{([\s\S]*?)\}\)\s*add\(property,\s*"",\s*Kind::(\w+)\)/g))
    for (const name of [...match[1].matchAll(/"([^"]+)"/g)].map(item => item[1])) record(name, name, match[2], match.index);
  const alias = (name, target, at) => {
    if (!metadata.style.properties[target]) throw new Error(`Unknown style schema alias target ${target}`);
    const node = metadata.style.properties[target];
    metadata.style.properties[name] = {...node, description: `Alias de \`${target}\`. ${node.description}`, source: source(styleFile, style, extraStart + at)};
  };
  for (const match of extra.matchAll(/out\.insert_or_assign\("([^"]+)",\s*out\.at\("([^"]+)"\)\)/g)) alias(match[1], match[2], match.index);
  const aliasLoopStart = extra.search(/for\s*\(const auto\s*&\s*entry\s*:/);
  for (const match of (aliasLoopStart < 0 ? "" : extra.slice(aliasLoopStart)).matchAll(/\{\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\}/g)) alias(match[1], match[2], aliasLoopStart + match.index);

  const describe = (node, documentation, parameters, example) => {
    if (!node) throw new Error("UI documentation refers to a missing runtime member");
    node.documentation = documentation;
    if (parameters) node.parameters = parameters;
    if (example) node.example = example;
  };
  metadata.roots.ui.documentation = "Cria interfaces desktop declarativas. WebView2 apresenta DOM/CSS; Win32 permanece disponível com capacidades limitadas. Importe #ui antes de usar.";
  for (const name of ["janela", "window"])
    describe(metadata.roots.ui.children[name], "Cria uma janela nativa. Defina os elementos com app.ui({...}) e abra com app.abrir().", [], `import #ui\nva app = ui.${name}()\napp.ui({ h1 = "Olá, JLScript!" })\napp.abrir()`);
  const methods = metadata.types.UIWindow.children;
  for (const name of ["titulo", "title", "nome", "name", "icone", "icon", "orientacao", "orientation"])
    describe(methods[name], ({titulo:"Define o título da janela.",title:"Define o título da janela.",nome:"Define o nome da aplicação.",name:"Define o nome da aplicação.",icone:"Define o caminho do ícone da janela.",icon:"Define o caminho do ícone da janela.",orientacao:"Define a orientação: retrato/portrait ou paisagem/landscape.",orientation:"Define a orientação: portrait/retrato ou landscape/paisagem."})[name], [{name: "valor", type: "string"}]);
  for (const name of ["abrir", "open"])
    describe(methods[name], "Abre a janela e processa seus eventos até ela ser fechada. Defina app.ui({...}) antes desta chamada.", [], `app.${name}()`);
  for (const name of ["motor", "backend"])
    describe(methods[name], "Consulta ou escolhe o backend antes de abrir: auto/automatico, web/webview2 ou win32/nativo/native. auto prefere WebView2 quando disponível.", [{name:"backend",type:"string",optional:true}], `app.${name}("web")`);
  for (const name of ["fechar", "close"])
    describe(methods[name], "Solicita fechamento limpo da janela. O suporte ao fechamento programático depende do renderer.", []);
  for (const name of ["atualizar", "update"])
    describe(methods[name], "Publica o estado atual da árvore e dos estilos para o renderer. O backend web preserva controles quando as bindings não mudam.", []);
  for (const name of ["texto", "text"])
    describe(methods[name], "Lê o texto de um elemento por ID; com o segundo argumento substitui seu conteúdo e remove os descendentes, como textContent.", [{name:"id",type:"string"},{name:"texto",type:"string",optional:true}], `app.${name}("titulo", "Olá, JLScript!")`);
  for (const name of ["valor", "value"])
    describe(methods[name], "Lê ou altera o valor do controle identificado por ID. Checkbox/radio/switch usam booleano; select multiple usa lista.", [{name:"id",type:"string"},{name:"valor",type:"string | number | boolean | list",optional:true}], `app.${name}("nome")`);
  for (const name of ["atributo", "setAttribute"])
    describe(methods[name], "Altera um atributo permitido pelo schema. Não registra callbacks; IDs duplicados e tipos incompatíveis geram erro.", [{name:"id",type:"string"},{name:"atributo",type:"string"},{name:"valor",type:"unknown"}], `app.${name}("confirmar", "disabled", true)`);
  for (const name of ["obter", "get"])
    describe(methods[name], "Retorna uma cópia dos atributos e do estado do elemento por ID, incluindo text/texto, elementType e valor atual do controle.", [{name:"id",type:"string"}], `app.${name}("nome")`);
  describe(methods.ui, "Define a árvore de elementos da janela. Os atributos usam =; eventos recebem funções.", [{name:"elementos",type:"UIElement"}], 'app.ui({\n    main {\n        h1 = "Olá mundo"\n        button("Entrar", click=entrar)\n    }\n})');
  describe(methods.style, "Aplica estilos à janela ou uma folha de seletores por elemento, classe e id. Aceita aliases em português e inglês.", [{name:"estilos",type:"StyleObject | StyleSheet"}], 'app.style({ body { padding=24px; fundo="#18181b" } })');
  for (const name of ["informacoes", "info"])
    describe(methods[name], "Retorna nome, dispositivo, plataforma, orientação e dimensões configuradas da janela.", []);
  for (const name of ["dispositivo", "device"]) {
    describe(methods[name], "Seleciona o dispositivo de preview. Sistema e dimensões são argumentos nomeados opcionais.", [
      {name:"tipo",type:"string"},
      {name:"sistema",aliases:["system"],type:"string",optional:true},
      {name:"largura",aliases:["width"],type:"number | StyleLength",optional:true},
      {name:"altura",aliases:["height"],type:"number | StyleLength",optional:true},
    ], `app.${name}("celular", sistema="android", largura=390px, altura=844px)`);
    methods[name].acceptsNamed = true;
    methods[name].maxArgs = 4;
  }
};
