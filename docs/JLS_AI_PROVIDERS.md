# JLS AI: APIs, GGUF e Copilot

## Terminal, agente e manutenção

`jlsai`, `jlai`, `.ai` e `jls ai` usam o mesmo diálogo. O caminho antigo de
captura integral com spinner deixou de ser usado por esses atalhos; a resposta
chega por streaming real, sem simular digitação. A autorização das mensagens
ocorre uma vez no início da sessão. Ler arquivos, executar comandos e aplicar
diffs continuam sendo confirmações separadas.

As mensagens têm cores no título, dicas, erros e blocos de código, além de
separação por linhas em branco. Saída redirecionada e cores desligadas não recebem
sequências ANSI de apresentação. O texto do modelo continua sendo sanitizado.

| Na conversa | Efeito |
| --- | --- |
| `/agent` ou `/agente` | Ativa/desativa propostas de comandos pelo modelo de agente |
| `/agent on` e `/agent off` | Escolhe explicitamente o modo |
| `/exec jls --version` | Comando direto, sem pedir que o modelo o invente |
| `/config` | Configurações disponíveis em formato legível |
| `/config speed fast` | Reduz a resposta comum a até 512 tokens e usa esforço `low` em gpt-oss/Ollama |
| `/config speed balanced` | Esforço `medium`, limite de resposta configurado |
| `/config speed quality` | Esforço `high`, limite de resposta configurado |
| `/config colors on` ou `off` | Cores da apresentação |
| `/config velocidade rapido` | Alias em português para velocidade |
| `/config response_style detailed` | Respostas detalhadas; `short` e `step-by-step` disponíveis |
| `/config persist_history false` | Não registrar novas conversas no disco |
| `/config reset` | Restaura preferências após confirmação, preservando chaves e pesos |
| `/memory` e `/cache` | Quantidade de conversas/mensagens e estado do modelo local |
| `/memory clear` | Apaga o contexto atual após confirmação |
| `/history clear` | Exclui todas as conversas após confirmação |
| `/cache clear` | Libera o modelo local deste processo e invalida caches dos demais workers no próximo pedido |
| `clear` | Limpa a tela e a conversa atual, com confirmação |

Os mesmos comandos existem fora da conversa como `jls ai ...`. Nesse caso,
`jls ai memory clear` limpa a memória de todas as conversas salvas após confirmação,
pois não existe uma conversa interativa selecionada. O histórico antigo também
pode ser limpo quando a persistência está desativada. Gerações em andamento
bloqueiam exclusão concorrente para evitar regravar uma conversa já apagada.

O modo rápido não promete uma latência fixa: rede, modelo e hardware continuam
determinando o tempo. Ele remove a espera artificial da interface e reduz o
orçamento da geração comum. Exemplos completos e ferramentas de código usam o
limite específico configurado. O parâmetro `think` só é enviado ao protocolo
Ollama para modelos gpt-oss; não é imposto às APIs compatíveis com OpenAI.
As opções oficiais estão em [Ollama Thinking](https://docs.ollama.com/capabilities/thinking).

### Execução pelo agente

O modelo recebe o pedido e devolve uma proposta estruturada com programa,
argumentos e motivo. Um JSON inválido ou pedido incompleto não é executado.
Cada proposta é mostrada e exige a confirmação do comando exato, inclusive em
workspaces com permissão `allow`. `deny` continua bloqueando a execução.
Há uma ação por pedido; nenhum loop de comandos autônomo foi adicionado.

A execução usa argumentos separados e diretório do workspace. Não há shell
implícito; `.cmd`/`.bat` exigem um interpretador explícito no comando revisado.
Comandos interativos de outros programas devem ser usados diretamente no
terminal: este agente é voltado a comandos com saída e término definidos.
No Windows, a execução tem timeout de 30 segundos, saída máxima de 128 KiB,
até 16 processos associados e limite de memória de 1 GiB por processo. O grupo
de processos é encerrado na limpeza. Não é uma sandbox de filesystem/rede:
um comando confirmado pode alterar os arquivos que o usuário tem permissão de alterar.

Chaves e tokens de ambiente não são herdados pelos comandos; credenciais
configuradas são ocultadas se aparecerem na saída. O resultado mostra stdout,
stderr e código de saída reais. Enviar essa saída para explicação pelo modelo
exige confirmação própria. A validação/execução restrita de arquivos `.jls` e
as correções com diff continuam disponíveis pelas ferramentas existentes.

### Arquivos desta etapa

- `src/application/cli/terminal.cpp`: atalhos para o diálogo com streaming.
- `JLS_AI/integration/terminal_ui.py` e `stream_markdown.py`: apresentação.
- `JLS_AI/integration/provider_cli.py`: comandos e confirmações do terminal.
- `JLS_AI/agent/commands.py`: plano do modelo, execução e saída real.
- `JLS_AI/agent/resource_limits.py`: limites específicos de cada tipo de execução.
- `JLS_AI/core/maintenance.py` e `conversations.py`: cache, contexto e histórico.
- `assistant.py`, `provider_settings.py`, `providers/types.py` e `routing.py`:
  velocidade, esforço e invalidação dos caches entre processos.
- `providers/http_chat.py`: opção de raciocínio no protocolo apropriado.
- CMake, testes e README: registro, regressão e documentação.

Evidências: `artifacts/ai-terminal-agent/`. Nenhuma chave ou modelo local precisa
ser alterado para usar essa atualização.

Validação concluída desta etapa: build e link Windows; 9 grupos CTest aprovados;
78 testes na rodada integrada Python, seguidos dos 14 testes atuais do terminal
com regressões adicionais; 7 testes de console contra a instalação final.
O teste real com `gpt-oss:20b` recebeu o primeiro texto em 0,67 s e terminou em
0,83 s naquela chamada. O agente real propôs `jls --version` e executou somente
esse comando de verificação autorizado, retornando `JLScript 3.2.0` e exit code 0.
Esse tempo é uma observação, não uma garantia de latência.

O `jls.exe` encontrado no PATH e os 62 arquivos do backend instalado foram
comparados por conteúdo/hash com o build e o fonte. As versões anteriores foram
preservadas como backup; não houve publicação no Marketplace ou envio ao GitHub.

Esta etapa substitui a exigência anterior de um único serviço de conversação.
Não restaura o chatbot de regras. Todos os provedores executam modelos e recebem
o mesmo contexto limitado, documentação JLScript e regras de ferramentas.

## Seu arquivo de configuração

Execute `jls ai env`. O comando cria o arquivo apenas se ele não existir e mostra
o caminho, sem imprimir os valores das chaves. No Windows desta instalação:

`D:\JLScripter\JLS_AI\.env`

Esse arquivo foi selecionado explicitamente para esta instalação. Para selecionar
outro: `jls ai env use "D:/caminho/.env"`. A seleção fica no perfil do usuário e é
compartilhada pelo JLShell e pela extensão. Uma instalação nova sem seleção usa
`~/.jls/ai-v2/.env`. Arquivos `.example` e `.sample` não podem ser selecionados.

O modelo do arquivo fica em `JLS_AI/.env.example`. O `.env` real fica fora do
repositório e dos pacotes. Para usar outro arquivo, defina `JLS_AI_ENV_FILE` com um
caminho absoluto antes de abrir o JLShell ou o VS Code. Não há busca automática
por `.env` de projetos, nem execução de comandos ou interpolação do conteúdo.
Variáveis não vazias do processo têm precedência sobre as do arquivo. Uma variável
vazia antiga não esconde a chave preenchida no `.env`. O assistente relê alterações
do arquivo entre gerações, inclusive no worker persistente do Copilot.

API principal (Ollama): preencha `OLLAMA_API_KEY` e `JLS_AI_PRIMARY_MODEL` com a
chave e o identificador de um modelo disponível na sua conta. `jls ai models`
consulta o catálogo mesmo antes de selecionar o modelo. `jls ai model NOME`
continua funcionando como valor padrão quando o modelo no `.env` está vazio.

API reserva: preencha `JLS_AI_SECONDARY_ENDPOINT`, `JLS_AI_SECONDARY_API_KEY` e
`JLS_AI_SECONDARY_MODEL`. Por padrão, o protocolo é `openai`, isto é, Chat
Completions compatível com JSON/SSE. São aceitas bases HTTPS terminadas em `/v1`
ou uma base HTTPS sem caminho. `ollama` também é aceito em PROTOCOL.
Uma API com contrato diferente precisará de seu próprio adaptador.

Os campos MODEL recebem identificadores de modelo, nunca chaves. Um valor igual
à chave é rejeitado sem expor a credencial. O endpoint pode ser a base do serviço
ou sua URL completa de chat; o adaptador normaliza `/api/chat` e `/chat/completions`.

As chaves de cada serviço são independentes. A credencial Ollama nunca é enviada
a um endpoint diferente. `jls ai status` informa a configuração e o estado
`not_tested`; não confunde ter uma chave com ter autenticado uma geração.

## Três papéis de modelo

| Papel | Utilização | Sufixo de variável por API |
| --- | --- | --- |
| `chat` | conversa e suporte | `CHAT_MODEL` |
| `code` | explicação, conclusão e sugestões no editor | `CODE_MODEL` |
| `agent` | propostas de correção e explicação de execução real | `AGENT_MODEL` |

Por exemplo, `JLS_AI_PRIMARY_CODE_MODEL` e `JLS_AI_SECONDARY_CODE_MODEL` selecionam
modelos de código em cada API. Um valor vazio usa o MODEL geral daquele serviço.
O papel não concede permissões novas: ler, transmitir, executar e aplicar diffs
continuam sendo operações separadas. A identidade e a sintaxe são JLScript em
todos os modelos; não há treinamento automático de pesos nesta etapa.

## Preparar GGUF local

Use o executável `llama-server` do llama.cpp e arquivos GGUF compatíveis:

```dotenv
JLS_AI_LLAMA_SERVER=C:/ferramentas/llama.cpp/llama-server.exe
JLS_AI_GGUF_CHAT_MODEL=D:/modelos/conversa.gguf
JLS_AI_GGUF_CODE_MODEL=D:/modelos/codigo.gguf
JLS_AI_GGUF_AGENT_MODEL=D:/modelos/agente.gguf
```

Para selecionar arquivos pelo terminal, use `jls ai gguf chat|code|agent "arquivo.gguf"`
e `jls ai gguf engine "llama-server.exe"`. O arquivo GGUF é validado antes de salvar
o caminho. `jls ai gguf` mostra quais arquivos estão configurados. Caminhos
relativos são resolvidos ao lado do `.env`; caminhos absolutos e URLs `file:///`
também são aceitos. A pasta `JLS_AI/models/` pode guardar seus pesos locais.

São caminhos de exemplo: nenhum binário ou modelo é baixado ou instalado por
essa configuração. Cada arquivo deve existir, ter cabeçalho GGUF válido e ser
compatível com sua versão do llama.cpp e memória disponível. Se CODE/AGENT não
estiverem preenchidos, usa-se o GGUF de CHAT.

O servidor só inicia quando a cadeia alcança o provedor local. Ele recebe o modelo
selecionado com `-m`, alias por papel, porta efêmera, chave efêmera e endereço
`127.0.0.1`. Não é publicado na rede. A JLS AI mantém e encerra somente os processos
que ela iniciou. O worker do Copilot é persistente para manter o modelo carregado
entre sugestões; encerrar a sessão libera o processo. Cada assistente mantém
somente um papel local carregado por vez; trocar de papel libera o modelo
anterior para evitar carregar os três simultaneamente. O primeiro carregamento
pode demorar. O limite do Copilot é configurável por `jls.ai.inline.timeout`
(5 a 120 segundos, padrão 60), incluindo o carregamento.

Para usar exclusivamente os modelos locais, configure os caminhos e:

```dotenv
JLS_AI_PROVIDER_ORDER=local
```

Documentação do protocolo e das opções do servidor:
[llama.cpp server](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md).

## Troca de provedores

A ordem padrão é `primary,secondary,local`. Provedores sem configuração suficiente
são ignorados. Falhas HTTP 401/402/403/404/405/408/429 e 500/502/503/504, rede e
timeout permitem tentar o próximo provedor antes do primeiro texto. Uma falha
recente pausa aquele provedor por 60 segundos dentro da sessão. Depois ele volta
a poder ser tentado. Reiniciar a sessão relê o `.env` e limpa essa pausa.

Se um provedor já enviou texto, não se mistura sua resposta parcial com outra
geração. Cancelamento, erro de formato e limites de conteúdo não iniciam outra
geração. Há orçamento total de tempo dividido entre os candidatos restantes.
Metadados identificam o provedor/modelo que efetivamente respondeu e as falhas
anteriores por código, sem chaves ou corpo privado do servidor.

Ollama Cloud não é ilimitado. Seus planos e créditos são descritos na
[página oficial](https://ollama.com/pricing). Esta implementação reage às falhas
da API; não tenta prever ou modificar seu plano e não compra créditos.

## Copilot no VS Code

1. Abra um arquivo `.jls` em um workspace confiável.
2. Use a paleta: **JLS AI: Ativar Copilot JLScript nesta sessão**.
3. Autorize os trechos nas APIs configuradas, com fallback local.
4. Digite; uma sugestão gerada pelo modelo aparece quando disponível.
5. **Tab** aceita; **Esc** ignora. **Desativar Copilot JLScript** interrompe a sessão.

O modelo pode propor continuação ou substituição da linha atual para corrigir
um nome digitado incorretamente. Isso é uma sugestão, não um diagnóstico oficial
nem uma edição automática. A extensão não grava arquivos pelo worker. Os
diagnósticos oficiais e as correções completas com diff permanecem separados.

O contexto enviado é de até 4.000 caracteres antes e 1.000 depois do cursor.
Há debounce de 450 ms, cache de até 16 entradas por 30 segundos, descarte de
resultado de documento alterado, cancelamento e limite de resposta. Prefixos
do Copilot não são salvos no histórico de conversas. O contexto não vai em
argumentos da linha de comando: segue por stdin para o worker nativo.

O IntelliSense local já existente continua sendo um recurso independente.
A disponibilidade e a qualidade do Copilot dependem do modelo escolhido; uma
proposta incorreta pode ser ignorada e nenhuma resposta é simulada.

## Organização e validação

- `core/provider_environment.py`: leitura limitada e literal do `.env` pessoal.
- `providers/routing.py`: seleção por papel, ordem, cooldown e política de falhas.
- `providers/gguf.py`: ciclo de vida do servidor local de inferência.
- `core/assistant.py`: contexto, histórico e contrato comum a todos os modelos.
- `agent/copilot.py`: ferramentas existentes, agora com papéis de modelo explícitos.
- `integration/provider_cli.py`: comandos e worker persistente/cancelável.
- `integration/vscode.py`: propostas estruturadas e validação da saída do modelo.
- `vscode-extension/execution/ai-inline.js`: consentimento, worker e sugestões inline.
- Manifesto e README da extensão: comandos e configurações do Copilot.
- CMake e testes: regressão dos provedores e integração pelo `jls.exe` real.
- Instalador/portable: excluem segredos e modelos; distribuem apenas `.env.example`.

Checkpoint anterior às mudanças: `ed32d6a6e3ac6ea966ecfcb57415d536225d6cd2`.
Evidências desta etapa: `artifacts/ai-provider-chain/`.
Os testes HTTP usam servidores controlados e chaves fictícias. A geração nas suas
APIs e a inferência dos seus GGUF precisam dos serviços/arquivos que você escolher;
não foram apresentadas como verificadas sem essas dependências.

### Correção do carregamento de configuração e inferência real

A configuração foi corrigida após identificar uma chave no `.env.example`, repetida
nos campos MODEL, enquanto o `.env` efetivamente carregado estava vazio. A credencial
foi preservada no `.env` privado e removida do exemplo público. O modelo real
`gpt-oss:20b` foi selecionado a partir do catálogo oficial, sem usar a chave como nome.

Também foi corrigido um problema real do transporte: o Ollama Cloud retornou
streaming NDJSON com `Content-Type: application/json`. O decodificador passou a
processar cada quadro incrementalmente e preserva compatibilidade com respostas
JSON completas. Uma geração real na API retornou a frase de teste solicitada.

O runtime CPU oficial llama.cpp `b11988` foi instalado no perfil do usuário após
conferência do SHA-256 do release. O arquivo SmolLM2 360M já existente nos Downloads
foi carregado e gerou “Olá” por inferência local real. CODE e AGENT usam esse mesmo
arquivo enquanto seus caminhos específicos não forem preenchidos. O modelo pequeno
serve para verificar o funcionamento do backend; a qualidade de código depende
dos pesos escolhidos.

Validação desta correção: 68 testes automatizados aprovados e duas gerações pelo
`jls.exe` instalado, usando o `.env` ativo: Ollama `gpt-oss:20b` retornou “Olá” e
GGUF local retornou “Olá”, ambos com código de saída 0. Esses testes nativos usaram
configurações temporárias limitadas a 256 e 64 tokens, sem alterar o limite global.
Uma primeira tentativa local com orçamento maior atingiu o timeout da verificação;
seus processos de teste foram encerrados. Modelos pequenos em CPU podem gerar
lentamente ou não encerrar cedo quando a instrução muda; não equivalem à API em
qualidade ou desempenho. Evidências: `artifacts/ai-env-gguf/`.

### Resultado desta execução

- Build CMake/Ninja verificado com a toolchain existente; nenhuma alteração C++ foi necessária.
- 62 testes Python aprovados, incluindo roteamento, ferramentas, segurança e worker nativo.
- 3 testes adicionais contra o executável instalado: catálogo, failover e cancelamento com continuidade do worker.
- 14 grupos CTest relacionados aprovados após repetir isoladamente o grupo do editor ConPTY.
  Na execução sob carga, dois casos desse grupo expiraram aguardando `ready.txt`;
  os 14 casos do grupo passaram na repetição isolada, sem alterar o runtime ou os testes.
- 11 testes Studio aprovados; 21 suítes da extensão aprovadas, com nova verificação final do Copilot.
- VSIX 3.2.0 empacotado e instalado localmente. Código, manifesto e README do pacote
  foram comparados com o fonte; o pacote não contém `.env` real ou GGUF.
- 58 arquivos do componente Python instalado conferidos por conteúdo/hash com o fonte.
- `.env` pessoal criado sem sobrescrever arquivo existente. APIs e modelos reais ainda não configurados.

Recarregue a janela do VS Code para carregar os comandos do Copilot instalados.
Não houve publicação no Marketplace nem envio ao GitHub nesta etapa.
