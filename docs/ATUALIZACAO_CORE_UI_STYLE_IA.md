# JLScript: Core, UI, Style e IA

## Etapa A: auditoria do checkout Windows

A referência é a missão enviada em 12/12/2026. O checkout tem HEAD c1c5818 e mais de 700 alterações locais anteriores. A Fase 2 é preservada; o checkpoint indica IR numérica parcial, não uma base universal concluída. Não confundir o executável intermediário com validação da emissão linear mais recente.

- Core: Parser::primary e FunctionExpressionNode já representam funções rápidas de expressão e bloco; Interpreter::visitarFunctionExpression compartilha captura com as funções tradicionais. ForNode e visitarFor usam um único fluxo; a declaração do cabeçalho hoje não cria uma ligação por iteração.
- UI: UIElementNode guarda apenas filhos UIElementNode; parser uiRoot/uiElement não aceita nós procedurais como filhos. O interpretador já despacha callbacks Value na thread dona. O renderer dispõe de show/hide/state. WASM tem rota/navigate, mas callback por nome, sem a mesma captura lexical.
- Style: StyleBlockNode já admite declarações, funções auxiliares e condicionais. A avaliação no runtime de Style rejeita efeitos colaterais. Não remover essa restrição: eventos e frame devem executar fora da avaliação visual, na thread dona, com estado e orçamento próprios.
- IA: ia.criar já cria IaSession. Mantê-la compatível. Há inferência real, histórico, modelos GGUF/Ollama/API e dados JSONL. A sessão HTTP nativa é bufferizada; o cliente já respeita cancelamento no escopo atual, mas isso não é streaming nem cancelamento público por conversa. Não há motor tensorial/autograd/treinamento produtivo no src auditado.

## Contratos para as próximas etapas

Reutilizar AST, escopos, FunctionSpec, registro de capacidades e diagnósticos oficiais. Um callback nativo recebe Value, sem reinterpretar texto; a UI/Style controla seu ciclo de vida, não a semântica da linguagem. Navegação mantém uma sessão por janela e nunca trata visibilidade como autorização. Style separa leitura pura de atualização em eventos. IA separa conversa de criação/treinamento; operações longas precisam de cancelamento, limites e resultados reais.

## Posição consolidada em 12/12/2026

Os trechos acima registram o ponto de partida e não descrevem o estado atual. Esta rodada não encerra a missão completa.

| Área | Comprovado | Ainda em aberto |
|---|---|---|
| Core | Closures por iteração no interpretador; condições simples e laços C++ comparados ao interpretador | Equivalência de closures mutáveis e por iteração no C++; JLSB é emitido e validado, mas este runtime não o executa |
| UI | Rotas, ida/volta, estado preservado no mesmo documento, guarda e autenticação efetiva no host local | Cobertura de UI nativa, políticas gerais de recursos e autenticação multiusuário |
| Style | Reatividade por quadro, redução de movimento, simulação com impacto, transformação 3D, seis faces CSS e projeção de ponto 4D | Motor geral de geometria/física, malhas arbitrárias e equivalência nos outros renderizadores |
| IA | GGUF local, streaming e regeneração do app WASM, cancelamento e histórico transacional; treino denso CPU, tensor de rank 0–2, checkpoint com inferência nativa e pelo painel protegido | Treino em GPU, modelos de linguagem, ingestão de imagens, otimização e limites adicionais |
| Distribuição | Instalação Windows em pasta temporária, módulos, DISC, JLShell e preview HTTP | Auditoria ampla de segurança, VSIX definitivo e validação de release integral |

### Candidato do painel de checkpoint

- Native Build strict com **5 tarefas executadas e 276 de cache, 150.808 ms**. SHA-256 `FAF553BC22A614C887AB52A91D4BB250A2BCAE84C9856DBD84294702C4C082BA`.
- Chrome autenticado conferiu inferência XOR após carregar um checkpoint, rejeitou checksum modificado e confirmou HTTP 401 após logout. Um novo processo JLScript também carregou o mesmo checkpoint para inferência.
- O painel aceita o conteúdo JSON, não caminhos do host. A ponte limita o tamanho a 128 KiB e até 16 entradas por requisição. O exemplo da interface testa quatro pontos XOR; não é uma interface geral para outros conjuntos de entrada.
- Architecture Guard, paridade e testes direcionados do candidato passaram. A suíte integrada deste SHA registra seus resultados separadamente em `checkpoint-integrated/`.

Detalhes e trilhas: [evidências](ATUALIZACAO_EVIDENCIAS.md), [compatibilidade](ATUALIZACAO_COMPATIBILIDADE.md), [pendências](ATUALIZACAO_PENDENCIAS.md) e [retomada](ATUALIZACAO_CHECKPOINT.md). Nada foi publicado; o código e o executável instalado foram preservados.
## Continuação: conflitos diretos de páginas

O gerador WASM rejeita ids e rotas repetidos entre páginas literais diretamente declaradas na mesma chamada `app.ui` ou `app.uiAppend`, antes de emitir WASM. Casos dentro de condições ou laços não são considerados simultâneos pelo analisador; a validação de registros dinâmicos permanece no runtime. Essa melhoria não implementa as demais funcionalidades da missão.

## Evidência adicional do candidato D2F94F6A

As suítes `test_ui_stylesheet`, `test_style_v3`, `test_style_evaluation_budget`, `test_ia_tensor_cpu` e `test_ia_dense_training` passaram no candidato atual: 22 testes Python e verificação Style V3, log `build/diagnostic-v2/atualizacao-route-lifecycle-style-ia.log`. Isso valida somente os casos cobertos, não motor espacial geral nem IA completa. O comportamento de captura por valor no C++ produziu saída divergente em um programa aceito e continua como falha esperada documentada no checkpoint.
