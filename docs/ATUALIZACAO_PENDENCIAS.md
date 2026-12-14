# Pendências da atualização

1. Core: definir captura por iteração sem alterar inadvertidamente laços que reutilizam variável externa; cobrir continue, break, mutações, sombreamento e acesso pós-loop. Testar módulo/namespace real e documentar divergências de C++/WASM.
2. UI: páginas com sessão persistente e navegação sem recarregar; depois AST procedural compartilhado e testes de ciclo de vida.
3. Style: callbacks de evento reais, estado reativo e orçamento; animação e espacial só após os contratos anteriores.
4. IA: streaming, código de falhas e cancelamento por trabalho; treinamento real, métricas e checkpoint são outra etapa. Preservar autorização para efeitos externos e caminhos.
5. Manter checkpoint da Fase 2 separado. O build que compilou o gerador antes da mudança linear é apenas intermediário.
## Continuidade após o recorte Core

O caso de captura por iteração no interpretador foi corrigido. Permanecem: teste de carga/limites, C++ com closures mutáveis e diagnóstico de incompatibilidade, confirmação do despacho e execução de JLSB sem confundir com JLB manifesto, callback WASM com ambiente lexical e provas da Fase 2 no candidato consolidado. Próximo corte UI: página registrada no schema e navegação pela sessão existente, com testes de retorno e preservação de estado.

## Após o streaming da Etapa E
Streaming síncrono do interpretador e inferência GGUF local comprovados. Permanecem: integração do streaming no workspace do Complementos IA, benchmark/modelos adicionais, cancelamento por trabalho na ausência de fragmentos e validação de APIs assíncronas, treinamento real e checkpoint. Passar os testes da aplicação existente não encerra a migração.

## Após o streaming integrado

O streaming do exemplo WASM no Chrome foi comprovado com provedor local de teste. Permanecem páginas de apresentação/login integradas ao chat, autenticação, rotas protegidas, cancelamento pela interface, seleção segura, núcleo visual e área de treinamento. O exemplo não foi publicado.

## Após validar treino CPU e cancelamento do app

O modelo pequeno cobre regressão não linear e exemplos sintéticos. Não cobre tensores/autograd gerais, AdamW, treinamento com imagens, modelos de linguagem, GPU ou painel WASM. Cancelamento comprovado para transmissão de mensagens; regeneração ainda é bufferizada. A demonstração continua sem autenticação real, rotas protegidas ou seleção de modelo na interface.

As páginas Apresentação e Chat local já navegam na mesma sessão WASM e preservam estado, verificadas no Chromium. Falta integrar o serviço de login e aplicar autorização no host, não só na página.

## Após autenticação do preview local

As três páginas do exemplo e o login por senha do host já funcionam no modo protegido, com verificação no servidor. Não é autorização multiusuário nem autenticação da aplicação React: não há cadastro, credenciais por pessoa, OAuth ou chat persistente. O ciclo de animação por quadro segue em validação, não aprovada. Continuam etapas de Style espacial, ferramentas, compatibilidade e relatório final.

## Próximas provas da IA

Troca de modelo comprovada em provedor API de teste. Não equivale a mover pesos, escolher endpoints remotos na página, validar troca GGUF de ponta a ponta ou preservar histórico entre modelos. Área de treinamento do app, política de persistência, motor tensorial completo e validação de modelos adicionais seguem em aberto.

## Escopo do treino web já validado

Treino de rede densa pequena em CPU, métricas e exibição do checkpoint funcionam no painel protegido. Ainda não há autograd/tensores gerais, GPU, ingestão de imagens nem retomada/pausa de checkpoint pelo navegador. Teste adicional deve interromper de forma determinística um trabalho web em andamento.

## Atualização de escopo após o candidato F9E5

Esta seção atualiza os itens históricos acima: o exemplo JLScript já tem três páginas, login local protegido no servidor, seleção de modelo permitida pelo host e streaming com cancelamento. Chrome comprovou pausa antes da primeira época, cancelamento dessa tarefa e retomada de um novo treino de 1.000 épocas, com perda e checksum reais. Isso não implica retomada de um checkpoint salvo, contas multiusuário ou migração do frontend React. O tensor nativo aprovado está limitado a rank 0–2 e CPU; treino de imagens, GPU, modelos de linguagem e otimizadores avançados continuam abertos.

Style: animação por quadro, transformação 3D e projeção de ponto 4D têm provas distintas; a simulação original já passou com relógio determinístico, mas a repetição no Chrome original ainda não tem resultado. Não há motor geral de física 3D/4D validado.

Core: a captura mutável/compartilhada e a captura por iteração ainda não têm equivalência C++; o diagnóstico de rejeição não constitui suporte. A equivalência geral dos backends e a segurança integrada continuam abertas. Não foi feito VSIX definitivo nem substituição do executável instalado.
## Retomada: conflitos de navegação

A recusa antecipada de id e rota repetidos e a compilação de ramos mutuamente exclusivos passaram; Chrome validou navegação. Ampliar a cobertura de conflitos condicionais e entre chamadas sem rejeitar programas válidos. A verificação entre chamadas e elementos gerados dinamicamente permanece responsabilidade do runtime.

### Divergência reproduzida: closure C++

O candidato `D2F94F6A...` interpreta `va n=1; va f=()->n; for(n=2;n<3;n=n+1){} mostrar(f())` como `3`; `jls build` aceita o programa, mas o executável C++ imprime `1`, pois `FunctionExpressionNode` é emitido com captura por valor (`[=]`). A geração não informa que esse caso é incompatível. Teste diferencial marcado como falha esperada: `tests_oficioal/integration/runtime/test_cpp_core_loop_contract.py::CoreLoops::test_closure_observes_later_mutation_of_outer_binding`, log `build/diagnostic-v2/atualizacao-cpp-closure-known-divergence.log`; não contar como paridade aprovada. A correção profissional exige bindings compartilhados com duração segura, respeitando células distintas de cada iteração e captura de parâmetros, ou diagnóstico explícito conservador. Apenas trocar `[=]` por `[&]` criaria referências pendentes em closures escapadas. O programa de reprodução está em `C:/Users/WIN 10 PRO/Documents/Codex/2026-12-12/jlscript/work/cpp-closure-probe/app.jls`.

Passaram também 6 testes diferenciais Core C++ e os perfis reais VS Code Language/JLB e JLShell usando SHA `D2F94F6A...`, logs `atualizacao-route-lifecycle-cpp-differential.log`, `atualizacao-route-lifecycle-vscode-language.log` e `atualizacao-route-lifecycle-vscode-jlshell.log`.

## Argumentos C++ após E932E9EE

A ordem de avaliação de argumentos explícitos foi testada, mas ainda faltam prova diferencial de valores padrão dependentes de parâmetros e de sua ordem, higiene dos nomes temporários gerados e a correção segura das closures compartilhadas. Os testes visuais e demais gates de candidatos anteriores não se aplicam automaticamente a este SHA.

## Missão 01 — pendências no candidato 63F1D840

Closure C++ mutável e por iteração, equivalência de escopos, execução real do JLSB, `for`/`switch` globais WASM, callbacks e bibliotecas em todos os backends seguem pendentes. O teste esperado como falha não valida closure. Detalhes em `ATUALIZACAO_TASKS.md`.

## Missão 01 — candidato 05B6F52B

Closures compartilhadas no C++ seguem divergentes; funções rápidas e closures são recusadas na exportação WASM; bytecode JLSB não executa. Valor padrão C++ que captura global sombreada lê o ambiente incorreto (2 no interpretador, 9 no executável). As restrições restantes de escopo condicional e paridade de valores/diagnósticos entre backends exigem solução e testes reais. A Missão 02 (Style) ainda não pode iniciar como concluída/validada a Missão 01.
