# Progresso — atualização avançada do JLScript

Fonte: prompt de atualização avançada e ordem de execução. O segundo anexo termina
no meio da seção `#ia`; a lista abaixo também preserva os requisitos do primeiro.
Estado: pendente, em implementação, implementado aguardando testes, validado ou bloqueado.

## Núcleo

- [ ] Em implementação — auditar lexer, parser, AST, interpretador, runtime e escopos.
- [ ] Em implementação — `>>`: tipos, estágios, escopo, alinhamento e diagnóstico. Execução síncrona, uma etapa por linha e alinhamento testados; backends pendentes.
- [ ] Em implementação — `<<`: extração atômica, campos encadeados e editor. Interpretador e regressões básicas testados; editor e backends pendentes.
- [ ] Em implementação — `->`: retorno, callbacks e closures testados no interpretador; validar escopo e compatibilidade dos backends e do editor.
- [ ] Em implementação — `?`: condições, sintaxe inválida e hover básico testados; validar todos os contextos e diagnósticos do editor.
- [ ] Em implementação — `<<<`/`>>>`: inteiros de 32 bits testados no interpretador; backend C++ rejeita explicitamente, editor parcial.
- [ ] Pendente — auditar integração dos loops efetivamente existentes sem duplicar motores.
- [ ] Pendente — testes completos de regressão e distribuição Windows/Linux/Termux.

## JLB e dependências

- [ ] Em implementação — coexistência entre bytecode binário `JLSB` e manifesto textual `.jlb`: cabeçalho binário preservado, cobertura básica executada; ampliar validação de segurança e regressões.
- [ ] Em implementação — parser de `imports` e `JLScript(src=...)`, aliases e múltiplos arquivos; validados arquivos no diretório e em subdiretório de projeto, faltam edge cases e suporte completo a imports aninhados.
- [ ] Em implementação — validação de bibliotecas, arquivos, caminhos e conflitos; ciclos e carregamento sob demanda ainda pendentes.
- [ ] Em implementação — runtime integra imports do manifesto no arquivo principal; análise estática reconhece os aliases sem execução. Compiladores e empacotador rejeitam explicitamente até incorporarem o manifesto. Editor reconhece aliases válidos com invalidação de cache; edição do manifesto, imports aninhados e testes visuais ainda pendentes.
- [x] Validado — `jls check --deep` reconhece aliases de manifesto no arquivo principal sem executar o programa; regressões Flow, Developer Engine, modos de compilação e integridade do bytecode passaram nesta etapa.

## Áudio e música

- [ ] Pendente — auditar o estado real de `#audio` e suas dependências; não restaurar arquivos apagados sem análise.
- [ ] Pendente — buffers, dispositivos, reprodução, gravação, formatos, exportação e edição reais.
- [ ] Pendente — DSP, dinâmica, filtros, efeitos, pitch, resampling, síntese e análise pedidos no prompt.
- [ ] Pendente — recursos de tempo real, escalonamento, gerenciamento de recursos e limites.
- [ ] Pendente — `#fl`: projetos, propriedades, patterns, samples, notas independentes, acordes e sequências.
- [ ] Pendente — `#fl`: sintaxe declarativa, mixer, automação, MIDI, live coding e integração com `#audio`.
- [ ] Pendente — `#plugins`: SDK compatível, criação, parâmetros, DSP, presets, estado, ciclo de vida, build e exportação VST3 real.
- [ ] Pendente — validação de dependências `#fl`/`#audio`/`#plugins`, diagnósticos e testes reais.

## IA, integrações e Complements AI

- [ ] Pendente — auditar o runtime e o JLS_AI existente antes de definir `#ia` importável.
- [ ] Pendente — modelos GGUF/llama.cpp/Ollama/APIs, carregamento, geração, streaming e cancelamento reais.
- [ ] Pendente — tokens, contexto, memória, histórico, sessões, embeddings, pesquisa e RAG.
- [ ] Pendente — ferramentas, agentes, permissões aplicadas pelo runtime, logs, isolamento e limites.
- [ ] Pendente — integrações compatíveis de treinamento, avaliação e checkpoints; sem prometer treinamento direto de GGUF.
- [ ] Pendente — integrar `#cli`, `#api`, `#fs`, `#json`, `#net`, `#calc`, `#test` e Complements AI.

## Editor, conhecimento e entrega

- [ ] Em implementação — JLSCopilot e IntelliSense: catálogo real, aliases, sugestões locais e inline; testar provedor real e instalação.
- [ ] Pendente — completar hover, signature help, diagnósticos, quick fixes, navegação e suporte ao JLB e recursos novos.
- [ ] Pendente — indexação, formatação, auto import, Code Lens, inlay hints, visualizações e metadados de comandos reais.
- [ ] Pendente — conhecimento estruturado e CLI JSON (`docs`, `libraries`, `symbols`, `check` e correlatos), reutilizando as APIs existentes.
- [ ] Pendente — exemplos reais, documentação, build, testes integrados e relatório final de limitações.

## Ponto de retomada

Próxima tarefa: resolver isolamento de escopo para arquivos `.jls` importados,
preservando o contrato atual de imports
de fonte. Em seguida incorporar manifestos ao empacotador e aos backends, removendo
somente as rejeições após testes reais dos artefatos gerados.
Nenhum backend ou biblioteca ausente deve ser anunciado como funcional.
