# JLScript 3.2.0 — atualização e validação local

Validação final em 08/10/2026. Versão oficial do projeto: **3.2.0**, build
**146**, canal `stable`, tag prevista `v3.2.0`. A data registrada no manifesto
é 07/10/2026, quando a atualização começou; isso não comprova publicação.

## Fonte de verdade e arquivos afetados

| Área | Fonte/consumidores | Resultado |
| --- | --- | --- |
| Versão oficial | `installer/version.json` | Versão, build, canal, data e tag centralizados. |
| CLI/runtime | `CMakeLists.txt`, `src/application/cli/jls_version.hpp.in` e recurso PE | `JLScript 3.2.0`; produto PE `3.2.0`, arquivo PE `3.2.0.146`. |
| JLS AI | `JLS_AI/__init__.py` | Assistente distribuída identificada como `JLS_AI 3.2.0`; protocolo/schema não foi alterado. |
| Extensão | `vscode-extension/package.json`, lock e `scripts/check.js` | Versão `3.2.0`; empacotamento recusa divergência entre manifesto, lock e fonte central. |
| Instalador/portable | `installer/scripts`, `scripts/Build-Portable.ps1`, `scripts/Verify-Release.ps1` | Empacotamento exige runtime correto; metadados e hashes descrevem os arquivos realmente gerados. |
| Documentação/site local | `README.md`, `CHANGELOG.md`, `installer/README.md`, `docs/LANGUAGE_SERVICE.md`, `site/index.html` | Orientações ativas em `3.2.0`; provas antigas continuam históricas. |
| Regressões | `tests_oficioal/unit/version_metadata_test.cmake`, `tests_oficioal/cli/run_professional_cli.ps1` | Versão esperada vem da fonte central, não de um literal antigo. |

Não houve troca de toolchain, exclusão de biblioteca, alteração de sintaxe
para empacotar ou reset do Git. Dependências externas e versões independentes
de pacotes, como `libs/math`, não foram renomeadas para a versão da linguagem.

## Execução e instalação confirmadas

- Configuração, build e link CMake/Ninja Release, C++17, MSYS2 UCRT existentes.
- `build/jls.exe`, `bin/jls.exe` e o executável do PATH têm SHA256 idêntico:
  `1968fd75986a860b299d8b3f977e6df2406fc84e50947cee8154cebf7dd5b871`.
- Instalação atual: `%LOCALAPPDATA%/Programs/JLScript`; `VERSION.json` e a entrada
  do Windows em Aplicativos instalados informam `3.2.0`, build `146` no manifesto.
- O instalador foi executado silenciosamente, sem mudar as tarefas opcionais
  de associação, atalhos ou PATH. A janela normal do VS Code não foi fechada.
- Fora do repositório, `jls run D:/JLScripter/tests_oficioal/cli/fixtures/hello.jls`
  imprimiu `ola-cli`, exit 0. A JLS AI instalada imprimiu `JLS_AI 3.2.0`.
- Extensão `eohlczin.jlscripter-3.2.0` instalada; catálogo corresponde ao fonte.
  Use **Developer: Reload Window** na janela normal para ativar a atualização.

## Testes e correções desta atualização

- **96/96 CTests PASS**, 119,24 segundos. Dez testes físicos/visuais foram
  explicitamente excluídos, não removidos nem apresentados como aprovados.
- **88/88 testes JLS AI PASS**; **14 programas Node PASS**, incluindo 56 templates
  pelo parser real; **20/20 cenários Extension Host PASS** no VS Code 1.140.0
  com a cópia instalada da extensão `3.2.0`.
- Teste Windows inicialmente tentou remover uma DLL bloqueada numa pasta
  antiga. O runner agora usa uma pasta única por execução e preserva processos
  e arquivos anteriores. Uma nova bateria completa passou após a correção.
- A verificação PE inicialmente encontrou espaços de preenchimento nos
  recursos do Inno Setup. Agora remove apenas esse padding e compara a versão
  inteira; não voltou a aceitar versões apenas pelo prefixo.
- SBOM de versão antiga não é reindexado como versão nova. SHA256/SHA512, tamanho,
  manifestos, versão PE, `VERSION.json` e runtime dentro do ZIP foram conferidos.

Logs em `artifacts/release/3.2.0/`: `build.log`, `ctest-final.log`, `ai-tests.log`,
`extension-tests.log`, `extension-host-installed.log`, `verify-release-final.log`
e `installation.log`. O relatório do editor está em
`tests_oficioal/editor/artifacts/extension-host.json`.

## Artefatos locais

- `installer/output/JLScript-3.2.0-windows-x64-setup.exe`;
- `installer/output/JLScript-3.2.0-windows-x64.zip`;
- `installer/output/SBOM.cdx.json`, `SHA256SUMS.txt`, `SHA512SUMS.txt` e manifestos;
- `vscode-extension/dist/jlscripter-3.2.0.vsix`.

A instalação anterior e `bin` foram copiados para
`archive/releases/pre-local-3.2.0-080625101f754eec9817669cfb7d7769/`.
Metadados antigos e o pacote intermediário também foram preservados em
`archive/releases/`. Os instaladores e ZIPs `2.3.0` não foram renomeados nem apagados.

## Estado de distribuição e do prompt mestre

**READY:** versão local, build, execução, instalação, coerência e testes citados.
**BLOCKED para publicação oficial assinada:** runtime e instalador estão
`NotSigned`; o gate `-RequireSignature` continua obrigatório para essa publicação.
Não houve tag/push, release GitHub, deploy do site ou publicação de fonte privado.
Instalação em Windows limpo e outras plataformas ainda precisam de validação.

Os pacotes locais incluem o runtime Python da JLS AI e bibliotecas `.jls`.
Não compartilhar/publicar antes de revisar quais fontes podem ser distribuídos.
A extensão declara MIT e a licença da raiz é Apache-2.0; essa divergência
pré-existente e o aviso de LICENSE ausente no VSIX foram registrados, não resolvidos
por uma decisão legal automática.

A versão `3.2.0` não transforma o prompt mestre em recursos implementados.
Planner completo de AST/recursos, pacotes npm persistentes, Node Bridge genérica,
WhatsApp Web opcional, codecs/DSP/TTS adicionais e QR Code continuam pendentes.
O ModuleRegistry atual já centraliza factories/aliases/cache, mas não contém
todos os metadados de dependências, plataformas e lifecycle pedidos no prompt.
Consulte `FEATURE_STATUS.md` e `STDLIB_INTEGRATION_2026-10-07.md` para os limites
das funcionalidades existentes; nenhum item pendente foi rotulado como READY.
