# Reconstrução da JLS AI com Ollama Cloud

> Registro da etapa anterior. A configuração atual com duas APIs, fallback GGUF
> e Copilot está em [JLS_AI_PROVIDERS.md](JLS_AI_PROVIDERS.md).

## Fluxo implementado

Usuário → JLShell C++ → serviço `Assistant` Python → documentação selecionada +
histórico curto → Ollama Cloud → resposta gerada → JLShell.

Não existe motor de respostas local alternativo. Cumprimentos, dúvidas, explicações,
correções e sugestões passam pelo mesmo serviço. Falha de autenticação, conexão,
cota ou modelo produz erro de infraestrutura; não é substituída por uma frase do bot.
A lógica local é usada somente para configurar, recuperar documentação, validar
permissões, formatar a interface e executar ferramentas explícitas.

## Configurar a sua chave

No terminal:

```text
jls ai login
jls ai models
jls ai model NOME_RETORNADO_PELO_CATALOGO
jls ai
```

A chave é inserida somente na entrada oculta de `login`. Não existe chave fixa
no código, arquivo de distribuição ou exemplo. Crie sua chave em
https://ollama.com/settings/keys. No Windows, o armazenamento usa DPAPI por usuário
em `~/.jls/ai-v2/credentials/ollama-cloud.dpapi`, separado de configurações e histórico.
`OLLAMA_API_KEY` no ambiente tem precedência. `logout` remove a cópia persistida;
remova também a variável no terminal que a definiu. Nenhum modelo é baixado.
Python continua sendo dependência externa; a localização é feita pelo runtime.

Sem chave, `jls ai` encerra o comando com instrução para executar `login`, mantendo
o JLShell aberto. Sem modelo, pede `models`/`model`. O único provedor de conversação
é `ollama-cloud`; preferências antigas são migradas sem conceder consentimento.
Não há opção de conversação `deterministic` ou `auto`.

## API e metadados

O transporte usa `POST https://ollama.com/api/chat`, Bearer e streaming NDJSON.
O fallback para `https://ollama.com/v1/chat/completions` ocorre somente após
HTTP 405, antes de uma geração válida. SSE/JSON são normalizados. Respostas vazias,
401/403/404/405/429/500, falha de rede, timeout e cancelamento têm erros distintos.
Não há reenvio automático depois de receber texto de uma geração.
Metadados incluem provedor/modelo e uso quando fornecido; nunca a chave.
`doctor` consulta o catálogo e não afirma ter validado uma geração do modelo.

## Pontos de entrada

`jls ai`, `jls ai chat`, `ask`, `ask-b64` e `protocol` usam `Assistant`.
O envelope JSON nativo preserva `type`, `sucesso`, `resposta` e `erro`, acrescentando
metadados não sensíveis. `protocol` devolve um único JSON por compatibilidade;
a interface interativa usa os deltas reais progressivamente.
`ask-b64` continua aceitando pergunta UTF-8 em base64. Chamadores sem console
precisam passar autorização explícita (`--cloud-approved` ou `cloud_approved:true`).
A extensão pede confirmação antes de transmitir código/diagnósticos.

A conversa pede consentimento uma vez para mensagens/histórico da sessão. Isso não
autoriza ler arquivos, transmitir seu conteúdo, executar código ou aplicar diffs.
Cada uma dessas operações mantém aprovação separada e respeita `deny` do workspace.

## Copilot e ferramentas

- `jls ai explain arquivo.jls`: autoriza leitura e transmissão; a explicação vem do modelo.
- `jls ai check arquivo.jls`: diagnóstico do parser oficial, sem solicitar uma resposta Cloud.
- `jls ai fix arquivo.jls`: diagnóstico oficial + código autorizado são enviados ao modelo;
  a proposta é comparada ao original e o diff é mostrado antes de pedir autorização para gravar.
  Se o arquivo mudar entre proposta e aplicação, a gravação é recusada.
- `jls ai complete PREFIXO`: pede consentimento e solicita continuação ao modelo.
- `jls ai run arquivo.jls`: confirma, executa uma cópia no interpretador restrito e captura
  stdout/stderr/código de saída. Oferece enviar esse resultado real para explicação, com novo consentimento.

Dentro da conversa, `Execute exemplo.jls`, `Explique exemplo.jls` e `Corrija exemplo.jls`
acionam essas ferramentas estruturadas. Não são apenas frases afirmando que executaram.
Comandos explícitos como `.open`, `.run`, `.check`, `.code`, `.explain`, `.fix`, `.help`
e `.status` preservam uma camada de compatibilidade de ferramentas.
O conteúdo gerado pelo modelo nunca se transforma automaticamente em chamada de shell.

O executor mantém limite de 256 MiB, timeout, saída de 128 KB, um processo por workspace,
validação de caminhos e bloqueio de módulos externos. Leitura/gravação de arquivos,
rede, processos e dispositivos ficam bloqueados nesse subprocesso; `#math`/`#json`
e entrada de console autorizada estão disponíveis. O runtime normal mantém seus recursos.
São restrições de capacidades e recursos, não uma garantia contra vulnerabilidades
nativas do interpretador. Não há execução de código do modelo sem confirmação.

O adaptador de editor `integration/vscode.py` exige consentimento, limita prefixos a
4.000 caracteres, usa debounce e cache de até 16 sugestões/30 s. A sugestão vem do
modelo. O IntelliSense comum da extensão continua sendo um recurso local distinto;
não é anunciado como resposta de IA. Sugestões Cloud automáticas em cada tecla não
foram ativadas: isso evitaria chamadas e transmissão sem aprovação.

## Sessões e interface

Histórico SQLite limitado, até 45 conversas e 120 mensagens/500 KiB por conversa;
contexto limitado a turnos completos e orçamento configurável. Respostas parciais
não entram no contexto de uma próxima pergunta. Conversas inativas expiram após
sete dias. Persistência pode ser desligada. `/new` cria conversa; `clear` confirma
antes de remover a atual; `sair` volta ao JLShell. Ctrl+C interrompe sem matar o pai C++.
UTF-8, Markdown e cores opcionais foram preservados. Nenhuma animação pesada foi adicionada.

Preferências: `jls ai config`, `config temperature 0.4`, `config max_tokens 2048`,
`config timeout 120`, `config history_turns 6`, `config persist_history false`.
Opções obsoletas de regras/intenção/pontuação foram retiradas. O menu nativo de tema,
idioma e permissões continua disponível em `jls config`.

## Estrutura ativa

```text
JLS_AI/
  main.py
  core/{assistant,knowledge,response,provider_settings,credentials,conversations,settings,settings_schema,permissions}.py
  providers/{types,http_chat}.py
  agent/{copilot,workspace,diagnostics,resource_limits}.py
  language/{analyzer,symbols,source_index,formatter}.py
  integration/{provider_cli,jlshell,tool_commands,stream_markdown,runtime_input,settings_tui,vscode}.py
  data/{syntax,builtins,libraries,errors,commands}.json
  data/{examples,knowledge}.jsonl
  studio/                       referência opcional; nunca requisito do terminal
  tests/                        transporte, Cloud, Copilot, segurança e parser real
```

O conhecimento inclui apenas documentos verificáveis. A seleção de documentos não
gera respostas, não decide um provedor e não aplica pontuação de confiança a conversas.
O Studio reaproveita HTML/CSS/JS e chama o mesmo núcleo; não é outro motor de respostas.

## Verificação e teste manual real

Os testes automatizados usam um transporte HTTP controlado, inclusive através do
executável C++ e de um console Windows real. O hook de teste fica somente em
`tests_oficioal/helpers/cloud_fixture.py`; não existe variável de redirecionamento secreto
no provedor distribuído. A geração no Ollama real depende da chave que o usuário
vai inserir; ela não foi inventada nem consumida nos testes.

Roteiro manual após `login` e seleção de um modelo real:

1. `jls ai`: autorize a sessão e pergunte “Olá, quem é você?”.
2. Diga “Estou criando uma função de soma” e depois “Como retorno o resultado?”.
3. `Explique exemplo.jls`: confirme leitura e, separadamente, transmissão.
4. `Execute exemplo.jls`: confirme execução; confira stdout/stderr reais;
   autorize sua transmissão somente se desejar explicação pelo modelo.
5. Interrompa uma geração com Ctrl+C e confirme que o próximo prompt aceita entrada.
6. `clear`, confirme, e verifique que uma nova pergunta não recebe o histórico apagado.

Comandos de validação: `python -B -m unittest discover -s tests_oficioal/ai -q`,
`cmake --build build --parallel 3`, `ctest --test-dir build --output-on-failure`,
`node --test tests_oficioal/ai-studio/smoke.test.js`; na extensão, compile/lint/test/package.
Logs: `artifacts/ai-cloud-rebuild/`. Os resultados finais ficam no relatório de verificação.

## Checkpoint

Checkpoint Git: `2d3327e33aacf8216d3a0438e38ec5a87c0a5e4d` (`refs/codex/checkpoints/jls-ai-cloud-20261029-120626`).
O checkpoint da infraestrutura AI foi criado com índice separado; não alterou a branch
nem o staging do usuário. As credenciais e o histórico pessoal não estão no checkpoint.
O ZIP antigo fornecido como entrada permanece fora do pacote ativo e não é distribuído.

## Arquivos excluídos

- `JLS_AI/core/composer.py`
- `JLS_AI/core/confidence.py`
- `JLS_AI/core/context.py`
- `JLS_AI/core/conversation_act.py`
- `JLS_AI/core/domains.py`
- `JLS_AI/core/engine.py`
- `JLS_AI/core/entity_memory.py`
- `JLS_AI/core/example_selector.py`
- `JLS_AI/core/features.py`
- `JLS_AI/core/intent.py`
- `JLS_AI/core/localization.py`
- `JLS_AI/core/matcher.py`
- `JLS_AI/core/normalizer.py`
- `JLS_AI/core/repetition.py`
- `JLS_AI/core/response_planner.py`
- `JLS_AI/core/rule_engine.py`
- `JLS_AI/core/scope_policy.py`
- `JLS_AI/core/scoring.py`
- `JLS_AI/core/self_check.py`
- `JLS_AI/core/semantic.py`
- `JLS_AI/core/state.py`
- `JLS_AI/commands/handlers.py`
- `JLS_AI/commands/models.py`
- `JLS_AI/commands/parser.py`
- `JLS_AI/commands/registry.py`
- `JLS_AI/commands/router.py`
- `JLS_AI/commands/__init__.py`
- `JLS_AI/language/code_detector.py`
- `JLS_AI/language/detector.py`
- `JLS_AI/language/errors.py`
- `JLS_AI/language/language_mapper.py`
- `JLS_AI/language/syntax.py`
- `JLS_AI/agent/agent.py`
- `JLS_AI/agent/fixer.py`
- `tests_oficioal/ai/test_agent.py`
- `tests_oficioal/ai/test_commands_settings.py`
- `tests_oficioal/ai/test_connector_knowledge.py`
- `tests_oficioal/ai/test_context_sequences.py`
- `tests_oficioal/ai/test_conversation_acts.py`
- `tests_oficioal/ai/test_conversation_matrix.py`
- `tests_oficioal/ai/test_data_and_performance.py`
- `tests_oficioal/ai/test_engine.py`
- `tests_oficioal/ai/test_examples_and_renderers.py`
- `tests_oficioal/ai/test_integration.py`
- `tests_oficioal/ai/test_intents.py`
- `tests_oficioal/ai/test_language_i18n.py`
- `tests_oficioal/ai/test_library_readiness.py`
- `tests_oficioal/ai/test_normalizer.py`
- `tests_oficioal/ai/test_semantic_pipeline.py`
- `tests_oficioal/ai/test_style_knowledge.py`
- `tests_oficioal/ai/test_ui_knowledge.py`
- `JLS_AI/data/responses.json`
- `JLS_AI/data/rules.jsonl`
- `JLS_AI/data/intents.json`
- `JLS_AI/data/response_parts.json`
- `JLS_AI/data/conversation_acts.json`
- `JLS_AI/data/abbreviations.json`
- `JLS_AI/data/features.json`
- `JLS_AI/data/ui.json`
- `JLS_AI/locales/en-US.json`
- `JLS_AI/locales/pt-BR.json`
- `JLS_AI/integration/renderers.py`
- `JLS_AI/tools/build_example_catalog.py`
- `JLS_AI/data/tokens.json`

## Arquivos substituídos no mesmo caminho

- `tests_oficioal/ai/test_settings_security.py`

## Arquivos modificados nesta reconstrução

- `CMakeLists.txt`
- `JLS_AI/__init__.py`
- `JLS_AI/agent/__init__.py`
- `JLS_AI/agent/agent.py`
- `JLS_AI/agent/copilot.py`
- `JLS_AI/agent/fixer.py`
- `JLS_AI/agent/resource_limits.py`
- `JLS_AI/commands/__init__.py`
- `JLS_AI/commands/handlers.py`
- `JLS_AI/commands/models.py`
- `JLS_AI/commands/parser.py`
- `JLS_AI/commands/registry.py`
- `JLS_AI/commands/router.py`
- `JLS_AI/core/__init__.py`
- `JLS_AI/core/assistant.py`
- `JLS_AI/core/composer.py`
- `JLS_AI/core/confidence.py`
- `JLS_AI/core/context.py`
- `JLS_AI/core/conversation_act.py`
- `JLS_AI/core/conversations.py`
- `JLS_AI/core/credentials.py`
- `JLS_AI/core/domains.py`
- `JLS_AI/core/engine.py`
- `JLS_AI/core/entity_memory.py`
- `JLS_AI/core/example_selector.py`
- `JLS_AI/core/features.py`
- `JLS_AI/core/intent.py`
- `JLS_AI/core/knowledge.py`
- `JLS_AI/core/localization.py`
- `JLS_AI/core/matcher.py`
- `JLS_AI/core/normalizer.py`
- `JLS_AI/core/provider_settings.py`
- `JLS_AI/core/repetition.py`
- `JLS_AI/core/response.py`
- `JLS_AI/core/response_planner.py`
- `JLS_AI/core/rule_engine.py`
- `JLS_AI/core/scope_policy.py`
- `JLS_AI/core/scoring.py`
- `JLS_AI/core/self_check.py`
- `JLS_AI/core/semantic.py`
- `JLS_AI/core/settings.py`
- `JLS_AI/core/settings_schema.py`
- `JLS_AI/core/state.py`
- `JLS_AI/data/abbreviations.json`
- `JLS_AI/data/commands.json`
- `JLS_AI/data/conversation_acts.json`
- `JLS_AI/data/features.json`
- `JLS_AI/data/intents.json`
- `JLS_AI/data/knowledge.jsonl`
- `JLS_AI/data/response_parts.json`
- `JLS_AI/data/responses.json`
- `JLS_AI/data/rules.jsonl`
- `JLS_AI/data/tokens.json`
- `JLS_AI/data/ui.json`
- `JLS_AI/integration/jlshell.py`
- `JLS_AI/integration/provider_cli.py`
- `JLS_AI/integration/renderers.py`
- `JLS_AI/integration/runtime_input.py`
- `JLS_AI/integration/settings_tui.py`
- `JLS_AI/integration/stream_markdown.py`
- `JLS_AI/integration/vscode.py`
- `JLS_AI/language/code_detector.py`
- `JLS_AI/language/detector.py`
- `JLS_AI/language/errors.py`
- `JLS_AI/language/language_mapper.py`
- `JLS_AI/language/syntax.py`
- `JLS_AI/locales/en-US.json`
- `JLS_AI/locales/pt-BR.json`
- `JLS_AI/main.py`
- `JLS_AI/providers/__init__.py`
- `JLS_AI/providers/http_chat.py`
- `JLS_AI/providers/types.py`
- `JLS_AI/studio/INICIAR.bat`
- `JLS_AI/studio/INICIAR_PORTA_ALTERNATIVA.bat`
- `JLS_AI/studio/LEIA-ME.md`
- `JLS_AI/studio/public/app.js`
- `JLS_AI/studio/public/icon.svg`
- `JLS_AI/studio/public/index.html`
- `JLS_AI/studio/public/markdown.js`
- `JLS_AI/studio/public/style.css`
- `JLS_AI/studio/server.js`
- `tests_oficioal/ai-studio/smoke.test.js`
- `tests_oficioal/ai/test_agent.py`
- `tests_oficioal/ai/test_commands_settings.py`
- `tests_oficioal/ai/test_connector_knowledge.py`
- `tests_oficioal/ai/test_context_sequences.py`
- `tests_oficioal/ai/test_conversation_acts.py`
- `tests_oficioal/ai/test_conversation_matrix.py`
- `tests_oficioal/ai/test_copilot.py`
- `tests_oficioal/ai/test_data_and_performance.py`
- `tests_oficioal/ai/test_engine.py`
- `tests_oficioal/ai/test_examples_and_renderers.py`
- `tests_oficioal/ai/test_integration.py`
- `tests_oficioal/ai/test_intents.py`
- `tests_oficioal/ai/test_language.py`
- `tests_oficioal/ai/test_language_i18n.py`
- `tests_oficioal/ai/test_library_readiness.py`
- `tests_oficioal/ai/test_normalizer.py`
- `tests_oficioal/ai/test_providers_v2.py`
- `tests_oficioal/ai/test_runtime_input.py`
- `tests_oficioal/ai/test_semantic_pipeline.py`
- `tests_oficioal/ai/test_settings_security.py`
- `tests_oficioal/ai/test_style_knowledge.py`
- `tests_oficioal/ai/test_ui_knowledge.py`
- `JLS_AI/tools/build_example_catalog.py`
- `JLS_AI/tools/format_jsonl.py`
- `JLS_AI/tools/validate_data.py`
- `installer/installer.iss`
- `scripts/Build-Portable.ps1`
- `src/application/ai/jlai_engine.cpp`
- `src/application/cli/config_manager.cpp`
- `src/application/cli/config_manager.hpp`
- `src/application/cli/jls_cli_ai.cpp`
- `src/runtime/interpreter/functions.cpp`
- `tests_oficioal/integration/ai/test_copilot_windows.py`
- `tests_oficioal/integration/ai/test_runtime_input_windows.py`
- `tests_oficioal/integration/ai/test_settings_windows.py`
- `vscode-extension/execution/jlsai-bridge.js`
- `vscode-extension/language/service.js`
- `vscode-extension/package.json`

## Resultados executados

- Build e link Windows: concluídos com a toolchain existente.
- CTest: 129/129 aprovados. Python: 47/47 aprovados.
- Studio/HTTP/Markdown: 11/11 aprovados.
- Console nativo instalado: 5/5 aprovados (todos os pontos de entrada, falta de chave, streaming, execução, Ctrl+C e login oculto).
- Extensão: compile, lint, 20 suítes e VSIX concluídos.
- Sem engine antigo no pacote ativo. Caches arquivados de forma recuperável fora dele.
- Geração no serviço Ollama real: ainda não executada; o usuário vai inserir sua chave.

Uma edição concorrente restaurou dois buffers antigos e formatou os JSONL durante a
conferência final. As cópias foram preservadas em artifacts/ai-cloud-rebuild/concurrent-source;
os dois módulos Cloud foram restaurados a partir da instalação validada e o JSONL
normalizado sem modificar seus 171 exemplos e 43 documentos. A suíte Python foi repetida.
