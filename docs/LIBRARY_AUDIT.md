# Auditoria das bibliotecas oficiais — 28/09/2026

Estado atualizado em 02/11/2026: `#image` e `#audio` foram retirados. Evidências antigas abaixo são históricas. O decoder de imagens interno de `#ui` e o transporte de mídia de WhatsApp/e-mail permanecem.
> Registro histórico. Para as correções, testes e pendências atuais, consulte
> [a verificação de 15/10/2026](TESTER_READINESS_2026-10-15.md). Os estados abaixo
> não garantem suporte a recursos adicionados posteriormente ou a todo sistema.

Esta auditoria não considera uma biblioteca pronta apenas porque o import funciona. Para cada módulo foi verificado o caminho `import -> módulo nativo -> backend -> efeito observável`, os testes existentes e as limitações que dependem de credencial, hardware ou infraestrutura externa.

Estados usados:

- **PRONTA**: o núcleo público documentado possui backend real e teste funcional;
- **PARCIAL**: existe uma fatia funcional real, mas há recursos planejados ou uma validação externa que não pode ser feita sem credenciais/hardware;
- **QUEBRADA**: o fluxo anunciado não produz o efeito real esperado;
- **PLANEJADA**: ainda não existe uma fatia vertical utilizável.

Não restou biblioteca oficial classificada como **QUEBRADA** nesta revisão. Isso não transforma limitações externas em sucesso: elas continuam registradas como **PARCIAL**.

| Biblioteca | Estado | Backend e evidência real | Limite atual |
| --- | --- | --- | --- |
| `#api` | **PRONTA** | WinHTTP no cliente e sockets no servidor; GET/POST/PUT/PATCH/DELETE, JSON, corpo completo, cabeçalhos, status, `:params` e query; E2E com POST de 12.014 bytes. | Servidor faz bind somente em loopback; TLS de entrada e proxy reverso ficam fora do runtime. |
| `#math` | **PRONTA** | Cálculos escalares, vetores, matrizes, determinante, inversa e apresentação própria verificados. | Não pretende substituir bibliotecas científicas especializadas. |
| `#json` | **PRONTA** | Parser e serializador reais, inclusive estruturas aninhadas e validação. | Sem JSON Schema nesta fase. |
| `#system` | **PARCIAL** | Informações reais do Windows, usuário, arquitetura, arquivos e pastas. | A superfície é menor que APIs completas de sistema operacional. |
| `#watch` | **PRONTA** | Consulta HTTPS real e medição de disponibilidade/status. | Monitor de leitura; não é cliente HTTP geral nem agendador persistente. |
| `#whatsapp` | **PARCIAL** | Cliente HTTP real da API oficial; E2E confirma endpoint, `Bearer`, payload de texto e resposta; imagem, documento, template e payload genérico disponíveis. | Entrega na Meta exige token, Phone Number ID, versão e conta autorizada. Não usa navegador, WhatsApp Web nem QR Code. |
| `#connector` | **PARCIAL** | TCP loopback, erros TCP, descoberta Bluetooth e comandos ADB/pareamento exercitados. | Conexão física depende de aparelho, ADB e autorização presentes. |
| `#mobile` | **PARCIAL** | Backend Android via ADB e rejeição correta de conexão TCP genérica. | Marca, bateria, armazenamento e memória só podem ser validados com Android físico autorizado. |
| `#file` | **PRONTA** | Leitura, escrita, append, cópia, movimento, remoção, metadados e diretórios em disco real. | Operações seguem permissões do sistema operacional. |
| `#database` | **PRONTA** | SQLite em arquivo real, parâmetros, consultas, transações, `ultimoId`, fechamento e remoção idempotente; SQL inválido gera JL860. | MySQL/PostgreSQL não são anunciados sem drivers próprios. |
| `#crypto` | **PRONTA** | Hashes, HMAC, Base64, UUID, aleatoriedade e AES-GCM autenticado verificados. | Gestão de chaves/segredos pertence à aplicação. |
| `#process` | **PRONTA** | Criação, captura, PID, espera e encerramento de subprocesso real. | Permissões e sinais variam por plataforma. |
| `#env` | **PRONTA** | Variáveis de ambiente e carregamento `.env` reais. | O módulo não é cofre de segredos. |
| `#net` | **PRONTA** | DNS, hostname, IP local, TCP cliente/servidor e UDP em sockets reais. | Dispositivos ficam em `#connector`/`#mobile`. |
| `#thread` | **PRONTA** | Execução paralela e espera verificadas com interpretadores isolados. | Não compartilha mutação de closures entre interpretadores. |
| `#test` | **PRONTA** | Asserções e integração com `jls test` verificadas. | Cobertura/benchmark avançados ainda não fazem parte do runner. |
| `#log` | **PRONTA** | Níveis, formato e escrita em arquivo real. | Rotação por tamanho/tempo ainda não está exposta. |
| `#compress` | **PRONTA** | ZIP/GZIP reais, listagem e extração; proteção contra Zip Slip testada. | Formatos fora de ZIP/GZIP não são anunciados. |
| `#csv` | **PRONTA** | Leitura/escrita real com aspas, separadores e UTF-8. | Não é mecanismo de planilha ou inferência de esquema. |
| `#xml` | **PRONTA** | Parse, criação, salvamento e leitura em arquivo; XXE/DTD bloqueados. | XPath/XSLT não estão expostos. |
| `#cli` | **PRONTA** | Aplicação real com comandos, argumentos, flags, versão e ajuda. | Prompt interativo avançado pertence ao REPL. |
| `#email` | **PRONTA** | Entrega SMTP real a servidor local, MIME HTML e anexo de imagem binária verificados; configuração, mensagem e método aceitam nomes PT/EN no mesmo backend. | Produção depende de servidor, credenciais e política TLS válidos. |
| `#style` | **PARCIAL** | Modelo, aliases PT/EN, temas, composição e validações estão prontos; o renderer aplica dimensões, espaçamento, cores, fontes, bordas básicas, posição e estado disabled. | Grid, estados interativos, transições, transforms, sombras e responsividade ainda são apenas modelo, não resultado visual. |
| `#compiler` | **PARCIAL** | LDK real com lexer/parser/AST/bytecode/VM para a fatia MiniLang e build E2E. | Arrays, loops, classes, nativas, JIT, LSP e self-hosting completo permanecem planejados. |
| `#compilador` | **PARCIAL** | Mesmo backend real de `#compiler`, com API em português. | Possui exatamente os limites do LDK atual. |
| `#ui` | **PARCIAL** | AST declarativa, layout, estilos e controles Win32 reais, incluindo preview e componentes V3 testados. | Eventos completos, acessibilidade ampla e paridade HTML/CSS não estão concluídos. |

## Correções desta revisão

### `#api`

- leitura do corpo continua até o `Content-Length`, em vez de parar após os cabeçalhos;
- limite explícito de 16 MiB e erros 400/413 para corpo inválido;
- envio de resposta em loop para evitar truncamento de `send()` parcial;
- rotas parametrizadas (`/usuarios/:id`), query string decodificada e URL original;
- aliases `api.criar/create/server` e campo `resposta.ok` para status 2xx;
- teste E2E externo valida status, parâmetro, query UTF-8, cabeçalho e corpo grande.

### `#whatsapp`

- removido o acoplamento com processo Node, navegador, automação do WhatsApp Web e QR Code;
- configuração explícita por token, Phone Number ID, versão e URL base;
- envio real pela API HTTP com autenticação `Bearer`;
- texto, imagem, documento, template e payload genérico;
- nenhum token é devolvido por `cliente.info()`;
- teste E2E intercepta e valida a requisição real sem fingir uma entrega na Meta.

### Consistência PT/EN e integração

- aliases nativos reutilizam a mesma callback, sem duplicar lógica de negócio;
- arquivo, processo, ambiente, rede, thread, teste, log, compressão, CSV, XML, CLI, matemática, criptografia e e-mail possuem a superfície PT/EN auditada;
- o IntelliSense deriva uma árvore sincronizada com esses nomes e possui teste de regressão próprio;
- o catálogo da JLS AI inclui o tópico de áudio usado pelos diagnósticos JL850/JL851.

## Evidência reproduzível

```powershell
cmake -S . -B artifacts/builds/style -G Ninja -DCMAKE_BUILD_TYPE=Release -DJLS_WARNINGS_AS_ERRORS=ON
cmake --build artifacts/builds/style -j 4
ctest --test-dir artifacts/builds/style --output-on-failure -j 4
python -m unittest discover -s tests_oficioal/ai
Push-Location vscode-extension; npm test; Pop-Location
```

A suíte C++/runtime desta revisão contém **86 testes**, todos aprovados no build atual. O build limpo anterior aprovou 85/85; a regressão acrescentada depois cobre especificamente `JL860`. A JLS AI aprovou **83 testes** e a extensão VS Code aprovou sua suíte completa. Testes que exigem aparelho físico ou credenciais reais continuam identificados como opt-in ou como limite externo; não são usados para fabricar uma conclusão de sucesso.

Esta contagem é a evidência histórica da revisão acima. Na reorganização de
04/10/2026, o build antigo `tests/style-build` foi preservado em
`archive/builds/style-build`. Não reutilize seu cache CMake após a mudança de
diretório; os comandos acima criam um build separado em `artifacts/`.
