# Diagnóstico — grande atualização da linguagem e ecossistema

Data: 2026-12-04. Este diagnóstico registra o estado encontrado antes da nova
rodada de alterações. Ele não trata recursos planejados como já implementados.

## Núcleo de linguagem

| Área | Estado encontrado | Decisão desta etapa |
| --- | --- | --- |
| `>>` Flow | Parser (`expressions.cpp`) cria `PipelineNode`; runtime executa etapas síncronas, preserva a entrada e reporta a etapa que falhou. | Cadeias com mais de uma etapa agora exigem as etapas posteriores em linhas distintas. A primeira continua podendo ficar junto da entrada. |
| `<<` extração | `va {nome} << objeto` e `va [a,b] << lista` existem, são atômicos e possuem testes. | A forma `<< resposta` seguida de `<< dados` e `<< usuario` resolve `resposta.dados.usuario`; a origem é avaliada uma vez. Cada etapa adicional exige uma linha separada e um nome simples. Aliases e padrões aninhados permanecem indisponíveis. |
| Loops | Há `while/enquanto`, `for/para`, `break/pare/parar`, `continue/continuar/pular` e `infinito` como condição booleana explícita. | `repetir`, `cada`, `até` e `intervalo` ainda exigem nós/contratos próprios; não foram reduzidos a `for` de forma implícita. |
| Funções | `func`, forma curta nomeada, closures e retorno PT/EN existem. | `->` usa função anônima com retorno implícito no interpretador. O modelo do editor reconhece operador e parâmetros; paridade completa no editor e nos backends ainda exige validação. |
| Perguntas `?` | Token contextual para `if/se`, `while/enquanto`, condição de `for/para` e condições de `style`; não altera o resultado. `e` e `ou` são reconhecidos como operadores lógicos contextuais. | Rejeita ternário, coalescência e usos fora de condições; há hover inicial no editor. Testes de parser e runtime cobrem formas combinadas e inválidas. |
| Bits `<<<` / `>>>` | O lexer anterior não tinha deslocamento de bits. | Interpretador usa inteiros sem sinal de 32 bits, deslocamento entre 0 e 31; `<<<` descarta os bits altos. Valores fora da faixa e frações geram erro. O backend C++ recusa explicitamente esses operadores; o bytecode ainda não possui executor. |

## Formato `.jlb`: incompatibilidade que precisa ser preservada

`.jlb` já é o formato binário de bytecode `JLSB`, produzido por `jls compile`
e validado por `jls verify-bytecode`. A execução pública de bytecode ainda não
existe. A primeira integração de manifesto textual preserva o cabeçalho `JLSB`:
o runtime ignora os binários ao procurar manifestos, valida aliases e caminhos,
e aplica apenas os imports vinculados ao arquivo executado. A busca cobre o
diretório do fonte e seus ancestrais até a raiz do projeto identificada por
`jls.json`/`jls.project`. O empacotador e os compiladores ainda rejeitam
manifestos vinculados explicitamente; suporte ao editor, arquivos em diretórios
que não sejam ancestrais, imports aninhados e análise de dependências pendem.

## Bibliotecas e integrações

O registro oficial contém `#api`, `#calc`, `#cli`, `#file/#fs`, `#json`,
`#ui`, `#style`, `#whatsapp` e outros módulos nativos. O diretório de áudio
está em mudança no worktree e não foi marcado como pronto nesta auditoria.
Não há um módulo nativo `#ia`, `#plugins` ou `#fl` registrado nesta leitura.
O `JLS_AI` é uma aplicação Python integrada à CLI; ele não equivale, por si
só, a uma biblioteca importável pelo runtime C++.

## UI, estilo e editor

Há renderer WebView2 com fallback Win32, documento/layout/viewport, schema de
UI e testes específicos. A extensão VS Code possui execução, completions
contextuais e metadados gerados, mas não reconhece formatos futuros de
manifesto nem uma sintaxe que ainda não existe no lexer.

## Ordem segura de implementação

1. Consolidar e testar cada alteração de gramática no interpretador antes dos
   backends experimentais.
2. Consolidar o manifesto textual `.jlb`, mantendo compatibilidade com bytecode.
3. Adicionar módulos somente depois de contratos, permissões, dependências e
   testes de integração reais.
4. Expandir IntelliSense a partir do mesmo contrato de metadados do runtime.

## Validação desta fatia

`native_core_flow_v1` passou antes da alteração. Esta rodada adiciona cobertura
para a nova regra de layout de pipeline; a validação pós-build deve executar o
mesmo teste e as regressões de collections e calc afetadas pela migração.
