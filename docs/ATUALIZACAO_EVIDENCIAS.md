# Evidências da atualização

- Binário de referência: build-native/release/jls.exe, SHA-256 E4EC0113451100783614496B85BF2506B8DEEF85637989919E8FB616754FEDA9 (intermediário da Fase 2).
- Com esse binário, test_phase1_grammar_contract.py: 3/3. test_native_core_flow.py selecionado: função rápida/closure/coleções e escopos de manifesto JLB, 2/2. Não foi chamada a rota legada que pode depender de CMake.
- Experimento isolado no mesmo binário: três closures criadas com () -> i, em for (va i = 0; i < 3; i = i + 1), retornaram 3, 3, 3; a leitura de i depois do loop retornou 3. O caso desejado demanda capturas 0, 1, 2. Não é regressão de sintaxe.
- Não houve validação de release nem substituição de executáveis nesta auditoria.
## Primeiro candidato do recorte Core

Arquivos: src/runtime/interpreter/control_flow.cpp, src/frontend/parser/primary.cpp, tests_oficioal/integration/runtime/test_core_iteration_closures.py.

- Native Build strict no snapshot isolado: 281 tarefas verificadas, 2 executadas, 279 cache, 10435 ms, saída 0. SHA-256 741949F4D8417AA56E166B2B51DB46B8B3B82ED57C87B86A33E482F4E6F2C16B. Não é o candidato final da Fase 2.
- 7/7 regressões novas, incluindo callbacks compartilhando a célula da mesma iteração, atribuição externa preservada, continue/break, retorno de objeto em arrow e callback atravessando módulo JLB. Gramática 3/3, Core/JLB anterior 2/2, OfficialContracts 15/15, no mesmo executável.
- Exemplo com arrow e bloco em C++ via jls build: executável real retornou 42; interpretador também retornou 42. Isso não prova equivalência de closures mutáveis do C++.
- Bytecode do exemplo foi emitido e verificado (JLSB válido). jls run arquivo.jlb retornou JL008, tentando tratar JLSB como manifesto: execução não validada.
- Logs: artifacts/fase2a-gate-20261212-0355/core-arrow-blocks/.

## Despacho JLSB validado
- SHA-256 727AEDB0E4EAB09519FB4AA64D59AC46EE304124CCF34B7A350CC423F0DA8455. Native Build strict: 281 verificadas, 14 executadas, 267 em cache, 154176 ms, exit 0.
- No mesmo executavel: despacho binario/textual 3/3, closures 7/7, gramatica 3/3, OfficialContracts 15/15, regressao Core/JLB 2/2. Logs em artifacts/fase2a-gate-20261212-0355/core-jlsb-dispatch.
- jls run distingue JLSB valido (JL882 com backend bytecode), truncado (JL880) e manifesto textual (executa o fonte). Nao ha VM nem aprovacao de execucao para JLSB.
- Diferencial de closure mutavel: interpretador produziu 2,3. O C++ recusou antes de artefato com diagnostico generico porque nao emite essa atribuicao como instrucao. Isso nao comprova equivalencia do C++ nem permite dizer que ele gerou um resultado errado.

## Validação isolada: laços C++ e primeiras páginas WASM

- Core: Native Build strict, saída 0, 252 tarefas executadas e 29 reutilizadas; 2.547.481 ms. SHA-256 `C765D1048C3557324BE306E55B9922DC6C37110CB5F008A88E93693A29472311`. No mesmo executável: 2 diferenciais dos laços C++ comparados ao interpretador, 3 casos JLSB, 7 regressões de closures, 3 de gramática, 15 contratos oficiais e 2 do Core/JLB: 32 testes aprovados. Logs em `artifacts/fase2a-gate-20261212-0355/core-cpp-loops/`.
- UI: Native Build strict incremental, saída 0, 5 tarefas executadas e 276 reutilizadas; 143.555 ms. SHA-256 `00AEB83D5E5CB5448DEF29FF4BCE015F39E4DA2CBC52C9432EC53B6940AEFFD2`. No mesmo executável, 27 regressões passaram, mais 4 negativos de páginas. A primeira exportação falhou no exemplo por usar a palavra reservada `continuar` como nome de função; renomear o callback do exemplo para `abrirAplicacao` resolveu, sem recompilar ou trocar o binário.
- A nova exportação WASM executou em Chrome real, da apresentação ao login demonstrativo e à aplicação, com voltar/avançar, rascunho não salvo e estado JS/WASM preservados, um documento e um carregamento de WASM. Link direto para `/#/sobre` também passou. Logs em `artifacts/fase2a-gate-20261212-0355/ui-pages/fixture-retry-be9af8c5/`.
- Este recorte valida páginas e navegação declarativa no WASM, não autenticação, autorização, transições, rotas de erro, montagem procedural ou a etapa C inteira. A tela de login é um fixture sem credenciais, não um login real. Nenhum executável instalado foi substituído.


## Rota inexistente e montagem condicional

- `pagina(id="nao-encontrada", rota="*")` configura a página de erro WASM sem trocar o endereço desconhecido. Chrome real confirmou retorno ao início sem recarregar, preservação do estado no fluxo normal e link direto. Quatro testes negativos passaram. Native Build strict incremental: 2 tarefas executadas, 279 reutilizadas, 127.895 ms, saída 0. SHA-256 `936A4D1A547756ED22B619E69A8E5E36F6F49255B78898DD4B8D768448A32BC9`. Logs em `artifacts/fase2a-gate-20261212-0355/ui-route-fallback/`.
- Próximo recorte: `if/else` e `se/senao` na montagem declarativa, AST compartilhado e escolha em tempo de execução; sem reatividade da condição. O interpretador reutiliza `visitarIf`, o WASM usa o mesmo nó e o bytecode rejeita explicitamente. Testes de ramo inativo, validade do filho e montagem no Chrome escritos; ainda em validação.


## Montagem condicional validada

- `if/else` e `se/senao` no bloco de UI agora reutilizam o AST compartilhado e só montam o ramo selecionado. O schema valida filhos de ramos inativos. A condição é avaliada na montagem, não reativamente.
- Native Build strict da tentativa corrigida: 48 executadas, 233 cache, 419.020 ms, saída 0. SHA-256 `190B8FB9C59E8813EE31771D0529AB874485689050E4FE66277E684612FD0DD0`. Três testes específicos passaram no interpretador/bytecode, além de 25 regressões (páginas, gramática, contratos oficiais e JLSB). DIST WASM e três cenários em Chrome real passaram: montagem condicional e navegação, link direto e rota inexistente. Logs em `artifacts/fase2a-gate-20261212-0355/ui-conditional-retry/`.
- A tentativa inicial falhou por dependência de outro checkpoint da Fase 2 misturada ao snapshot. A retomada usou somente a adaptação do emissor bytecode no snapshot anterior com o mesmo contrato; o checkout da Fase 2 não foi revertido nem houve instalação.


## Laços de montagem validados

- O `for` de UI reutiliza o Parser e o fluxo do Core no interpretador. No WASM, o mesmo nó gera os elementos sob o pai correto. A variável declarada no cabeçalho fica no escopo do laço de montagem; o interpretador rejeita montagem que excede o orçamento. O bytecode informa que UI procedural exige interpretador ou WASM.
- Build inicial: 33 tarefas executadas e 247 reutilizadas, bloqueio Windows 5 apenas ao publicar o executável isolado. Retomada strict: 1 tarefa executada (link/publicação) e 280 cache, 13.184 ms, saída 0. SHA-256 `56AF17459364CCCAC0F8A30D069CE1085D2CB1E8702F8D90E0A4CBE3C7DEA3CA`.
- 39 testes automatizados no mesmo candidato, incluindo 5 de montagem (condição, laço, orçamento, schema e bytecode). DIST WASM e Chrome real: três itens gerados com a ordem correta, navegação sem reload e regressões de histórico, link direto e rota inexistente. Logs em `artifacts/fase2a-gate-20261212-0355/ui-procedural-relink/`. Não prova callbacks de captura em WASM nem atualização reativa automática.


## Limite e pureza do Style no interpretador

- O executável de referência aceitou medida calculada por função com efeito e, no caso da duração, executou a saída do fixture antes de falhar. No candidato corrigido, os dois casos foram bloqueados antes do efeito. O teste de recursão mudou do limite geral do runtime para o diagnóstico de orçamento do Style; dois cálculos finitos continuaram funcionando.
- Native Build strict do candidato: 21 tarefas executadas, 260 cache, 96.273 ms. SHA-256 `4CD71A05D2C136217AD98737B5C268070CA43036BE1A5A0C0F422D29843CA2D8`. Passaram os 3 novos testes, a suíte Style V3, 15 contratos e 5 casos de montagem UI no candidato. Logs em `artifacts/fase2a-gate-20261212-0355/style-evaluation-budget/`.
- A primeira execução de `test_ui_stylesheet` usava por engano o binário em build/jls.exe e o backend padrão; o teste passou a usar o candidato e pedir Win32 explicitamente. 12/13 passaram; o 13º detectou falta do campo estruturado selector, corrigido no recorte seguinte. Não declarar essa suíte verde antes do novo teste.


## Estilo de elemento no WASM: eventos e diagnóstico

- `app.estiloElemento` / `app.elementStyle` foi ligado ao renderer WASM com um conjunto fechado de propriedades (opacidade, escala e cores hex). O Chrome aplicou valores calculados por clique, rejeitou uma atualização inválida sem mudar parte do estilo e limpou a alteração sem remontar o elemento.
- Native Build strict: 3 executadas, 278 cache, 49.443 ms, saída 0. SHA-256 `11D14BFF20F1EFD6D9AD0F5352512BC7FC433604D9EDE24F9A2037BAB793A043`. 40 casos das suítes CLI (13 de stylesheet, inclusive seletor e renderer Win32), suíte Style V3, DIST WASM e quatro cenários no Chrome passaram. Logs em `artifacts/fase2a-gate-20261212-0355/style-wasm-events/`.
- Próximo recorte em validação: atributo `style={opacidade: estadoGlobal}` no WASM, dependências escalares observadas após eventos e descarte da inscrição ao remover o elemento; ainda não é uma animação por frame.


## Style reativo no WASM validado

- `style={opacidade: estadoGlobal}` observa dependências escalares e atualiza o elemento no lugar. Chrome real confirmou que um estado sem relação não reescreve o estilo e que remover o nó libera a inscrição. Alterações manuais continuam atômicas. O DIST recusa chamadas de função dentro dessa expressão reativa.
- Native Build strict incremental: 2 executadas, 279 cache, 64.832 ms, saída 0. SHA-256 `ACE363128491ED6F06402B743F75678FB63C6670CFE5F8E92D965B789C9BE6D7`. 41 casos CLI e a suíte Style V3 passaram, além de DIST e quatro cenários no Chrome. Logs em `artifacts/fase2a-gate-20261212-0355/style-wasm-reactive/`. Não é animação por frame nem validação de ponte para Win32.


## Etapa E — streaming nativo e GGUF real
- Native Build strict no snapshot: 281/281 tarefas, 16 executadas e 265 do cache, 101445 ms. SHA-256 do candidato: 5941DD9DFADBE19485C16C7BD7B15542B60FBEEE140E49566F5C0A725D568ABA. O driver inicial falhou por usar len no fixture, função inexistente na linguagem. Corrigi o fixture para usar tamanho() e testei o mesmo executável, sem recompilar. Logs: ia-streaming/native-build.log e ia-streaming-retetest/.
- SSE OpenAI e NDJSON Ollama: cinco testes de loopback passaram. O provedor de teste aguarda o callback antes de enviar a conclusão, inclusive com UTF-8 dividido nos bytes escritos. Cancelamento explícito, fluxo truncado e tipo de resposta incorreto não registram turno parcial. Regressões: 15 OfficialContracts, 3 despacho JLSB, 13 UI Stylesheet e Style V3.
- Inferência GGUF real no Windows, sem rede externa, com Qwen2.5-Coder 0.5B q8_0 e llama-server local: resposta "2 + 2 equals 4.", 8 callbacks de texto, histórico com 2 mensagens, saída 0. Logs e exemplo em ia-gguf-real-retry/. É prova de inferência real #ia, não teste de treinamento, GPU nem qualidade ampla do modelo.
- Complementos IA: 12 testes da aplicação existente passaram com JLS_BINARY apontando ao mesmo candidato, banco temporário e servidor local. Inclui executar motor .jls, autenticação e isolamento, catálogo e ponte do provedor simulada. Isso demonstra compatibilidade da aplicação, não streaming no React nem migração da ponte para #ia.

## Etapas E/F: streaming no app JLScript

- Candidato bridge SHA-256 19DE0223B97451A53399F207D42465ED737E08015C16CB3A9B294D6272DEA709. Native Build strict: 5 tarefas executadas, 276 cache, 54068 ms, 281/281 verificadas. Seis testes de IA, 15 OfficialContracts, Style V3 e diagnósticos WASM passaram.
- O sexto teste cancela com #thread antes de o servidor local emitir o primeiro fragmento. A tarefa isolada recebe cancelamento sem depender de nova resposta.
- A exportação WASM do exemplo Complements AI e o Chrome real passaram. O app mostrou o primeiro fragmento com o provedor de teste ainda aguardando e gravou o turno apenas quando concluído. O truncamento preservou histórico anterior, devolveu o rascunho ao compositor e mostrou erro. A ponte bloqueou origem distinta. Logs: complements-stream/wasm-dist.log, chromium.log e browser-exit.txt.
- A rota /__jls/native preserva origem, host e verificação do corpo. NDJSON é ativado para ia.transmitir e exige fim explícito. O preview permanece sessão única local, não serviço de contas. Ainda não há botão de cancelamento na interface.

## Prévia WASM com cancelamento e treino CPU

- Candidato SHA-256 24632D6C243F0587F5CA04C7D6AFBB66B62CB7FB0C5AF78AFC1822B22BC9A8C8. Native Build strict: 3 tarefas executadas, 278 cache, 50356 ms. O primeiro DIST parou em textShadow não suportado; removido apenas esse detalhe do exemplo e reexportado sem recompilar. Evidências: complements-stream-cancel e complements-stream-cancel-retry.
- Chrome comprovou que a interface mostrou o primeiro fragmento antes do fim, recebeu um turno completo, restaurou o rascunho após truncamento e cancelou um provedor parado antes do primeiro fragmento. A conexão do provedor fechou e a sincronização de histórico voltou a responder. O núcleo mudou a escala calculada para 1.2 em resposta, 1 após sucesso e 0.85 no erro; origem distinta continuou recusada.
- Treino nativo XOR no exemplo: loss de 0.256858212940274 para 5.94155406374538e-31 nos quatro pontos de treino; erro de validação de 0.255017295671233 para 0.00406858600844667 em pontos sintéticos distintos. O checkpoint reabriu com previsão de 0.999999999999999 para o exemplo positivo. JSON real em complements-stream-cancel-retry/training.json. Não generalizar essas métricas para dados do mundo real.
- Teste diferiu cada um dos nove parâmetros de uma rede menor para conferir o gradiente; rejeições de dimensão, corrupção e orçamento mantiveram o estado. Catálogo do candidato 4527C5CE346E5E2728AE96548248BD88D33CA4148CC0E693281F9109315BC7E8 conferiu IaDenseModel, treinar e transmitir. Logs em ia-dense-cpu-tests.

## Apresentação e workspace do exemplo

DIST e Chrome passaram no diretório complements-pages com o binário já compilado SHA-256 24632D6C243F0587F5CA04C7D6AFBB66B62CB7FB0C5AF78AFC1822B22BC9A8C8. O roteiro abriu a apresentação, entrou em /chat, fez streaming e cancelamento, voltou para / e reabriu o chat com o mesmo nó, turno e rascunho. Ainda não há login no exemplo nem proteção pela identidade. O preview informa que é local e não oferece contas.

## Preview autenticado: apresentação, login e chat

- Native Build strict do candidato 83D17AE759F8DE0EA502A22453F5556A5B203E91F8D34D36E0341FB818F59C7A: 3 tarefas executadas e 278 do cache, 122879 ms. Arquivos runtime: wasm_native_bridge.hpp, wasm_serve.cpp, wasm_ui_generator.hpp e wasm_ui_runtime.hpp. App e teste browser também alterados.
- Primeira prova Chrome parou antes da autenticação por usar tamanho() de string no app exportado; a versão WASM atual exige coleção nesse caminho. Removida só a verificação redundante do formulário: a ponte mantém limite de senha (256 bytes). Reexportado no mesmo binário, sem Native Build adicional.
- complements-auth-retry: DIST e Chrome passaram em modo protegido e em modo local explicitamente aberto. Fora da sessão, histórico e streaming devolvem HTTP 401 sem chamar o provedor. Senha errada é rejeitada; sessão correta abre /chat. Logout limpa a UI e invalida o acesso direto e o acesso ao histórico. Origem diferente segue sendo recusada. Streaming, cancelamento e preservação de estado na navegação passaram nos dois modos.
- A proteção é opcional para compatibilidade do preview local. Usa a função existente crypto.password.verify por meio de jls::password::verify, segredo de sessão em memória por duas horas, limites de tamanho e cinco tentativas por minuto, e apaga o histórico em troca de sessão/autorização. O teste browser não valida OAuth, cadastro multiusuário, TLS público, persistência após reinício nem integração com o serviço React separado.

## Style por quadro e regressão ampla

- Native Build strict SHA-256 D70360D0F88C46A1BCE3F50A94BAF3924242689E9788379DFB703DC293119403: 3 executadas e 278 cache, 112412 ms. Os 30 testes Core Flow passaram nesse candidato; nos dois diagnósticos que falhavam anteriormente, o teste agora verifica linha, coluna e recorte reais.
- O modo --frame do Chrome usa relógio real, não tempo virtual. Com FPS 20, confirmou entrega de deltas limitados, opacidade reativa, pausa ao sair da página, retomada ao voltar e parada sem callback pendente. O modo --frame-reduced emulou a preferência pelo CDP e verificou que a contagem e a opacidade permaneceram inalteradas. Logs em style-frames/chromium---frame*.log.
- Validação do candidato de autenticação em stage-integrated: 141 casos Python distribuídos pelas suítes, com os dois diagnósticos retestados individualmente no mesmo executável; adicionalmente Style V3 e duas exportações WASM com teste de preview/Chrome. As 12 provas do JLS Module foram isoladas offline. Não confundir essa cobertura com todos os backends/recursos do planejamento.

## Seleção de modelo permitida pelo host

- Native Build strict SHA-256 5C8BA3CC1EA3F529F8443AADC3B9C1CFCBCE9535B4B15DF0873EF66DCB12EDB6: 2 tarefas executadas, 279 cache, 24671 ms. Regressões IA 6, treino 3, OfficialContracts 15 e JLSB 3 passaram. DIST e Chrome em modos --models e --open passaram.
- O Chrome confirmou que selecionar a opção autorizada mudou o modelo na requisição real ao provedor de teste, abriu conversa nova e reteve fluxo de login, streaming e cancelamento. Injetar um ID desconhecido no teste de validação local foi recusado sem interromper a conversa anterior nem chamar o provedor. O host mantém endpoint fixo e expõe somente IDs/rótulos da lista; nunca aceita caminho ou URL do navegador.
- A rodada style-frames provou os seis modos do fixture WASM, mas terminou com falha no teste complementar por ter exportado o app já chamando a nova operação a uma ponte anterior. A execução seguinte em complements-models, com operação e app na mesma versão, repetiu o cenário autenticado e passou. O relatório final deve manter ambos os registros.

## Progresso e cancelamento do treino no interpretador

Native Build strict do SHA-256 4529C0DC65FB279010D8A8CD280779174FE42D26AB52CC2D6CA8DC7F69ADB26B: 4 executadas, 277 cache, 32438 ms. A prova de progresso verificou as cinco épocas, a fração concluída e a loss idêntica à medida retornada pelo treino. Cancelar no callback preservou a previsão anterior e uma tentativa de treino reentrante foi recusada. O catálogo nativo confirma 3 a 5 argumentos. Logs em ia-dense-progress.

## Área de treinamento protegida no app

- Candidato 0E748A4788BB168278E6B02E7373EDCBDF40266222F8213F4B2055874ACEF307: Native Build strict 5 executadas, 276 cache, 123351 ms. Provas de treino CPU, streaming, contratos e Style V3 repetidas no candidato.
- Chrome iniciou a tarefa CPU do app depois de autenticar, rejeitou JSON inválido, treinou 1000 épocas, mediu perda inicial 0.256858212940274 e final 5.94155406374538e-31, verificou SHA-256 do checkpoint exibido e viu os campos limpos no logout. O chat manteve histórico e rascunho após voltar da área de treino. Sem sessão, consultas/exportação de treino receberam HTTP 401.
- A ponte inicia um worker que usa o mesmo motor de treino CPU. Só transfere JSON entre threads, limita o dataset e permite um trabalho por sessão. O navegador consulta o estado sem prender a UI. Cancelamento cooperativo é implementado; prova de rollback feita no interpretador. Ainda não forçamos uma corrida determinística de cancelamento do worker pelo botão no Chrome. As regressões --models e --open passaram. Logs complements-training.

## Rotas parametrizadas e primeiro recorte espacial

- wasm-route-params saiu 0 com SHA-256 6E010BD909D32FC41E3F896A08ADA78F05DD7F024C8B901F816CF65525E5E83B. Native Build strict: 2 executadas/279 cache, 153566 ms. Chrome leu alfa-1 via navegação no app e beta_2 por link direto, mostrou a página estática no conflito com rota dinâmica, e recusou parâmetro fora do alfabeto permitido. O parâmetro não é credencial; a guarda do host permanece separada. O painel autenticado de treino passou novamente no mesmo candidato.
- style-space saiu 0 com SHA-256 3C56C78C625A1C47F666B4D848D8D443DDBA1869C0F8F6524CD97FB6D8DBF0B2. Native Build strict: 2 executadas/279 cache, 131455 ms. A matriz 3D calculada pelo Chrome mudou quando a variável global mudou. Entrada inválida não aplicou opacidade nem transform parcialmente; reset restaurou o estilo base sem remontagem. Evidências de Style, rotas e quadros passaram. É CSS 3D discreto com campos limitados, não motor WebGL, colisões, câmera ou 4D.

## Validação defensiva ampliada

- stage-security no mesmo binário 3C56C78C…: arquivos reais, 15 OfficialContracts e 12 JLS Module passaram, sem utilizar o perfil instalado. O preview segue vinculado ao loopback e o cliente limita protocolos, exige TLS fora do loopback e desativa redirects no streaming.
- Chromium confirmou tratamento inerte de texto de modelo, rotação de token (a sessão anterior foi recusada), orçamento de tentativas de login, cabeçalhos de origem e separação de sessão, além do fluxo normal de conversa. Os testes não acessaram contas ou dados reais.
- O Architecture Guard da mesma rodada reprovou por catálogos gerados desatualizados, diferenças de índices/aliases e lookup de operador. A publicação continua bloqueada. Gerador oficial já produziu o candidato isolado catalog-dense-candidate com 4620 IDs (17 ganhos, nenhuma remoção), incluindo treino e streaming. A prova viva do consumidor C++ ainda está em andamento.


## Catálogo oficial integrado e comparado com o consumidor C++

- Gerador oficial lê IA_DENSE_METHOD da mesma tabela usada pelo runtime, separa parâmetros e registra aliases. O candidato passou de 4603 para 4620 identidades, sem remoções; sourceHash db1fdaf23a941f2a1b0b7e12cff7c6951e5ff3529ec1e5ad0c16e084c0aa994b.
- Candidato executável 0074AF1109626450486F9499CAAC0A326D2F9B5F252D5899B5ACB99881FC2AAF: comparação com o mesmo artefato JavaScript comprovou índice completo, 4620 IDs e aliases e 12 consultas CLI reais nos backends interpreter/WASM, além do reteste de progresso do treino. Logs em catalog-native-parity.
- Integração no checkout preservou cópias dos dois artefatos gerados anteriores. O gerador oficial --check e o Architecture Guard --runtime passaram no mesmo candidato. Isso corrige a divergência registrada na auditoria anterior; não é aprovação de todas as funcionalidades, VSIX definitivo ou instalação da extensão.

## Inspector por backend

No candidato anterior, o app real teve 56 erros estáticos falsos no modo WASM: por exemplo, faltavam skeleton, histórico da ponte e nativo, e valor(id, texto) foi interpretado como getter nativo de um argumento.

No candidato AF9BFC3CE1B7E3A413D84F59E4DBD36FB9923FF334771D7ED545D8C71015C858, o Inspector separa os contratos de janela e ponte WASM dos contratos do interpretador. A seleção usa o alvo explícito ou o AST de uma janela top-level com motor("web"). O app passou sem erros tanto explicitamente quanto por inferência; grafia inexistente e aridade errada continuaram falhando, e a análise nativa não anunciou as operações WASM. Native Build strict: 3 executadas/278 cache, 53209 ms. Catálogo e consumidor C++ compararam 4664 IDs e 16 consultas reais. Architecture Guard do candidato aprovado.

A próxima rodada consolida as duas visões a partir do extrator WASM do IntelliSense já existente. Até fechar essa prova, separar equivalência de artefato e conclusão de toda a extensão. O teste npm anterior ficou bloqueado por referência gerada; a referência foi regenerada na rodada seguinte. Nenhum VSIX foi instalado.


## IntelliSense e extrator WASM unificados

- A correção do Inspector já eliminava os 56 diagnósticos falsos do candidato nativo. A primeira bateria posterior no editor revelou mais dez falsos avisos no caminho separado do IntelliSense. Corrigimos a fonte: o extrator WASM já usado pela extensão agora fornece também as duas visões de contrato para o Inspector. Não há dois catálogos mantidos manualmente nem ampliação dos métodos nativos.
- Candidato 68DF5DC7D5273F1A215245B484977ECA943444C573D6A9D55070F0128903301B: Native Build strict 2 executadas/279 cache, 50956 ms. 4685 IDs e aliases equivalentes no artefato e no consumidor C++, 16 consultas CLI reais, verificação do Inspector preservada.
- Em catalog-wasm-shared, gerador, referência de contratos, Architecture Guard com runtime e npm test passaram (exit 0). O teste WASM verificou o app real sem diagnósticos falsos e continuou acusando membros inexistentes; a suíte também verificou 72 templates e exemplos reais do README. Nenhuma instalação, publicação ou VSIX definitivo.

## Projeção geométrica 4D (recorte)

- Native Build strict: 3 executadas/278 cache em 128289 ms; candidato SHA-256 8BC0489247ACA720382EB4ADE84498044D1B69C3738DCF51860EBF865E064271. O gerador preservou os 4685 IDs existentes.
- Chrome mediu o ponto após giro XW e projeção em perspectiva: x=60, y=30 antes e x≈0, y≈40 depois. A posição coincide com referência analítica independente. Ponto próximo ao plano de projeção foi recusado e a última transformação válida ficou intacta. Log: style-projection-4d/chromium-space4d.log.
- O recurso projeta posições de pontos em R4 para a transformação CSS 3D. Não implementa malhas 4D, render em GPU, iluminação ou físicas gerais. A bateria de regressão desse candidato é acompanhada separadamente no exit-code do driver.

### Build incremental e movimento WASM

- Native Build strict: **4 executadas, 277 reutilizadas; 121.371 ms**. SHA-256: `D024923577F4348B030FE279B5AA53B4EF406B82A7EBBD03A97A04405EF84A9B`. Os arquivos `.d` confirmam que `jls_cli.cpp` saiu da dependência do gerador e runtime WASM, agora em `jls_cli_build.cpp`.
- `example.wasm`, `loader.js`, `assets/style.css` e `index.html` preservaram os hashes. Catálogo nativo e JavaScript conferiram 4.702 identidades e aliases e 16 consultas.
- Com relógio determinístico, o WASM original e as duas variantes atingiram o piso, inverteram a velocidade e pararam por comando. No Chrome, a variante instrumentada passou; a repetição do app original com preferência de movimento controlada ainda está pendente. Não é um motor geral de física.
- Evidências: `fast-wasm-build/{native-build,dependencies,dist-parity,parity}.log` e `motion-instrumented/{browser,fast-wasm-build-deterministic}.log`.
### Medição do catálogo em lote e teste Chrome original

- Native Build strict: **2 executadas, 279 reutilizadas, 10.686 ms**. SHA-256 `4F59B4D8466BB81A6BC9E6E2B7B71573F85FD33A61B5619A0BDE0DBCE0C5F766`.
- A mesma sequência de 16 consultas nativas, comparada linha a linha com o catálogo, levou **5.505 ms** com um processo por consulta e **257 ms** em lote. Entradas inválidas ou acima do limite foram rejeitadas. O Architecture Guard integral passou em **5.653 ms** com o candidato novo.
- O DIST original do movimento passou **duas execuções no Chrome** com preferência de movimento controlada: gravidade alterou a transformação, piso inverteu a velocidade e o comando de parada a congelou. Não exigiu recompilar ou mudar o app original.
- Logs em `fast-catalog-guard-resume/{native-build,architecture-guard}.log`, `fast-catalog-guard-resume/benchmark.json` e `motion-browser-original/browser-{1,2}.log`.
### Regeneração em streaming

- `#ia.regenerarTransmitindo` reaproveita a geração da sessão e o fluxo NDJSON autorizado do preview. O histórico anterior fica intacto se o provedor interromper a resposta; após sucesso, só a última resposta é substituída. O método antigo `regenerar` continua disponível.
- Native Build strict: **6 executadas, 275 reutilizadas, 112.824 ms**. SHA-256 `ADAFCABAFB55948A862E61757892B903EF0829E667755769CD57931B6D09AB99`. Contratos do Inspector WASM, progresso da IA, tensor CPU, paridade do catálogo e Architecture Guard passaram.
- Chrome com provedor local de teste: geração parcial visível antes do fim; truncamento não alterou o histórico; regeneração completa substituiu exatamente um turno. O teste também confirmou o login, o bloqueio HTTP sem credencial e o cancelamento de um envio comum. Prova separada de cancelamento de regeneração em andamento.
- Logs: `stream-regeneration/{native-build,chromium,architecture-guard,parity}.log`. O executável instalado não foi substituído.
### Candidato ADAF: cancelamento, regressões e checkpoint reutilizado

- A regeneração foi cancelada antes da primeira resposta do provedor local; a conexão foi encerrada e a conversa anterior permaneceu. Truncamento também a preservou. O caminho completo substituiu exatamente a última resposta sem duplicar turnos.
- **64 testes Python e npm test completo** passaram no mesmo SHA do build da regeneração, em 238.548 ms incluindo Chrome. Além deles, **3 testes de treino denso** passaram (gradiente por diferenças centrais, persistência e negativos). Arquivos de teste em `stream-regeneration-cancel/`.
- No Chrome, o painel treinou por 1.000 épocas, exportou e validou SHA-256 do checkpoint. Um processo novo de JLScript carregou esse arquivo em outra rede e previu **[0, 1, 1, 0]** para as quatro entradas XOR, com erro absoluto máximo inferior a 1,3 × 10⁻¹⁵. Antes de carregar, a rede não acertava essas saídas. Evidências em `checkpoint-browser-to-native/chromium.log` e `chrome/checkpoint-proof/inferencias.json` dentro dessa rodada.
- Trata-se de treino limitado de uma rede densa CPU e importação via JLScript nativo. Importação no próprio navegador, GPU, imagens e treinamento de modelo de linguagem não foram demonstrados.
### Distribuição local, terminal e segurança do preview

- O empacotador tentava incluir o README raiz, ausente no checkout. Agora usa `installer/README-runtime.md` como documentação do pacote, sem recriar ou sobrescrever o README raiz. Teste compara os bytes da documentação instalada.
- **19 testes de distribuição passaram em 102,331 s** com o SHA ADAF. Incluem instalação Windows offline em diretório temporário, execução real de JLScript, atualização que preserva configuração e pesos, exclusão do código-fonte nativo e rejeição de links em arquivos compactados. O pacote não foi publicado, o executável instalado não foi substituído e o PATH não foi modificado.
- Também passaram 12 testes de JLS Module e DISC, 7 de JLShell/Registry e 6 de diagnóstico WASM. O Chrome no mesmo candidato confirmou saída do provedor inerte, revogação de sessão, limite de login e movimento. Isso não fecha a auditoria completa de segurança.
- O teste interativo opcional para dois previews falhou por ausência do módulo Playwright. As verificações HTTP de portas, MIME, HEAD, arquivos estáticos e isolamento da ponte passaram antes dessa falha. As provas Chrome via CDP são independentes; não instalaram Playwright.
### Composição espacial de seis faces

- O gerador WASM passou a emitir `transform-style` e `backface-visibility` com valores delimitados. Um valor de profundidade desconhecido foi rejeitado antes de gerar o DIST.
- Native Build strict **3 tarefas executadas, 278 reutilizadas, 78.645 ms**. SHA-256 `46262BCD3A56A4B00243D9B8CCF67A4393B6B069F77EA318FF4BC055543AD048`. Exportação e prova no Chrome foram repetidas sem outro build após ajustar os sinais no exemplo.
- O Chrome conferiu seis faces em posições opostas nos três eixos, preservação de profundidade, descarte da face traseira e troca da face encontrada no centro com a rotação de 180 graus, sem remontagem. O exemplo está em `examples/ui-v3/cubo-espacial`.
- Logs em `geometry-css-cube/native-build.log` e `geometry-css-cube-retry/{invalid-css,dist,chromium,architecture-guard}.log`. Isto é composição de faces via CSS 3D, não um motor geral de malhas, iluminação ou física.
- Complemento das coordenadas assinadas: sinais puros em valores reativos passaram sem liberar chamadas. O cubo com coordenadas negativas literais passou no Chrome; CSS inválido, Inspector, OfficialContracts e Architecture Guard passaram. Native Build strict: 3 executadas, 278 reutilizadas, **49.971 ms**, SHA `A64DC99A6105B9139675C74EC4D33A590DE6191559077C018927B25BCF883814`. Os logs iniciais registram apenas a colisão no diretório de exemplo existente; a verificação e promoção isolada confirmaram o SHA e terminaram com saída 0, sem novo build. Veja `geometry-signed-coordinates/{native-build,chromium,promotion}.log`.
### Rodada integrada do candidato FAF553

- **92 testes Python em 12 grupos**, mais `npm test` completo: 182.887 ms, SHA `FAF553BC22A614C887AB52A91D4BB250A2BCAE84C9856DBD84294702C4C082BA`. Logs em `checkpoint-integrated/`. Não houve novo Native Build nessa rodada.
- No mesmo SHA, foram reexportados e testados no Chrome o cubo de seis faces e a projeção 4D. O preview protegido também confirmou saída do provedor inerte, revogação após troca de token, limite de login, autenticação e validação da origem. Logs em `checkpoint-final-chrome/`.
- A rodada não fecha a auditoria de segurança inteira nem a equivalência de todos os backends. É o último candidato integrado completo antes do ajuste posterior de exibição de valores primitivos em C++.
### Equivalência de saída dos valores simples no C++

- O baseline C++ imprimia `1, 0, nullptr` para booleanos e nulo, divergindo do interpretador. O executável corrigido imprimiu `true, false, null`; preservou as saídas de texto e números e conferiu uma comparação booleana.
- Native Build strict **2 executadas, 279 reutilizadas, 23.346 ms**. SHA-256 `47468B647ED18C1F2997B03D1DE4B471BB90263CC2AE6E3E66D00AF60239FA3E`. Quatro comparações reais do C++, os testes Core Flow e OfficialContracts, e Architecture Guard passaram.
- Logs em `primitive-formats-cpp/`. O próximo recorte numérico ainda está em validação e não obtém aprovação por este resultado.
## Retomada: baseline de páginas

Com o runner arquivado SHA `0E1C91CDB33CF36D5AE75080E43649CFD4DEFA980921EAFE78ADD60BD78548FC`, os seis testes existentes de diagnósticos passaram. A exportação de duas páginas diretas com a mesma rota retornou 0 e produziu `dist/example.wasm`, reproduzindo a ausência de rejeição antecipada. Com o executável anterior `AA415C2D...`, três subcasos da suíte falharam por divergência em relação ao código atual; esses resultados não comprovam defeito do código atual. Primeiro build interrompido antes da correção; build strict após alteração em `build/diagnostic-v2/atualizacao-page-duplicates-native.log`.

### Resto, divisão e divisor zero no C++

- O baseline gerava o operador C++ `%` para valores `double` e falhava ao compilar. O gerador agora usa resto decimal com o mesmo sinal do dividendo e verifica divisor zero em `%` e `/`. O executável gerado não imprime um valor fictício no erro: emite JL010 e sai com status 1.
- Native Build strict: **2 executadas, 279 reutilizadas, 23.839 ms**, SHA-256 `0E1C91CDB33CF36D5AE75080E43649CFD4DEFA980921EAFE78ADD60BD78548FC`. Passaram 6 testes diferenciais/negativos da suíte C++, 30 Core Flow, 15 OfficialContracts e Architecture Guard. Logs em `cpp-numeric-parity/`.
- É equivalência comprovada para o recorte numérico testado, não para todos os tipos dinâmicos ou todos os backends.
- Candidato `BEC8A4891770B6BB7EA654802DA286F23201BE7F1F4147AA668B8BBDBF012967`: build strict 28 executadas/253 cache, 146.375 ms; warm 0/281 cache, 633 ms. Testes de páginas 8/8, UI condicional 5/5, Core closures 7/7, despacho JLSB 3/3, compatibilidade 13/13 e Architecture Guard aprovados. VS Code Extension Host -Language e -JLShell passaram; Chrome executou navegação parametrizada, deep link, fallback e histórico preservando o documento e estado. Logs: `build/diagnostic-v2/atualizacao-page-*`; fixture e perfis isolados no diretório de trabalho `work/page-duplicates`.

### Pacote protegido e build sem alterações

- **21 testes de distribuição em 45,702 s**, com candidato `0E1C91CDB33CF36D5AE75080E43649CFD4DEFA980921EAFE78ADD60BD78548FC`. O pacote excluiu arquivos locais de credenciais conhecidos e o teste simulou a rejeição de um ponto de reanálise antes de descer ao diretório. A instalação Windows foi feita somente em pasta temporária, sem alteração do PATH ou publicação. Logs em `distribution-safety/`.
- A repetição strict sem alterações na cópia de build verificou **0 tarefas executadas, 281 reutilizadas, 889 ms**, preservando o mesmo SHA. O catálogo arquivado desse candidato ainda coincidiu com 4.704 identidades/aliases e 16 consultas. Já o Guard contra o checkout vivo acusou divergência porque o gerador e o catálogo do checkout haviam mudado desde a compilação. O teste seguinte sincroniza apenas a cópia isolada, sem restaurar arquivos vivos. Logs em `native-no-change-final/`.
### Resultado: ciclo de vida e padrões de rotas

Candidato atual `build-native/release/jls.exe` SHA-256 `D2F94F6A66679DCD264363CAB44AA45628148C8904658C8D8E19A89F67C87A64`. Native Build oficial com `--independent --strict --fast-cache --parallel 2`: 3 executadas, 278 cache, 45.603 ms; repetição sem alterações: 0 executadas, 281 cache, 628 ms e mesmo hash. Logs `build/diagnostic-v2/atualizacao-route-lifecycle-native.log` e `atualizacao-route-lifecycle-warm.log`. Architecture Guard aprovado.

Passaram 9 testes de diagnóstico de páginas (incluindo padrões não sobrepostos e precedência de rota exata na emissão), 5 de UI condicional e 23 de closures, JLSB e compatibilidade. Duas tentativas de invocação dos testes registraram erros de importação antes do ajuste de `PYTHONPATH`; a execução corrigida está em `atualizacao-route-lifecycle-regressions-pythonpath.log`. No Chromium passaram rotas, histórico, parâmetro, acesso direto, fallback, recriação de página na mesma instância, e substituição de página protegida sem revelar seu conteúdo. O teste existente de autenticação e streaming com provedor local de teste também passou; isso não comprova inferência real de IA nem autorização multiusuário.

Para retomar, a partir de `D:/JLScripter`: definir `JLS_TEST_EXE` para `build-native/release/jls.exe` e `PYTHONPATH` para `tests_oficioal/integration/runtime`; executar os testes correspondentes, e usar `wasm_page_replace_browser.cjs` com os fixtures `wasm_page_replace_fixture.jls` e `wasm_page_replace_guard_fixture.jls` exportados separadamente. O pacote Playwright isolado está em `C:/Users/WIN 10 PRO/Documents/Codex/2026-12-12/jlscript/work/playwright/node_modules`. Continuar as etapas B–H e os gates integrais: este recorte não conclui a atualização nem a Fase 2.

### Divergência reproduzida: closure C++

O candidato `D2F94F6A...` interpreta `va n=1; va f=()->n; for(n=2;n<3;n=n+1){} mostrar(f())` como `3`; `jls build` aceita o programa, mas o executável C++ imprime `1`, pois `FunctionExpressionNode` é emitido com captura por valor (`[=]`). A geração não informa que esse caso é incompatível. Teste diferencial marcado como falha esperada: `tests_oficioal/integration/runtime/test_cpp_core_loop_contract.py::CoreLoops::test_closure_observes_later_mutation_of_outer_binding`, log `build/diagnostic-v2/atualizacao-cpp-closure-known-divergence.log`; não contar como paridade aprovada. A correção profissional exige bindings compartilhados com duração segura, respeitando células distintas de cada iteração e captura de parâmetros, ou diagnóstico explícito conservador. Apenas trocar `[=]` por `[&]` criaria referências pendentes em closures escapadas. O programa de reprodução está em `C:/Users/WIN 10 PRO/Documents/Codex/2026-12-12/jlscript/work/cpp-closure-probe/app.jls`.

Passaram também 6 testes diferenciais Core C++ e os perfis reais VS Code Language/JLB e JLShell usando SHA `D2F94F6A...`, logs `atualizacao-route-lifecycle-cpp-differential.log`, `atualizacao-route-lifecycle-vscode-language.log` e `atualizacao-route-lifecycle-vscode-jlshell.log`.

### Verificação adicional de guarda e Core

Chromium confirmou também que, após remover a página de login e navegar à rota protegida, o conteúdo protegido permanece oculto. O fixture é `tests_oficioal/integration/universal/wasm_page_replace_guard_fixture.jls`; o runner `wasm_page_replace_browser.cjs` aceita `--guard` e `--missing-login`. O teste verifica apresentação no cliente; o servidor continua responsável pela autorização efetiva. `test_native_core_flow` e `test_diagnostic_engine_v2` passaram 39/39 em 47,089 s, log `build/diagnostic-v2/atualizacao-route-lifecycle-core-diagnostics.log`.

Para repetir o recorte atual, no PowerShell a partir de `D:/JLScripter`:

```powershell
$env:JLS_TEST_EXE=(Resolve-Path 'build-native/release/jls.exe').Path
$env:JLS_EXECUTABLE=$env:JLS_TEST_EXE
$env:PYTHONPATH=(Resolve-Path 'tests_oficioal/integration/runtime').Path
python -m unittest tests_oficioal.integration.runtime.test_native_core_flow tests_oficioal.integration.runtime.test_diagnostic_engine_v2
python tests_oficioal/integration/universal/test_wasm_page_diagnostics.py
```

O caso C++ de closure é falha conhecida e ainda deve ser corrigido com equivalência de escopos/células ou rejeitado por diagnóstico confiável; o teste `expectedFailure` não conta como funcionalidade aprovada.

A repetição completa de `npm test` passou, inclusive `validate:contracts`, após atualizar a referência gerada. O teste visual usa por padrão `build/jls.exe`; por isso foi repetido separadamente com `JLS_TEST_EXECUTABLE=build-native/release/jls.exe`, log `build/diagnostic-v2/atualizacao-route-lifecycle-visual-candidate.log` (consultar antes de atribuir resultado). Não confundir `JLS_EXECUTABLE` com `JLS_TEST_EXECUTABLE`.

### Teste GGUF real no candidato D2F94F6A

`JLS_AI_LLAMA_SERVER` foi definido somente no processo para `D:/Complements_AI/public/gguf/bin/llama-server.exe`. O candidato atual executou `artifacts/fase2a-gate-20261212-0355/ia-gguf-real-retry/local-gguf.jls` com o modelo local `qwen2.5-coder-0.5b-instruct-q8_0.gguf`: `2 + 2 equals 4.`, 8 callbacks, histórico com 2 mensagens e saída 0; log `build/diagnostic-v2/atualizacao-route-lifecycle-gguf-real-retry.log`. A primeira tentativa sem variável falhou corretamente com `IaBackendError` e está em `atualizacao-route-lifecycle-gguf-real.log`. Este teste não comprova treino de LLM nem aceleração GPU. O teste visual com `JLS_TEST_EXECUTABLE` no candidato passou 5 exemplos e 72 snippets, log `atualizacao-route-lifecycle-visual-candidate.log`.

### Style espacial no candidato D2F94F6A

Foram exportados separadamente `examples/ui-v3/cubo-espacial/app.jls` e `tests_oficioal/integration/universal/wasm_style_4d_fixture.jls` com o candidato atual. `wasm_route_session_browser.cjs --cube` verificou as seis faces e hit testing antes/depois da rotação no Chromium; `--space4d` confirmou projeção, posições analíticas após rotação XW e rejeição do plano de projeção. Artefatos em `C:/Users/WIN 10 PRO/Documents/Codex/2026-12-12/jlscript/work/space-candidate`. Isso não comprova motor geral 3D/4D nem física geral.

Preview WASM do candidato D2F94F6A: `python tests_oficioal/integration/universal/test_wasm_preview.py <jls.exe> --browser <chrome.exe>` passou com dois servidores reais, seleção de porta, MIME, HEAD, recursos estáticos e isolamento da ponte nativa; Chromium carregou UI e WASM numérico. Log `build/diagnostic-v2/atualizacao-route-lifecycle-preview.log`.

### Resultado: rollback de registro de página

Candidato `build-native/release/jls.exe` SHA-256 `CA900C2F1E5B3689AD1D5D7FB6A56933FDFD52FCF0A2748C1C9E68B0677F4F87`: Native Build estrito `--independent --strict --fast-cache --parallel 2`, 3 executadas/278 cache, 89.045 ms, log `build/diagnostic-v2/atualizacao-page-rollback-native.log`. Nenhuma assinatura pública alterada; referência de contratos regenerada. Chromium confirmou que página com rota duplicada gerada em callback é rejeitada sem deixar o nó com id `outra`; também passaram substituição normal, substituição protegida e login ausente. 9 testes de páginas, 5 de UI condicional e Architecture Guard passaram; `generate-contract-reference.js --check` passou. Artefatos em `C:/Users/WIN 10 PRO/Documents/Codex/2026-12-12/jlscript/work/page-rollback-candidate`. A limpeza aqui cobre falha em `page_register`; falhas anteriores em outros atributos não foram validadas como transacionais.

O resultado de inferência GGUF, Style espacial, npm integral e VS Code descrito acima pertence ao candidato anterior `D2F94F6A...`, não é atribuído automaticamente a CA900C2F. Repetir os gates relevantes neste candidato; a divergência C++ de closure continua pendente e a missão não está concluída.

### Resultado: limpeza de ID rejeitado

Candidato atual `build-native/release/jls.exe` SHA-256 `CD2D123AB97229000FEC8977CB1BBD3EAE9262003F180A0123FC77A9295E886D`: Native Build strict cache paralelo 2, 3 executadas/278 cache, 65.843 ms, log `build/diagnostic-v2/atualizacao-page-id-rollback-native.log`. Após prova negativa no candidato anterior, Chromium confirmou que a rejeição de ID duplicado não deixa nó anônimo; passou também rota duplicada, substituição, preservação da guarda e ausência de login. Passaram páginas 9/9, UI condicional 5/5, Architecture Guard e verificação da referência. Artefatos em `C:/Users/WIN 10 PRO/Documents/Codex/2026-12-12/jlscript/work/page-id-rollback-candidate`. Executar regressões integradas e warm build antes de promover este recorte. As provas de 84 testes e npm integral anteriores pertencem a `CA900C2F...`, ainda não a este SHA. A divergência C++ em closure continua aberta.

### Gates ampliados do candidato CD2D123A

Passaram 84 testes integrados em 55,676 s (`atualizacao-page-id-rollback-integrated.log`), npm test integral incluindo 72 snippets com o candidato (`atualizacao-page-id-rollback-npm.log`) e VS Code Language/JLB real, relatório de hash em `atualizacao-page-id-rollback-vscode.log`. O preview autenticado com provedor local de teste passou credencial inválida, logout, guarda, HTTP 401, streaming e cancelamento (`atualizacao-page-id-rollback-auth-retry.log`); uma primeira tentativa sem dist falhou e foi preservada (`...-auth.log`). Chromium também passou histórico, parâmetros, acesso direto e fallback (`work/page-id-rollback-routes`). Inferência GGUF local real: resposta `2 + 2 equals 4.`, 8 callbacks, 2 mensagens (`atualizacao-page-id-rollback-gguf.log`); não comprova treinamento de LLM ou GPU. Warm Native Build: 0 executadas/281 cache, 2.053 ms e mesmo SHA (`atualizacao-page-id-rollback-warm.log`). A divergência de closure C++ reproduzida continua sem correção; o gate completo do projeto, Fase 2 e atualização ampla permanecem incompletos.

### Preview protegido e treino no candidato CD2D123A

O teste Chromium `--security` verificou texto de saída inerte, revogação do token anterior e limite de tentativas, além de origem e autorização (`build/diagnostic-v2/atualizacao-page-id-rollback-security.log`). `--train` executou 1.000 épocas CPU da rede pequena: perda de 0,256858212940274 para 5,94155406374538e-31; carregou checkpoint no painel, validou XOR em novo processo e rejeitou checksum alterado (`atualizacao-page-id-rollback-training.log`). O teste não representa treino de LLM, imagem ou GPU.

Chromium no candidato `CD2D123A...` confirmou também o cubo com seis faces e hit testing sob rotação, projeção analítica 4D e rejeição do plano de projeção (`work/page-id-rollback-space`); preview HTTP com dois servidores, MIME, HEAD, portas e isolamento da ponte passou (`build/diagnostic-v2/atualizacao-page-id-rollback-preview.log`). Não constitui motor 3D/4D geral.

A suíte diferencial C++ do candidato `CD2D123A...` teve 7 testes aprovados e 1 falha esperada (captura de binding alterado), log `build/diagnostic-v2/atualizacao-page-id-rollback-cpp.log`. O teste novo também comprova que uma closure que escapa da função criadora consegue ler o valor depois do retorno; uma futura correção de células não deve perder essa capacidade. Não trocar indiscriminadamente `[=]` por `[&]`: a referência pode expirar.

Mais provas Chromium no candidato `CD2D123A...`, executadas com `wasm_route_session_browser.cjs` e os artefatos `work/page-id-rollback-routes`: `--frame` comprovou atualização visual, pausa e retomada por rota e parada; `--frame-reduced` preservou estilo sem agendar quadros; `--style` confirmou reatividade, remoção e precedência de alteração manual; `--conditional` e `--deep-link` passaram.

## Candidato E932E9EE: ordem de argumentos C++

- Fonte e teste: `src/compiler/cpp_generator.cpp`; `tests_oficioal/integration/runtime/test_cpp_core_loop_contract.py`.
- Antes: interpretador `1,2,1,2`; C++ `2,1,1,2`. Depois: teste diferencial com argumentos posicionais e nomeados passou.
- `build/diagnostic-v2/atualizacao-cpp-argument-order-native.log`: strict, 2 executadas, 279 cache. `...-warm.log`: 0 executadas, 281 cache. `...-guard.log`: PASS. `...-tests.log`: 8 aprovados e 1 falha esperada (closure).
- SHA-256 `E932E9EE231FAFBC0325CEE96453DFBE66232B93B9CE0FC7CC3F8E4C3384DD1F`. Não representa validação integral da atualização.

Testes adicionais do candidato E932E9EE: 16/16 em `test_compiler_ir_slice`, `test_compiler_ir_source_native` e `test_native_compatibility_slice`; log `build/diagnostic-v2/atualizacao-cpp-argument-order-ir.log`.

## Missão 01 — evidências no candidato 63F1D840

SHA-256 `63F1D84058CAEC2C4EB32CC477E691CD33686BBBF5ADD0893013906F83C623D7`. Native Build strict 3/278, warm 0/281, guard PASS. Chromium executou `wasm_core_flow_fixture.jls` e obteve 13 após callback, mesmo valor do interpretador. Runtime/compatibilidade 48/48, UI 14/14, C++ 13 aprovados e uma falha esperada. Logs `build/diagnostic-v2/missao01-wasm-core-*`; provas negativas anteriores também preservadas. Fila e limitações: `ATUALIZACAO_TASKS.md`.

## Missão 01 — evidência do candidato 05B6F52B

Native Build strict 3/278 cache, warm 0/281, Architecture Guard PASS. Runtime/compatibilidade 48/48, UI 14/14, C++/IR 19 aprovados e 1 falha esperada. Chromium: leitura/atribuição de binding ausente, ordem do efeito, null definido e sete fixtures de Core passaram; preview autenticado com provedor local de teste passou. VS Code Language/JLB e JLShell reais passaram em perfis isolados. Logs `build/diagnostic-v2/missao01-wasm-unbound-*`, `missao01-unbound-*`, `missao01-defined-null-*`; SHA `05B6F52B19067A1BD9057C2A7D9FCFE80399A0C3695EF3F3703D948ED318DF9B`. As falhas de closure e bytecode permanecem abertas.
