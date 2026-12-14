





<div align="center"><img src="public/jlscript-brand.png" alt="Marca oficial JLScript" width="240">
JLScript
Código que fala a sua língua.

Linguagem de programação brasileira · Português e inglês · Runtime C++ · Ecossistema de desenvolvimento próprio



![Documentação](https://img.shields.io/badge/Documentação-PT--BR-8B5CF6)
![Projetos](https://img.shields.io/badge/Projetos-11-06B6D4)


Portal oficial · Download · Documentação · Projetos · JLShell

<img src="public/hero-jlscript.png" alt="Arte de apresentação do ecossistema JLScript" width="100%"></div>
Este repositório reúne o portal, documentação, exemplos e extensões públicas. O núcleo atual do compilador/runtime não é disponibilizado integralmente aqui. Atualização editorial: 13/12/2026. A versão 4.2.0 é a declarada no manifesto da extensão; consulte jls --version para identificar o runtime instalado.

Sumário
História e identidade
O que é JLScript
Download e instalação
Primeiros passos
Sintaxe e Core
Arquitetura e backends
Bibliotecas e módulos
CLI e comandos
JLShell
Visual Studio Code
UI, Style e Web Engine
JLS AI e Complements AI
Projetos práticos
Documentação
Estado atual e roadmap
Desenvolvimento do portal
Contribuição e licença
História e identidade
JLScript nasceu no Brasil, durante os estudos de programação de Lucas Aguiel, a partir de uma pergunta: como uma linguagem de programação funciona por dentro?

Os primeiros experimentos com sintaxe evoluíram para um interpretador, análise léxica e sintática, representação de programas, bibliotecas, terminal, compilação, integração com editores e ferramentas para aplicações. O nome reúne as iniciais J e L, de Joicy Costa e Lucas Aguiel, com Script, referência à programação. A identidade visual combina preto, branco, azul, ciano, roxo e rosa.

O objetivo não é substituir outras linguagens, mas construir um ecossistema próprio que facilite a aprendizagem e permita desenvolver aplicações reais. A possibilidade de utilizar termos em português e inglês aproxima a programação de novos desenvolvedores sem abandonar conceitos tradicionais.

O que é JLScript
Componente	Finalidade
Core	Variáveis, expressões, funções, escopos, controle de fluxo, coleções, texto e arquivos.
Runtime C++	Interpretação, serviços nativos, bibliotecas e integração com o sistema.
Developer Engine	Análise estática, AST, símbolos, diagnósticos e metadados de contratos.
JLShell	Terminal interativo integrado ao executável principal.
Native Build / DISC	Fluxos de compilação e empacotamento para alvos suportados.
Web Engine / WASM	Exportação de interfaces web e comunicação controlada com o host.
UI e Style	Interfaces declarativas, estilos, eventos e responsividade.
JLS AI	Assistência de programação e recursos de IA conforme configuração.
Extensões VS Code	Sintaxe, temas, ícones, sugestões, diagnóstico e execução.
Language Development Kit	Experimentos de criação de linguagens com definições próprias.
Download e instalação
<div align="center">




</div>
Download	Observação
JLScript-Setup-1.0.0.exe	Instalador Windows já publicado; o nome do pacote não confirma a versão do runtime interno.
Arquivos disponíveis
Diretório público de downloads.
JLScript Language	Página da extensão; confira a versão distribuída.
Código do portal e exemplos (ZIP)	Snapshot público, não substitui a instalação do runtime.
Releases	Releases quando publicados.
Download do runtime Windows x64 (candidato avulso)


Arquivo	Detalhes
jls.exe	Windows x64 · 15,854,041 bytes · executável avulso, não é instalador.
SHA-256
Verificação de integridade do arquivo distribuído.
SHA-256: e4ec0113451100783614496b85bf2506b8deef85637989919e8fb616754feda9

O binário foi fornecido pelo mantenedor; a versão, a execução em Windows e a compatibilidade com as dependências não foram verificadas nesta revisão. A análise estática do PE não encontrou tabela de certificado Authenticode incorporada. Isso não é uma auditoria de segurança.

Além das DLLs do Windows, a tabela de importação inclui libgcc_s_seh-1.dll, libwinpthread-1.dll, libstdc++-6.dll, libarchive-13.dll, libcrypto-3-x64.dll, libcurl-4.dll e zlib1.dll. Use as versões compatíveis da instalação original, incluindo dependências transitivas; não baixe DLLs de sites aleatórios.

Confira a integridade e, em uma instalação compatível, a versão:

Get-FileHash .\jls.exe -Algorithm SHA256
.\jls.exe --version
.\jls.exe doctor
O hash confirma a correspondência com o arquivo distribuído, não sua segurança. O download avulso não substitui um pacote com todas as dependências.

Instalação no Windows
Baixe o instalador, confira sua procedência e siga as instruções. Abra um novo PowerShell:

Get-Command jls
jls --version
jls --help
jls doctor
Se o executável não estiver no PATH, use seu caminho completo. O VS Code precisa do runtime para executar os programas. Recursos recentes podem exigir um candidato posterior ao instalador publicado.

Executável avulso
Um executável Windows x64 pode exigir DLLs do compilador, rede, criptografia, compactação e componentes adicionais. O arquivo jls.exe sozinho não constitui um instalador completo. Preserve as dependências compatíveis e faça backup antes de atualizar uma instalação existente.

Primeiros passos
Crie main.jls:

va nome = "JLScript"
mostrar("Ola, " + nome + "!")
jls check main.jls
jls run main.jls
Saída esperada: Ola, JLScript!.

Para aprender usando os exemplos públicos:

git clone https://github.com/eohlczinn/jlscript.dev.git
cd jlscript.dev
jls run examples/basics/01-ola.jls
Guia de exemplos · Comandos · Fluxos.

Sintaxe e Core
Variáveis, funções e conversões
va nome = "Lucas"
let linguagem = "JLScript"
va ativo = true

func soma(a, b) {
    retorne a + b
}

va dobro = (n)->n * 2
mostrar(nome)
mostrar(linguagem)
mostrar(soma(10, 20))
mostrar(dobro(21))
mostrar(int("42"))
Exemplo completo.

Condições, listas e objetos
va pessoa = {nome: "Lucas"}
va valores = [1, 2, 3]

se (valores.tem(2)) {
    mostrar(pessoa.nome)
}
mostrar(valores[0])
mostrar("Ola mundo".indice("mundo"))
Listas e strings usam índices a partir de zero. Métodos nativos possuem aliases PT/EN quando definidos no catálogo oficial. O Core também oferece callbacks, escopos, exceções e conversões. Consulte coleções, strings e semântica.

Pipeline
func dobrar(n) {
    retorne n * 2
}
func incrementar(n) {
    retorne n + 1
}
va resultado = 10
>> dobrar()
>> incrementar()
mostrar(resultado)
Resultado esperado no interpretador: 21. O operador >> encadeia transformações. A disponibilidade de pipeline, extração << e demais construções varia por backend. Exemplo · Compatibilidade.

Importação e JSON
import #json como dados
va usuario = dados.ler("{\"nome\":\"Lucas\"}")
mostrar(usuario.nome)
CLI programável
import #cli
va app = cli.criar({nome: "saudacao", versao: "1.0.0"})
va dizer = app.comando({nome: "dizer", aliases: ["say"]})
dizer.arg("nome", {obrigatorio: true, tipo: "texto"})
dizer.executar(func(ctx) {
    cli.escrever("Ola, " + ctx.args.nome)
})
app.iniciar()
Salve como saudacao.jls e consulte jls run saudacao.jls -- --help ou execute jls run saudacao.jls -- dizer Lucas. Contratos de CLI.

Arquitetura e backends
O diagrama representa as áreas do ecossistema, não uma promessa de paridade. O interpretador é a referência para a semântica. O emissor C++ tem cobertura incremental; emissão de bytecode não comprova execução em VM. O Web Engine usa WASM, recursos web e, em determinados projetos, uma ponte com o host.

Destino	Situação documentada
Windows	Execução e empacotamento registrados; confira jls targets.
Web / WASM	Exportação e preview para subconjuntos suportados.
C++ nativo	Cobertura em evolução e diferenças de semântica em investigação.
Bytecode JLB / JLSB	Emissão e validação possuem contratos específicos; execução geral não garantida.
Android / Android TV	Detecção de ferramentas e roadmap; APK/AAB não garantidos.
Linux, macOS, iOS	Distribuição não confirmada como pronta neste snapshot.
Baseline de backends · Matriz de compatibilidade · Contratos · Targets.

Bibliotecas e módulos
Área	Bibliotecas e recursos documentados
Dados	#json, #csv, #xml, coleções nativas
Arquivos	#fs (preferencial), #file (alias legado), bytes
Matemática	#math, Calc Engine / #calc conforme versão
HTTP e rede	#api, #net, #watch
Sistema	#system, #env, #process, tempo nativo
Concorrência	#thread, fluxos assíncronos conforme contrato
Persistência	#database, SQL
Segurança	#crypto, #compress
Interfaces	#ui, #style
Ferramentas	#cli, #test, #log, #compiler
Integrações	#email, #whatsapp, #connector, #mobile
IA	#ia, provedores e sessões conforme runtime
Nem todas as operações possuem o mesmo nível de suporte. Integrações externas podem exigir credenciais, serviços, dependências ou permissões. Use somente contas e recursos autorizados.

Referência de módulos · Core, JSON, filesystem e CLI · API nativa · Calc Engine · Gerenciador de pacotes.

CLI e comandos
Execute os comandos no PowerShell ou CMD. Digite jls --help e jls <comando> --help para conferir as opções da versão instalada.

Comando de exemplo	Uso
jls --version	Versão instalada.
jls run main.jls	Executar código.
jls check main.jls	Analisar sem executar.
jls check . --deep	Analisar um projeto.
jls check main.jls --format json	Diagnóstico estruturado.
jls check main.jls --tokens	Consultar tokens.
jls inspect main.jls --ast	Consultar a AST.
jls explain JL002	Explicar diagnóstico.
jls fix main.jls --dry-run	Prévia de correções.
jls compile main.jls	Solicitar geração de bytecode.
jls build main.jls --target windows	Solicitar build Windows.
jls dist app.jls --target wasm	Exportar projeto web compatível.
jls preview --wasm --port 8084	Servidor local de preview.
jls targets	Listar alvos.
jls doctor	Diagnosticar ambiente.
jls test --help	Consultar runner de testes.
jls install --help	Consultar instalação de dependências.
jls model --help	Consultar configuração de modelos.
O inventário público registra 59 entradas de CLI. Esta lista reproduz o catálogo versionado, não uma validação do executável atual. Consulte a ajuda antes de executar comandos que alteram arquivos ou o ambiente.

<details> <summary>Ver todas as 59 entradas catalogadas</summary>
Comando	Aliases	Finalidade
jls run	executar, -r	Executa um arquivo JLScript
jls preview	—	Abre o JLScript Device Preview
jls targets	—	Lista targets de build
jls clean	—	Remove intermediários de build
jls build	compilar	Compila para executavel nativo
jls disc	—	Empacota aplicativo Windows em disc/
jls dist	—	Gera distribuicao web estatica com CSS e JSON
jls toolchain	—	Diagnostica ferramentas WASM
jls package-info	—	Consulta metadados publicos de npm, PyPI e GitHub
jls audit	—	Verifica integridade local de dependencias
jls compile	bytecode	Gera bytecode JLScript
jls verify-bytecode	—	Valida bytecode JLScript
jls test	testar	Executa testes do projeto
jls fmt	formatar	Formata codigo JLScript
jls lint	analisar	Analisa codigo JLScript
jls check	verificar	Analise estatica do projeto
jls inspect	inspecionar	Inspeciona tokens e AST sem executar
jls symbols	simbolos	Lista declaracoes do codigo
jls libraries	bibliotecas	Lista bibliotecas importaveis
jls docs	documentar	Consulta o catalogo de simbolos
jls metadata	—	Exporta o catalogo de contratos do Inspector
jls explain	explicar	Explica um diagnostico oficial
jls cli	—	Registra e executa CLIs do projeto
jls self-update	—	Atualiza a linguagem JLScript
jls install	instalar, add, adicionar	Gerencia dependencias e providers
jls uninstall	desinstalar, remove, remover	Gerencia dependencias e providers
jls update	atualizar	Gerencia dependencias e providers
jls list	listar	Gerencia dependencias e providers
jls search	buscar	Gerencia dependencias e providers
jls info	informacoes	Gerencia dependencias e providers
jls packages	pacotes	Gerencia dependencias e providers
jls module	modulo	Valida, empacota e resolve modulos JLScript
jls repl	—	Abre o terminal original ou executa comandos JLScript
jls config	configurar	Configura a CLI
jls new	—	Cria um projeto
jls create	criar	Cria projeto ou aplicativo
jls init	iniciar	Inicializa um projeto
jls fix	corrigir	Aplica correcoes seguras
jls ai	ia	Abre ou consulta a JLS AI
jls model	modelo	Gerencia modelos de IA para preview
jls doctor	diagnostico	Verifica o ambiente
jls dev	—	Ferramentas do checkout de desenvolvimento
jls language	linguagem	Cria e executa linguagens do #compiler
jls selfhost	—	Ferramentas de self-hosting da JLScript
jls help	--help, -h, ajuda	Ajuda por comando ou categoria
jls version	--version, -v, versao	Versao do runtime
jls icons	icones	Search local SVG icons
jls wind	classes-css	List utility CSS classes
jls css-properties	propriedades-css	List supported style schema names
jls html-elements	elementos-html	List UI schema elements (includes capability-gated elements)
jls fonts	fontes	List suggested font families (not installed-font inventory)
jls wind-css	—	Generate CSS from utility classes
jls detect	detectar	Detect project markers / Detecta tecnologias
jls stats	estatisticas	Count files and bytes / Estatisticas
jls files	arquivos	List files / Lista arquivos
jls grep	procurar	Literal search / Pesquisa literal
jls hash	—	SHA-256 file digest
jls json	—	Parse JSON / Valida JSON
jls http	—	HTTPS GET request / Consulta HTTPS
</details>
Guia CLI · Fluxos · Inventário JSON.

JLShell
O JLShell centraliza a experiência interativa no executável jls. A direção da arquitetura é evitar um segundo motor independente.

jls
Dentro da sessão, digite uma linha por vez:

.help
va preco = 80
va quantidade = 3
mostrar(preco * quantidade)
Resultado esperado: 240. Comandos da sessão são diferentes da CLI externa. Use .help e .help <comando>.

Entrada	Função
.help	Ajuda por categoria ou comando.
.system help	Ajuda dos recursos do sistema.
.ai	Recursos de IA.
.editor	Modo de edição multilinha conforme versão.
Tab / Ctrl+Espaço	Completar código e comandos.
Ctrl+R	Pesquisar histórico.
Ctrl+L	Limpar visualização.
Ctrl+C	Interromper entrada ou execução.
O inventário público registra 102 entradas de JLSHELL. Esta lista reproduz o catálogo versionado, não uma validação do executável atual. Consulte a ajuda antes de executar comandos que alteram arquivos ou o ambiente.

<details> <summary>Ver todas as 102 entradas catalogadas</summary>
Comando	Aliases	Finalidade
.start	—	Inicia um programa em segundo plano
.jobs	—	Lista tarefas e codigos de saida
.wait	—	Aguarda ou cancela uma tarefa
.stop	—	Aguarda ou cancela uma tarefa
.exec	—	Executa um programa usando argumentos separados
.alias	—	Lista ou cria alias da sessao
.unalias	—	Remove um alias da sessao
.env	—	Consulta ou define variavel de ambiente da sessao
.unset	—	Remove variavel na sessao
.tools	—	Localiza ferramentas de desenvolvimento
.pkg	—	Adapta gerenciadores npm e pip
.script	—	Executa um script local pelo terminal original
.project	—	Detecta a tecnologia do projeto atual
.help	ajuda, help	Comandos e atalhos do JLShell
.version	versao	Versao do runtime e JLShell
.info	info	Informacoes do runtime ou de um pacote
.history	historico	Historico local, com filtro de segredos
.load	—	Carrega um arquivo na sessao atual do JLShell
.debug	—	Alterna detalhes de depuracao
clear	limpar, cls	Limpa a tela e o scrollback; atalho Ctrl+L
.color	—	Forca cores mesmo sem suporte ANSI detectado
sair	.exit, .quit, .sair, exit, quit	Encerra a sessao e volta ao terminal; Ctrl+D/Ctrl+Z com linha vazia
.editor	—	Bloco multiline; Ctrl+D executa, Ctrl+C cancela
.break	—	Cancela o bloco atual
.reset	—	Recria somente o contexto do runtime
.vars	—	Lista nomes e tipos, sem avaliar propriedades
.modules	—	Bindings de modulos carregados
.cwd	pwd	Diretorio atual real
.cd	cd	Muda o diretorio da sessao
.config	—	Configuracao do terminal
.theme	—	Seleciona tema do terminal
.reload	—	Executa novamente o ultimo arquivo solicitado
.time	—	Executa codigo e informa tempo real
.status	—	Estado local, sem consultas de rede
.context	—	Arquivo, projeto, cwd, variaveis e modulos
.vscode	—	Estado do handshake local com o VS Code
.system	—	Informacoes e operacoes locais explicitas
.monitor	—	Painel ao vivo: CPU, RAM, rede e taxa de atualizacao
.traffic	—	Velocidade real de envio e recebimento das interfaces
.uptime	—	Tempo de atividade do Windows
.ls	ls	Operacao local: ls
.dir	dir	Operacao local: dir
.tree	tree	Operacao local: tree
.cat	cat	Operacao local: cat
.open	open	Operacao local: open
.which	which	Operacao local: which
.where	where	Operacao local: where
.ai	—	Consulta JLS_AI ou alterna o modo de conversa
.registry	jlsr, jls-registry	Registry oficial nesta sessao
.preview	—	Controla o preview do runtime nesta sessao
.run	.executar, .-r	Executa um arquivo JLScript
.targets	—	Lista targets de build
.clean	—	Remove intermediários de build
.build	.compilar	Compila para executavel nativo
.disc	disc	Empacota aplicativo Windows em disc/
.dist	dist	Gera distribuicao web estatica com CSS e JSON
.toolchain	toolchain	Diagnostica ferramentas WASM
.package-info	package-info	Consulta metadados publicos de npm, PyPI e GitHub
.audit	audit	Verifica integridade local de dependencias
.compile	.bytecode	Gera bytecode JLScript
.verify-bytecode	—	Valida bytecode JLScript
.test	.testar	Executa testes do projeto
.fmt	.formatar	Formata codigo JLScript
.lint	.analisar	Analisa codigo JLScript
.check	.verificar	Analise estatica do projeto
.inspect	.inspecionar	Inspeciona tokens e AST sem executar
.symbols	.simbolos	Lista declaracoes do codigo
.libraries	.bibliotecas	Lista bibliotecas importaveis
.docs	.documentar	Consulta o catalogo de simbolos
.metadata	metadata	Exporta o catalogo de contratos do Inspector
.explain	.explicar	Explica um diagnostico oficial
.cli	—	Registra e executa CLIs do projeto
.self-update	—	Atualiza a linguagem JLScript
.install	.instalar, .add, .adicionar, install, instalar, add, adicionar	Gerencia dependencias e providers
.uninstall	.desinstalar, .remove, .remover, uninstall, desinstalar, remove, remover	Gerencia dependencias e providers
.update	.atualizar, update, atualizar	Gerencia dependencias e providers
.list	.listar, list, listar	Gerencia dependencias e providers
.search	.buscar, search, buscar	Gerencia dependencias e providers
.packages	.pacotes, packages, pacotes	Gerencia dependencias e providers
.module	.modulo, module, modulo	Valida, empacota e resolve modulos JLScript
.new	—	Cria um projeto
.create	.criar	Cria projeto ou aplicativo
.init	.iniciar	Inicializa um projeto
.fix	.corrigir	Aplica correcoes seguras
.model	.modelo, model, modelo	Gerencia modelos de IA para preview
.doctor	.diagnostico	Verifica o ambiente
.dev	—	Ferramentas do checkout de desenvolvimento
.language	.linguagem	Cria e executa linguagens do #compiler
.selfhost	—	Ferramentas de self-hosting da JLScript
.icons	.icones, icons, icones	Search local SVG icons
.wind	.classes-css, wind, classes-css	List utility CSS classes
.css-properties	.propriedades-css, css-properties, propriedades-css	List supported style schema names
.html-elements	.elementos-html, html-elements, elementos-html	List UI schema elements (includes capability-gated elements)
.fonts	.fontes, fonts, fontes	List suggested font families (not installed-font inventory)
.wind-css	wind-css	Generate CSS from utility classes
.detect	.detectar, detect, detectar	Detect project markers / Detecta tecnologias
.stats	.estatisticas, stats, estatisticas	Count files and bytes / Estatisticas
.files	.arquivos, files, arquivos	List files / Lista arquivos
.grep	.procurar, grep, procurar	Literal search / Pesquisa literal
.hash	hash	SHA-256 file digest
.json	json	Parse JSON / Valida JSON
.http	http	HTTPS GET request / Consulta HTTPS
</details>
Manual JLShell · Reforma do terminal · Auditoria do terminal único.

Visual Studio Code
<div align="center"> <img src="vscode-extension/images/brand-banner.png" alt="Banner oficial da extensão JLScript" width="90%"> </div>
Extensão	Versão no manifesto	Responsabilidade
JLScript Language
4.2.0	Gramática, temas, ícones, snippets, IntelliSense, hover, diagnósticos e execução.
JLScript Tools
4.2.0	JLShell, JLS AI e integração com runtime.
JLScript Output Workflow
0.1.0	Integração auxiliar de saída.
Instale JLScript Language no Marketplace. O código das extensões está presente neste repositório, mas scripts de geração e testes podem depender do checkout privado do núcleo.

Gramática TextMate, JLS Neon e ícones.
Snippets e catálogo de metadados.
Sugestões contextuais, hover, assinaturas, navegação de declarações e diagnóstico.
Execução pelo editor, integração com JLShell, preview, build e distribuição conforme runtime.
Atalho	Ação
Ctrl+\	Executar JLS
Ctrl+Alt+Shift+Enter	Parar execução
Ctrl+Alt+J	Ajuda
Ctrl+Espaço	Sugestões
Ctrl+Shift+Espaço	Parâmetros
F12	Ir à declaração
Configure jlscript.compilerPath caso o runtime não esteja no PATH. Manual da extensão.

UI, Style e Web Engine
JLScript permite construir interfaces declarativas com #ui e #style. As áreas documentadas incluem formulários, cards, eventos, navegação, estado, responsividade, animação e preview por dispositivo.

import [#ui, #style]
va app = ui.window()
app.name("Catalog")
app.device("mobile", system="windows", width=390, height=844)
app.orientation("portrait")
app.ui({ main { h1("Catalog") } })
app.open()
Exemplo de exportação web a partir da raiz:

cd examples/projetos/11-painel-web
jls dist app.jls --target wasm
jls preview --wasm --port 8084
Abra o endereço local informado. O backend pode exigir LLVM/Clang e wasm-ld; o preview desktop pode exigir WebView2. Não exponha a ponte nativa à internet sem controles apropriados.

UI · Style · Viewport · Web Engine V2 · Exemplos UI V3.

JLS AI e Complements AI
<div align="center"> <img src="public/jlai-support.png" alt="Arte de apresentação da assistência JLS AI" width="75%"> </div>
O ecossistema distingue a assistência do portal (JLAI), os recursos de IA no JLShell/editor e aplicações que usam #ia. A disponibilidade depende da versão e do provedor.

Complements AI é um exemplo de aplicativo JLScript com UI, Style, chat, histórico, integração com modelos e Web Engine/WASM.

<div align="center"> <img src="examples/ai/complements-ai/preview.png" alt="Prévia publicada do Complements AI" width="95%"> </div>
A documentação registra configurações para Ollama, GGUF com llama-server e APIs compatíveis. Streaming, cancelamento, navegação e treino CPU foram avaliados em candidatos específicos. Isso não equivale a um serviço multiusuário, treinamento geral de LLMs ou suporte pleno a GPU.

cd examples/ai/complements-ai
jls dist app.jls --target wasm
jls preview --wasm --port 8084
Antes do preview, configure o provedor conforme o README do Complements AI. Não publique chaves ou tokens. Provedores · Treino denso CPU · Atualizações.

Projetos práticos
Projeto	Aprendizado
01. Calculadora
Entrada, funções, condições.
02. Orçamento
Controle financeiro e somatórios.
03. Estoque
Produtos, filtros e relatórios.
04. Tarefas
Menu e persistência JSON.
05. Agenda
Cadastro e pesquisa.
06. Vendas
CSV e faturamento.
07. Notas
Médias e classificação.
08. API de produtos
Servidor e cliente HTTP.
09. Tarefas UI
Componentes, eventos e estilos.
10. Conversor CLI
Argumentos e subcomandos.
11. Painel web
Interface e exportação WASM.
Catálogo JSON · Todos os exemplos · MiniLang / LDK · Calc Engine · API · UI V3.

Os novos projetos são exemplos didáticos baseados nos contratos publicados, não aplicativos certificados para produção. A execução com o compilador atual ainda requer validação.

cd examples
powershell -NoProfile -File .\terminal\validar-projetos.ps1
Guia de validação.

Documentação
Tema	Referência
Semântica	Core, coleções, strings, arquivos
Bibliotecas	Módulos, Core, bytes
API	HTTP, API nativa, status
Cálculo	Calc Engine, API, álgebra, estatística
Interfaces	UI, Style, Web Engine
Ferramentas	CLI, JLShell, VS Code, Language Service
Pacotes	Package Manager, Module Infrastructure
Arquitetura	Layout, contratos, LDK
Segurança	Arquitetura de segurança, exceções
Evolução	Compatibilidade, progresso, pendências, relatórios
Os registros pertencem a diferentes candidatos. Compare datas, hashes, backends e versões antes de interpretar resultados antigos como garantias atuais.

Estado atual e roadmap
Área	Direção / situação documentada
Core	Ampliar cobertura de closures e equivalência entre backends.
Developer Engine	Registro granular, diagnóstico de capacidades e contratos compartilhados.
Native Build	Builds reproduzíveis, testes diferenciais e release.
JLShell	Terminal único, integração com VS Code e catálogo centralizado.
UI	Navegação, estado, eventos e cobertura dos renderizadores.
Style	Animação, responsividade e experimentos espaciais; motor físico geral não concluído.
WASM	Expansão da cobertura e validação real em navegadores.
IA	Provedores, streaming, cancelamento, treino CPU limitado e checkpoints; GPU e LLMs são objetivos distintos.
Distribuição	Pacotes com dependências, integridade, compatibilidade e validação dos VSIX.
Portal	Integrar documentação, exemplos e gramática oficiais à interface.
Pontos fortes: identidade brasileira, sintaxe bilíngue, integração de ferramentas e foco educacional. Limites: ecossistema jovem, documentação sujeita a mudanças, núcleo fechado, diferenças entre alvos e dependências externas. Evidências · Pendências · Status.

Desenvolvimento do portal
jlscript.dev/
├── src/                    Frontend do portal
├── public/                 Imagens e downloads
├── backend/                Assistência do portal
├── frontend-integration/   Integração JLAI
├── docs/                   Referências técnicas
├── examples/               Código e tutoriais
├── vscode-extension/       Extensão principal
├── vscode-extension-tools/ Ferramentas adicionais
├── vscode-output-companion/ Integração auxiliar
└── dist/                   Artefatos web publicados
npm ci
npm run dev
npm run build
npm run preview
O backend é um serviço separado; veja integração, histórico JLAI e package.json. Não publique .env, tokens ou caches.

Contribuição e licença
Para sugerir correções, exemplos ou documentação, abra uma issue ou um pull request. Inclua versão, sistema, backend, exemplo mínimo e resultado esperado/observado.

O LICENSE público contém MIT; as extensões principal e Tools possuem licenças próprias. Isso não concede automaticamente acesso ou direitos sobre o código-fonte privado do runtime, modelos de terceiros ou componentes com licenças distintas. Verifique as condições de distribuição dos binários e dependências.

<div align="center"> <img src="vscode-extension/images/brand-wordmark.png" alt="JLScript — assinatura visual" width="360">
JLScript · Criado por Lucas Aguiel · Brasil

Portal oficial · GitHub · Documentação · Exemplos

</div>



