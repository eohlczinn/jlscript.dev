# Metadados de ferramentas na Fase 1

- No PowerShell: jls metadata --json. No JLShell oficial: .metadata --json.
- O objeto JSON contém schemaVersion, runtimeVersion, sourceHash e catalog. O catálogo reutiliza o mesmo objeto de contratos que alimenta o Inspector. Contém imports, raízes, tipos, funções globais e contratos de chamadas onde conhecidos. O hash identifica a geração embarcada, não é uma assinatura do executável.
- Para consulta por símbolo use jls docs <simbolo> --json; para nomes de bibliotecas, jls libraries --json. Nenhum destes comandos precisa executar o arquivo do projeto.
- No VS Code, a extensão carrega os contratos do binário local configurado em workspaces confiáveis. Reconsulta quando muda o executável ou sua identidade em disco (na abertura ou salvamento), não a cada tecla. Sem um runtime compatível, usa o catálogo do VSIX. A gramática e o overlay de capacidades WASM continuam gerados no pacote.
- A presença no catálogo do Inspector não implica suporte em todos os backends. Não há matriz dinâmica completa neste schema; veja BACKEND_COMPATIBILITY.md e o alvo real. Por exemplo, um callback JLScript não passa a existir no DIST estático porque funciona no preview interativo.
- Tarefas para mantenedores: node vscode-extension/scripts/generate-library-metadata.js e node vscode-extension/scripts/generate-library-metadata.js --runtime-header src/tooling/language/generated/native_completion.hpp. O teste de metadados compara a geração com o snapshot do núcleo.

## Seções adicionais
- catalog.grammar identifica delimitadores, tipos de valor e produções diretamente do frontend; não é uma especificação BNF. catalog.keywords e catalog.operators usam os tokens do lexer (inclusive tokens distintos para >> e >>>).
- catalog.ui descreve componentes, aliases, atributos, eventos e restrições; catalog.style expõe as propriedades e aliases do schema. catalog.wasm conserva as extensões verificadas para o backend WebAssembly.
- commands.cli e commands.jlshell vêm dos roteadores efetivamente registrados. Não incluem aliases locais de sessão. O modo JSON não dispara atualização pública.
- O catálogo combinado usa a interface aditiva de schema 1: binários antigos podem não fornecer estas seções. Ao trocar a identidade do binário a extensão invalida o catálogo anterior e volta ao catálogo empacotado até confirmar o novo runtime.

## Proteções automáticas — Fase 1 avançada

- npm --prefix vscode-extension run validate:contracts verifica artefatos gerados, gramática TextMate, aliases, aridade, UI/Style, evidências da matriz e as receitas do Native Build. Faz parte de npm test.
- O plano versionado é interpretado como registros V2: o verificador examina tarefas, comandos decodificados e saídas. Entradas históricas em CONFIG são dados, não execuções. O guard falha se uma ação reconhecida invocar CMake/Ninja, produzir jlshell.exe ou desativar -Werror nas receitas C++.
- node vscode-extension/scripts/architecture-guard.js --runtime CAMINHO-DO-JLS também compara o hash e imports do runtime e testa os contratos dos comandos emitidos pelos dois roteadores. Use um binário conhecido. Sem o argumento, não é um teste de integração com o runtime.
- npm --prefix vscode-extension run docs:contracts regenera a referência a partir do catálogo. -- --runtime CAMINHO-DO-JLS imprime também os comandos do runtime compatível.
- Os testes negativos fazem mutações em cópias em memória: referências órfãs, ciclo de aliases, aridade invertida, contrato inválido de UI/Style, evidência inexistente, segundo executável e violação de -Werror. Não modificam o runtime, a matriz real nem a preferência do VS Code.
- Limites: a verificação estrutural não descobre toda função sem metadados se o extrator não reconhecer o padrão do registro. Não é prova de ausência de ciclos em todos os grafos C++/módulos nem cobertura de todas as capacidades. Os testes do Inspector e de integração continuam necessários.
