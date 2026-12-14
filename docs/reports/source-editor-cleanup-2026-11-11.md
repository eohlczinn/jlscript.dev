# Revisão do source, testes e extensão — 11/11/2026

Trabalho iniciado em 11/11 e concluído em **12/11/2026**.

## Escopo

Checkout trabalhado: `D:\JLScripter`. A extensão instalada nesta etapa é somente
**JLScript Language**: execução comum, autocomplete, informações e diagnósticos.
Os componentes opcionais continuam separados do pacote principal.

## Correções na extensão

- Sugestões de elementos dentro de `app.ui({...})`, incluindo palavras reservadas
  usadas como elementos, como `switch`.
- Atributos e aliases PT/EN filtrados pelo elemento, com prevenção de atributos
  repetidos e restrições de filhos de `select`, tabelas e outros containers.
- Propriedades de estilo extraídas do esquema C++: 148 nomes/aliases. O catálogo
  também contém 123 elementos e 115 atributos/aliases; elementos sem renderer
  nativo não são oferecidos como sugestões executáveis.
- Métodos de janelas retornadas por `ui.janela()`/`ui.window()`, inclusive imports
  com alias, continuam resolvidos pelo modelo existente.
- Imports de estilo respeitam escopo e sombreamento. Valores e funções usados em
  estilos conservam seu tipo e documentação, sem virar propriedades de estilo.
- Correção da substituição de identificadores e preservação de chamadas já
  escritas. Sugestões funcionam após elementos na mesma linha.
- Ajuda de parâmetros usa `MarkdownString`; exemplos deixam de mostrar os
  delimitadores Markdown como texto cru. Há informações de retorno, aliases,
  membros dos módulos e exemplos de UI e funções nativas.
- Regras TextMate para UI/estilos e mapeamento dos tokens semânticos para os
  scopes dos temas. A extensão usa as cores do tema ativo, sem substituir o tema
  global do usuário.
- Remoção de activation events redundantes indicados pelo VS Code.

Os arquivos de contexto ficam em `vscode-extension/language/context/` e os
providers em `language/providers/`. `scripts/extract-ui-schema.js` lê os mesmos
schemas usados pelo parser/runtime; `scripts/generate-grammar.js` atualiza somente
as regras dependentes desses contratos. O CMake acompanha o novo extrator.

Referência da integração de cores: [Semantic Highlight Guide do VS Code](https://code.visualstudio.com/api/language-extensions/semantic-highlight-guide).

## Correções no runtime

`src/runtime/core/module.cpp` informa a grafia efetivamente chamada ao validar
argumentos e retornos. Por exemplo, `json.parse(42)` identifica `json.parse`, e
`json.parsear(42)` identifica `json.parsear`. `FunctionSpec` continua compartilhado
e imutável entre aliases; o nome da chamada é contexto de validação, sem cópia
ou mutação do contrato. Os demais chamadores mantêm o argumento padrão.

Em `src/std/ui/ui_renderer.cpp`, checkbox, radio e switch estilizados passam a
usar o atributo real `checked` como fonte do estado. As mensagens Win32 de
consulta/alteração, eventos, alternância e indicadores visuais usam esse estado.
Os controles continuam binários, conforme o schema `checked: Boolean`.
O teste nativo confirma o estado inicial, dois cliques no switch, o conteúdo de
`evento.checked` e a seleção exclusiva dos rádios.

## Limpeza e organização

- Removidas duas rotinas privadas vazias de registro em `builtin.cpp/.hpp`, um
  comentário com código residual no parser e um include repetido no renderer.
- Removido o runner antigo duplicado `run-extension-host.ps1`.
- Corrigidas entradas de testes npm. O script órfão `test:cloud` do Registry
  apontava para um arquivo inexistente e foi retirado; a suíte real do backend
  continua em `npm test`.
- Testes opcionais de JLShell/PowerShell ficam associados ao pacote de ferramentas;
  `test:vscode` da extensão principal valida somente a extensão principal.
- ZIPs históricos de source, documentação e testes foram preservados em
  `archive/snapshots-2026-11-11/`. Saídas antigas e caches foram retirados das áreas
  de código/testes e preservados em `artifacts/cleanup-2026-11-11/`.
- A auditoria encontrou 201 unidades C++, 198 headers e nenhuma duplicata exata
  de arquivo de source. A biblioteca `src/std/test` é código do produto.

## Árvore única de testes

Todas as suítes permanentes ficam em `tests/`, com subpastas por responsabilidade:

| Pasta | Responsabilidade |
| --- | --- |
| `unit/`, `integration/`, `modules/`, `e2e/` | Runtime, compilador, bibliotecas e CLI |
| `editor/` | Extensão, fixtures e Extension Host |
| `ai/`, `ai-studio/`, `ai-cloud-demo/` | Assistente e interfaces opcionais |
| `whatsapp/` | Adaptador e ponte local |
| `registry/` | Backend e CLI do Registry |
| `fixtures/`, `assets/`, `helpers/`, `manual/` | Dados, suporte e cenários manuais |

CMake, imports Python/JS, comandos npm e documentação ativa foram atualizados.
Os componentes continuam executando seus próprios `npm test` a partir da pasta
original. Foram conferidas 144 referências literais de testes no CMake.

## Validação

O toolchain permanece MinGW/UCRT64, C++17, Ninja e warnings tratados como erros:

```powershell
cmake -S . -B build -D CMAKE_EXPORT_COMPILE_COMMANDS=ON -D JLS_WARNINGS_AS_ERRORS=ON
cmake --build build --parallel 3
ctest --test-dir build --output-on-failure -j 1
npm --prefix vscode-extension test
npm --prefix jls-registrer test
python -B -m unittest discover -s tests/ai
node --test tests/whatsapp/*.test.mjs tests/ai-cloud-demo/*.test.js tests/ai-studio/*.test.js
```

Resultados já verificados durante a revisão: compilação estrita; 198 headers
compilados isoladamente; 35 cenários no Extension Host do VS Code 1.145.3,
repetidos com o pacote final instalado no VS Code **1.146.0**; 85 testes Python da IA; 48 testes do Registry; 32 testes
Node de mídia, adaptador, ponte e interfaces. A suíte principal da extensão e a
suíte opcional de ferramentas também passaram.

A rodada completa final passou: **145/145 testes CTest, zero falhas**, em 381,35 s.
Os sete testes de regressão de UI/contratos também passaram separadamente. A
primeira rodada expôs o estado incorreto do switch, o nome de aliases nos erros,
expectativas antigas e caminhos de testes desatualizados; esses pontos foram
corrigidos antes da rodada final.

O runtime instalado foi substituído pelo binário validado e comparado por SHA-256
ao build e à cópia de `bin/`. As duas instalações responderam `JLScript 3.2.0`.
Um programa `.jls` executado tanto pelo build como pelo runtime instalado produziu:

```text
SOMA=15
ARQUIVO=ação real
JSON=true
RUNTIME_OK
```

O conteúdo do arquivo UTF-8 foi confirmado fisicamente. As suítes de serviços
usam servidores locais e provedores controlados; não validam entrega em uma conta
real de WhatsApp nem credenciais OAuth de produção.

## Cache de build

Uma consulta ao Ninja coincidiu com uma build durante esta revisão e corrompeu
seu log de dependências. A recuperação automática preservou um registro inválido,
provocando recompilações. O cache original foi preservado em
`artifacts/ninja-cache-before-recovery/`; usei a recompatação oficial
`ninja -C build -t recompact`, seguida de uma única build com quatro jobs.

A auditoria binária final passou: **2.049 registros, 1.484 caminhos e 419 outputs**.
A verificação incremental seguinte terminou com **`ninja: no work to do`**.
O comportamento do log foi conferido na [implementação oficial do Ninja 1.13.2](https://github.com/ninja-build/ninja/blob/v1.13.2/src/deps_log.cc).

As seções do PE recompilado são idênticas às do executável usado na rodada de
145 testes; a diferença ficou no cabeçalho do arquivo. O executável final foi
sincronizado novamente para as duas instalações e os sete testes críticos de
UI/contratos passaram novamente. O programa real de verificação também passou
na instalação final. Os logs ficam em `artifacts/source-cleanup-*`.

A captura visual do Windows falhou com `FrameArrived timed out` e
`window capture timed out`. O funcionamento dos providers foi validado no editor
real; não foi possível confirmar a aparência por captura automática.

## Distribuição local

- VSIX: `vscode-extension/dist/jlscripter-3.2.0.vsix`.
- Extensão: `C:\Users\WIN 10 PRO\.vscode\extensions\eohlczin.jlscripter-3.2.0`.
- Executável do build: `build/jls.exe`.
- Runtime instalado: `C:\Users\WIN 10 PRO\AppData\Local\Programs\JLScript\bin\jls.exe`.

O VSIX foi comparado ao source: código e catálogo atuais, ícone `.jls` incluído,
somente os comandos principais e nenhuma suíte de teste distribuída.
Salve os arquivos abertos e use **Developer: Reload Window** para carregar a
extensão atualizada na janela existente.
