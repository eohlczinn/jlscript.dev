# Complements AI — JLScript

Aplicação de chat escrita em JLScript, com `#ui`, `#style` e `#ia`, compilada para WASM. O modelo é executado pelo provedor escolhido pelo host via Native Bridge V2. Não há servidor Python ou projeto React necessário para executar o aplicativo.

> A pasta `dist/` gerada foi removida deste pacote para publicação do código-fonte. Gere uma exportação nova com os comandos abaixo. Os registros de validação a seguir pertencem ao exemplo original, não à revisão deste pacote.

## Requisitos
- Um candidato local do JLScript com as rotas, a ponte e o catálogo desta atualização. Uma versão antiga no PATH pode não ter esses recursos; os testes usam o executável isolado do Native Build.
- LLVM Clang e wasm-ld no PATH (os mesmos do Web Engine V2).
- Um provedor de IA compatível, como Ollama, um GGUF local com llama-server, ou uma API de chat compatível com OpenAI.

## Executar com Ollama (Windows PowerShell)
Na raiz do repositório, entre na pasta do aplicativo:

```powershell
cd .\examples\ai\complements-ai
jls dist .\app.jls --target wasm
```

Instale o Ollama separadamente, caso ainda não exista. Com o Ollama em execução, baixe um modelo pequeno:

```powershell
ollama pull qwen2.5-coder:0.5b
$env:JLS_NATIVE_IA_BACKEND = 'ollama'
$env:JLS_NATIVE_IA_MODEL = 'qwen2.5-coder:0.5b'
$env:JLS_IA_OLLAMA_URL = 'http://127.0.0.1:11434'
jls preview --wasm --port 8084
```

Abra http://127.0.0.1:8084. Caso o Ollama não esteja executando, inicie `ollama serve` em outro terminal. Se já tiver um modelo instalado, consulte `ollama list` e use seu nome exato. O download de pesos e a velocidade dependem do modelo e hardware.

## Alternativas de provedor
Pare o preview com Ctrl+C antes de alterar as variáveis. Isso também encerra a sessão atual.

### GGUF local
```powershell
$env:JLS_NATIVE_IA_BACKEND = 'gguf'
$env:JLS_NATIVE_IA_MODEL = 'D:\modelos\modelo.gguf'
$env:JLS_AI_LLAMA_SERVER = 'D:\llama.cpp\llama-server.exe'
jls preview --wasm --port 8084
```
Use os caminhos reais do arquivo e do executável compatível com seu runtime. O GGUF e o llama-server não estão incluídos.

### API compatível
```powershell
$env:JLS_NATIVE_IA_BACKEND = 'api'
$env:JLS_NATIVE_IA_MODEL = 'nome-do-modelo-do-provedor'
$env:JLS_IA_API_URL = 'https://endereco-do-provedor/v1'
$env:JLS_IA_API_KEY = Read-Host 'Chave da API'
jls preview --wasm --port 8084
```
Substitua URL e modelo por valores reais do provedor. Chaves ficam no host, não no código da página; APIs podem cobrar e receber as mensagens enviadas. Não exponha o preview à internet.

## O que funciona
Chat de vários turnos, histórico da sessão, sugestões clicáveis, Markdown, regeneração, confirmação antes de limpar, painel de configuração consultiva, estatísticas, bloqueio de solicitações concorrentes, skeleton, tratamento de falhas, responsividade.

## Limites do Sync V2
- O estado de conexão informa a configuração do host, não garante que os pesos ou o provedor estejam disponíveis. A primeira mensagem verifica a geração efetiva.
- Uma única sessão no servidor de preview, não uma plataforma multiusuário. A sessão não persiste após reiniciar o processo. O botão de histórico sincroniza os turnos existentes no host.
- O navegador não escolhe endpoints, caminhos ou parâmetros arbitrários. O painel consulta parâmetros e estatísticas e permite alternar apenas os modelos autorizados pelo operador do host.
- Novas mensagens recebem fragmentos pelo preview atualizado; o histórico só ganha turnos completos. Regeneração continua bufferizada. Sem agentes, contas multiusuário, uploads ou pesquisa web. O treino opcional em CPU cria uma rede pequena separada; não treina o modelo de chat.
- A ponte tem limite de 64 turnos na configuração padrão, e o transporte de histórico tem limite de resposta. Para conversas muito extensas, inicie uma nova sessão.
- Ao alterar app.jls, pare o preview, renomeie a pasta dist anterior e execute `jls dist .\app.jls --target wasm` novamente. O compilador não sobrescreve uma pasta dist existente.

## Validação
Parser e gerador WASM do SRC Sync V2, Clang wasm32 e verificação de sintaxe do loader JS. Dez verificações funcionais no Chromium com o preview Native Bridge e IaSession reais, usando um provedor Ollama simulado. A política do navegador de teste bloqueou a navegação local direta; as requisições foram encaminhadas por uma ligação de teste ao servidor HTTP real, com UTF-8 e os cabeçalhos exigidos. Não houve teste com pesos reais, API comercial ou Windows. A imagem preview.png mostra a interface renderizada nessa execução, com modelo de teste.

### Streaming (validação Windows)

O Chrome real verificou fragmentos visíveis antes da conclusão e restauração do rascunho após fluxo truncado. O teste usou um provedor de teste por loopback. O preview e a exportação devem ser atualizados juntos; uma hospedagem DIST estática não fornece a ponte. A inferência com GGUF real foi testada separadamente no interpretador.

### Apresentação, chat local e cancelamento

A exportação atual abre a apresentação e navega para o chat local sem recarregar. Voltar e entrar de novo no chat preserva o rascunho e os turnos enquanto o preview está aberto. O botão Cancelar resposta interrompe a geração de uma nova mensagem mesmo antes do primeiro fragmento, conforme o teste no Chromium. Regenerar ainda devolve uma resposta completa e não usa esse cancelamento. O preview pode ser protegido pela senha de um operador; não oferece contas separadas.

### Login no preview local

Para ativar a página de login e a proteção do chat/histórico, defina JLS_NATIVE_AUTH_HASH no terminal que inicia o preview com o registro produzido por crypto.password.hash em um script JLScript separado. Use uma senha nova e forte, fornecida fora do código da aplicação. Não adicione o hash ou a senha ao repositório, ao HTML ou ao ambiente do navegador. Sem essa variável o modo de desenvolvimento abre o chat sem senha.

A sessão é de um único operador por processo, dura até duas horas e fica só na memória da página e do host. Recarregar exige entrar de novo. Reautenticar ou encerrar a sessão descarta a conversa anterior. O preview continua restrito ao loopback local; não é um servidor público de contas, OAuth ou autenticação multiusuário.

### Modelos permitidos pelo host

Para oferecer opções além do modelo padrão, defina JLS_NATIVE_IA_MODELS como uma lista JSON de até sete entradas adicionais. Por exemplo:

    [{"id":"rapido","rotulo":"Modelo rápido","modelo":"identificador-do-provedor"}]

Para o backend GGUF, o campo modelo contém o caminho local escolhido pelo operador; só o rótulo e o ID chegam à página. Todas as opções usam o backend e o endpoint configurados no host. Escolher outro modelo reinicia a conversa. Se a ponte não expõe lista de opções, o app oculta o seletor.

### Treino CPU

O host pode ativar o painel com JLS_NATIVE_TRAINING=1 junto da autenticação local JLS_NATIVE_AUTH_HASH. A área contém o exemplo XOR, aceita a configuração e o dataset em JSON e mostra métricas produzidas pelo motor de CPU. Exibir checkpoint entrega apenas o conteúdo JSON para copiar: a página não informa um caminho de arquivo ao host. Os pesos continuam locais e não são os pesos da IA de chat.
