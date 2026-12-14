# Organização do repositório JLScript

Versão desta estrutura **4.2.0**. A seção histórica registra a reorganização
anterior e preserva seus resultados datados.

## Áreas ativas

```text
JLScript/
├── CMakeLists.txt             configuração do core e registro dos testes
├── src/                      lexer, parser, AST, interpreter, runtime, CLI etc.
├── third_party/              dependências C/C++ incorporadas
├── libs/                     bibliotecas distribuídas com a linguagem
├── JLS_AI/                   assistência, análise e catálogo da linguagem
├── vscode-extension/
│   ├── language/
│   │   ├── model/            tokens, parser, resolução e índice de fontes
│   │   ├── context/          contexto de chamadas, membros e completions
│   │   ├── providers/        recursos de edição e apresentação
│   │   ├── registry/         catálogo de bibliotecas e API
│   │   └── service.js        entrada do serviço de linguagem
│   ├── execution/            execução normal e ponte da JLS AI
│   ├── scripts/              ferramentas do editor e de validação
│   └── dist/                 VSIX atual; versões anteriores em archive/
├── site/                     portal/documentação web
├── whatsapp-connector/       componente Node existente, preservado
├── examples/                 programas de demonstração; UI em ui/
├── tests_oficioal/
│   ├── unit/                 testes C++ e unidades
│   ├── integration/          integração do runtime/compilador
│   ├── e2e/                  core, runtime, diagnósticos e compilador
│   ├── modules/              bibliotecas por domínio: api/, ui/, style/ etc.
│   ├── helpers/              runners PowerShell compartilhados
│   ├── fixtures/             dados de entrada; math/ e github/
│   ├── manual/               testes pessoais/hardware; C++ em cpp/
│   ├── cli/                  suíte da linha de comando
│   ├── security/             validações de segurança
│   ├── assets/               recursos de teste
│   ├── build/                mídias/saídas ainda usadas pelos testes
│   └── artifacts/            evidências de testes
├── scripts/                  manutenção, distribuição e verificações
├── installer/                instalador Windows e metadados de release
├── docs/                     arquitetura, manuais e evidências
├── build/                    runtime e cache do Native Build existente
├── build-native/             saídas da receita independente
├── bin/                      cópia local do runtime usada por ferramentas auxiliares
├── artifacts/                relatórios, builds auxiliares e saídas locais
└── archive/                  fontes, builds, binários e rascunhos históricos
```

## Organização atual

- `examples/ai/complements-ai/` reúne o aplicativo que estava na raiz, seu guia e a captura da interface. `examples/basics/native_core_demo.jls` contém o exemplo de Native Core anteriormente chamado `server.jls`.
- `tests_oficioal/manual/` reúne testes manuais. As amostras JLB usadas pelo runner ficam em `tests_oficioal/jlb/fixtures/linked/`. Os runners internos gravam saídas temporárias em `tests_oficioal/build/`.
- Os roteiros Linux de Sync V2 e Workflow V1 ficam em `tests_oficioal/integration/`. A suíte do antigo protótipo de IA, que importava um `test_site/` ausente deste checkout, foi preservada em `archive/workspace-cleanup/test-suites/`.
- `archive/workspace-cleanup/` guarda localmente os ZIPs, diagnósticos, binários e builds históricos. `build/`, `build-native/` e `.jls-runner-atual/` continuam disponíveis para o Native Build.
- `site/` mantém as fontes do portal. `npm --prefix site run build` recria `site/dist/` quando necessário.
- Relatórios soltos foram reunidos em `docs/reports/`. Os manifests de configuração que o Native Build localiza pela raiz continuam junto dos arquivos de entrada do projeto.

A limpeza removeu o código da antiga biblioteca `#build`, que já havia saído
do registro oficial, dois backups idênticos, dois arquivos vazios e nove
cópias geradas do portal. O Native Build passou a descartar entradas
retiradas do catálogo de metadados ao atualizar o plano.

O artefato Windows em `artifacts/workspace-cleanup/relink/bin/jls.exe` foi
relinkado pelo Native Build com `--strict`, reaproveitando os objetos cujas
fontes permaneceram iguais. A tabela do editor passou pela suíte de testes.
Também foram verificados 62 exemplos no lint, 14 casos de `jls test`, nove
cenários de pacotes, o runner JLB, a regressão do grafo de build e as suítes de
bytes e exceções. O exemplo Complements AI gerou um WASM válido a partir do
novo caminho. Os roteiros Linux movidos foram verificados com `bash -n`.

`src/` agora agrupa os domínios em application, frontend, runtime, network,
tooling e diagnósticos, preservando as APIs da linguagem e os pontos de entrada
dos componentes. A árvore completa e as dependências estão em
[SOURCE_LAYOUT.md](SOURCE_LAYOUT.md). Includes, CMake, testes e consumidores de
metadados acompanham essa organização; as bibliotecas permanecem em `std/`.

## Histórico da organização anterior

| Origem | Destino |
| --- | --- |
| `jls.exe` e DLLs na raiz | `bin/` |
| `src_backup/` | `archive/sources/src_backup/` |
| `jls.exe.pre-switch-fix-20260925214425.bak` | `archive/binaries/` |
| runtime local anterior | `archive/binaries/pre-layout-runtime/jls.exe` |
| `server.jls` | `examples/ui/server.jls` |
| `teste.jls` | `tests_oficioal/manual/teste.jls` |
| `t.cpp` | `tests_oficioal/manual/cpp/t.cpp` |
| `t.exe` | `artifacts/manual/t.exe` |
| `CMakeFiles/` solto na raiz | `artifacts/legacy/root-cmake/CMakeFiles/` |
| `chamada/`, `teste-ia/` vazios | `archive/scratch/` |
| `tests/Math/`, `tests/Github/` | `tests_oficioal/fixtures/math/`, `tests_oficioal/fixtures/github/` |
| 87 `.jls` soltos em `tests/` | `tests_oficioal/e2e/` ou `tests_oficioal/modules/`, por domínio |
| 27 runners PowerShell soltos | `tests_oficioal/helpers/` |
| `tests/runtime_concurrency_build_smoke.cpp` | `tests_oficioal/unit/` |
| 47 fixtures antes soltos em `tests_oficioal/modules/` | pastas da biblioteca correspondente; `native_build_simple.jls` em `tests_oficioal/e2e/compiler/` |
| módulos soltos em `vscode-extension/language/` | `model/`, `context/`, `providers/`, `registry/` |
| VSIXs antigos soltos | `vscode-extension/dist/archive/` |

Os 11 builds históricos de `tests/` foram preservados em `archive/builds/`:
`api-clean-build`, `audit-build`, `build-cleanup-final`, `cli-final-clean`,
`cli-refactor-build`, `cli-release-final`, `cli-release-final2`, `debug-clean`,
`security-build`, `style-build` e `warnings-gate`.

Não execute CMake a partir desses caches movidos: eles contêm caminhos absolutos
antigos. Para reproduzir uma configuração especial, crie um build novo em
`artifacts/builds/<nome>/`. O build principal continua em `build/`, como exigem
o instalador e a distribuição portátil. `tests/build/`, `tests_oficioal/modules/build/`
e outras saídas referenciadas por fixtures permanecem nos caminhos atuais;
não são código-fonte alternativo.

## Dependências e caminhos atualizados

- `CMakeLists.txt` aponta para os testes/runners reorganizados; a descoberta de
  `src/*.cpp` e a toolchain Windows permanecem iguais.
- `src/application/dev/build.cpp` e `.hpp` usam `bin/` na sincronização, status e troca
  pendente do runtime local. A instalação Windows mantém seu próprio `bin/`.
- `JLS_AI/language/analyzer.py` procura o runtime em `bin/`, respeitando primeiro
  o executável configurado e mantendo o fallback legado na raiz.
- O catálogo da JLS AI e seu gerador referenciam os novos caminhos dos exemplos
  de testes, sem duplicar os códigos.
- A auditoria da JLS AI lê `src/runtime/modules/official_modules.cpp`, que é o registro
  atual de factories/imports, em vez da tabela antiga do resolver. O catálogo
  de sintaxe também inclui as seis palavras de exceções PT/EN já existentes no
  lexer; isso corrige deriva de metadados, sem adicionar sintaxe ao runtime.
- Os runners de UI usam a localização estável de `tests_oficioal/helpers/` para manter
  o diretório de trabalho original em `tests/`, independentemente da pasta do
  fixture. O runner de build Windows usa o exemplo reorganizado do compilador.
- Os `require` e testes da extensão acompanham a estrutura nova. `service.js`
  continua no mesmo local, evitando mudanças no contrato de ativação.
- `archive/` e `artifacts/` não entram no índice de símbolos da extensão. O
  Explorer oculta artefatos/caches locais; isso não apaga nem impede seu acesso.

## Preservação e manutenção

Nenhum backup ou programa pessoal foi excluído. Os movimentos de arquivos
soltos, backups e builds históricos foram conferidos por SHA256 e registrados
em `artifacts/organization/archive-moves.json`. O runtime anterior e os VSIXs
antigos continuam recuperáveis. Os arquivos de fonte em `archive/sources/`
não devem ser mesclados automaticamente ao core ativo.

O índice do Git não foi alterado. Como o checkout já tinha alterações staged,
`git status` pode mostrar pares de remoção/adição até que os movimentos sejam
revisados e registrados pelo responsável. Ignore não remove arquivos já
versionados do índice; nenhuma limpeza com `git clean`, reset ou remoção em
lote foi usada.

Os manifestos dos dois lotes de testes estão em
`artifacts/organization/ctest/relocation-manifest.json` e
`relocation-manifest-final.json`. São 162 movimentos de 161 arquivos distintos
(133 `.jls`, 27 runners e um C++): o smoke de bibliotecas foi movido em ambos os
lotes. Conteúdo dos fixtures foi preservado. No C++ standalone, apenas os dois
includes relativos precisaram acompanhar sua nova profundidade; nos quatro
runners de UI/captura, a expressão que determina o diretório de trabalho foi
atualizada.

Ao adicionar trabalho novo:

1. Reutilize o módulo do domínio em `src/`; não crie outra pasta `src` de teste.
2. Ponha regressões no domínio correspondente de `tests_oficioal/`; dados reutilizáveis
   pertencem a `tests_oficioal/fixtures/`, e runners compartilhados a `tests_oficioal/helpers/`.
3. Atualize CMake e referências autorais quando mover fixtures. Preserve o
   diretório de trabalho necessário para caminhos relativos das bibliotecas.
4. Guarde exemplos executáveis em `examples/`, não na raiz.
5. Gere binários, pacotes e relatórios em `bin/`, `dist/` ou `artifacts/`.
6. Não reutilize caches CMake deslocados nem considere empacotamento sozinho
   como validação: compile, execute o runtime e teste os componentes afetados.

As contrapartidas são caminhos novos para scripts pessoais e backups históricos
que ainda ocupam disco. É intencional: preservar dados e manter uma única árvore
de código ativo é mais seguro do que apagar versões antigas durante a organização.

## Verificação da reorganização — 04/10/2026

- Configuração, compilação e link com CMake/Ninja Release e o compilador UCRT
  já configurado: concluídos. Não foi trocada a toolchain nem removido código.
- `build/jls.exe` e `bin/jls.exe` são iguais por SHA256; as 26 DLLs também foram
  comparadas. `--version` retorna `JLScript 2.3.0`.
- A instalação global foi apenas comparada e continua diferente do build local.
  Para usar o runtime validado, execute `bin/jls.exe` ou `build/jls.exe` por
  caminho explícito. Uma atualização da instalação é uma ação separada; uma
  versão global antiga de `dev build` ainda pode usar o layout antigo.
- Execução real: `examples/basics/ola_mundo.jls` imprime `ola mundo`, e o programa
  pessoal movido para `tests_oficioal/manual/teste.jls` imprime `oi`, ambos com exit 0.
- O exemplo `examples/ui/server.jls` foi validado pelo parser, sem abrir janela.
- JLS AI: 87 testes aprovados, incluindo a validação dos 170 exemplos pelo
  parser real; auditoria do catálogo com zero inconsistências.
- Extensão: compile/lint, 14 grupos de testes e 53 snippets aprovados. Os 17
  cenários do Extension Host passaram no checkout e no pacote instalado 2.4.0.
  O VSIX daquela rodada está em `vscode-extension/dist/jlscripter-2.4.0.vsix`.
- CTest: as duas rodadas aprovaram 88/88; a rodada final levou 43,23 segundos.
  O resultado e as referências dos dois lotes estão registrados em
  `artifacts/organization/ctest/summary.json` e `ctest-final.log`.
- Os 133 fixtures distintos foram submetidos ao lint: 117 aceitos e 16
  rejeições deliberadas de casos negativos, sem rejeições inesperadas.

Os dez testes de janelas, reprodução de áudio, descoberta Bluetooth e alguns
cenários ADB não foram executados nesta verificação. Isso não é aprovação
desses fluxos nem substitui validação no hardware. A janela VS Code do usuário
não foi recarregada: use `Developer: Reload Window` para carregar a extensão
reorganizada, preservando antes documentos não salvos.

Logs locais: `artifacts/organization/jls-ai-tests.log`, `jls-ai-catalog.log` e
`tests_oficioal/editor/artifacts/extension-host.json`. Os diretórios gerados
são ignorados pelo Git, sem remover artefatos já staged/versionados.
