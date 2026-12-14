# Compatibilidade da atualização

| Recurso | Interpretador | C++/bytecode | WASM/nativo UI |
|---|---|---|---|
| Função rápida de expressão/bloco | Testes de baseline passaram | Não verificado nesta etapa | WASM usa callback por referência a função; não assume closure |
| Captura da ligação do for por iteração | Baseline retorna valor final; ajuste pendente | Não verificado nesta etapa | UI procedural não disponível pelo parser auditado |
| Módulos e alias JLB | Escopo de manifesto por arquivo passou | Não verificado nesta etapa | Não verificado nesta etapa |
| Navegação sem recarga | Não demonstrada neste ciclo | Não verificado nesta etapa | Há rotas web; estado/tarefas de página ainda não demonstrados |
| Inferência e treinamento | Sessão real no código; novo teste não feito | Não verificado nesta etapa | Stream web não comprova stream do #ia; treinamento não implementado na fonte auditada |

Classificações descrevem apenas o escopo e as provas acima, não aprovação dos backends.
## Atualização do primeiro recorte

- Interpretador: arrow com bloco, captura por iteração e closures que atravessam módulos com manifesto JLB passaram. Uma declaração no cabeçalho ganha célula própria no corpo; incremento e valor pós-laço mantêm a ligação externa. Inicializador por atribuição continua usando a ligação compartilhada.
- Gramática: arrow com { chave: valor } e {} continua retornando objeto por compatibilidade. Outras formas com chaves usam o parser de bloco existente; para um bloco sem trabalho, use { retorne; }. Não há parser paralelo.
- C++: exemplo simples com bloco comprovado; o gerador usa captura por valor, portanto o compartilhamento mutável de célula entre closures não foi adotado nem validado.
- Bytecode: emissão/verificação JLSB aprovadas para o exemplo, execução não aprovada (roteamento de .jlb).
- WASM/Native UI/DIST: sem aprovação para esse recorte de closures.

## Streaming de IA e compatibilidade da aplicação
- Interpretador nativo: SSE OpenAI compatível e NDJSON Ollama em loopback; GGUF local com inferência e fragmentos reais. Cancelamento na sessão durante callback testado. Não pressupõe executor assíncrono integrado.
- C++/bytecode/WASM: transmissão via #ia não demonstrada. O portal existente passa 12 testes com o candidato; a rota web ainda usa geração bufferizada e o provedor da suíte de ponte é simulado.

## Preview WASM e streaming de #ia

WASM pode pedir streaming à sessão única do preview nativo. O navegador não carrega pesos, não recebe a chave nem escolhe o provedor. DIST hospedado sem a ponte não executa a operação. C++ gerado/Bytecode não foram aprovados para #ia.

## Treino local

ia.denso verifica a integridade dos pesos por um checksum SHA-256, sem autenticação ou criptografia do arquivo. Treina apenas no interpretador nativo neste recorte; não foi liberado no WASM, Bytecode ou C++ exportado. O catálogo nativo incorpora o contrato, sem reivindicar atualização offline da extensão ou da versão instalada.

## Rota protegida do exemplo Complements AI

A guarda visual é WASM; a autorização efetiva é da ponte local loopback do preview. Sem a configuração de senha permanece o modo local aberto explicitamente. Hospedagem estática não fornece essa autenticação. O app usa um titular por processo; novos logins e logout não reaproveitam o histórico da sessão anterior.

## Quadro e movimento reduzido

aoFrame/onFrame e pararFrame/stopFrame são suportados neste recorte somente na UI WASM. O callback é síncrono, na thread dona da UI, com 1 a 60 FPS e ciclo único por documento. A prova cobre pausa por rota inativa e emulação de movimento reduzido; ainda não é um motor espacial, render nativo nem promessa de 60 FPS em qualquer computador.

## Candidato ADAF: provas integradas

| Recurso | Executado e conferido | Limite que permanece |
|---|---|---|
| Core C++ | IF/WHILE com condições simples, FOR, break/continue e saída comparados com o interpretador | Captura mutável ou por iteração não aprovada; o compilador precisa rejeitar o que não implementa |
| Bytecode JLSB | Emissão, validação e diagnóstico explícito testados; não confunde com manifesto textual JLB | O runtime não executa instruções JLSB; não há equivalência de execução neste backend |
| JLB e JLS Module | 12 testes do fluxo de pacotes local, incluindo dependências, DISC no Windows e proteção contra atualização que falha | Sem publicação e sem instalação no perfil principal |
| Terminal | 7 testes do JLShell e Registry reais, com preservação da sessão e ConPTY | Sem validação de todos os plugins e cenários de rede |
| WASM/UI/Style | Preview protegido e segurança de sessão; movimento por tempo fixo, impacto e parada no Chrome | Projeção e CSS espacial não constituem motor geral de geometria e física |
| IA | Streaming e regeneração com cancelamento e histórico preservado; treino CPU; checkpoint WASM recarregado em processo nativo separado | Sem importação na interface, GPU, treino de LLM ou equivalência em C++ e Bytecode |

Fontes da evidência: rodadas `stream-regeneration-cancel`, `checkpoint-browser-to-native`, `browser-security-and-motion` e `integrated-distribution-shell`. Candidato `ADAFCABAFB55948A862E61757892B903EF0829E667755769CD57931B6D09AB99`.
## Conflitos diretos de páginas

WASM: diagnóstico antecipado de id/rota repetidos dentro da mesma chamada UI; casos condicionais seguem checagem em runtime. Os demais backends não foram ampliados por esta mudança; página declarativa continua com os limites documentados. A classificação não comprova paridade geral.

## Evidência adicional do candidato D2F94F6A

As suítes `test_ui_stylesheet`, `test_style_v3`, `test_style_evaluation_budget`, `test_ia_tensor_cpu` e `test_ia_dense_training` passaram no candidato atual: 22 testes Python e verificação Style V3, log `build/diagnostic-v2/atualizacao-route-lifecycle-style-ia.log`. Isso valida somente os casos cobertos, não motor espacial geral nem IA completa. O comportamento de captura por valor no C++ produziu saída divergente em um programa aceito e continua como falha esperada documentada no checkpoint.
