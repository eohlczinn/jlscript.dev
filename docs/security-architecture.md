# Arquitetura de seguranca

## Fronteiras de confianca

Entradas `.jls`, `.jlb`, manifestos, arquivos, rede, dispositivos e argumentos de processo sao nao confiaveis. Modulos oficiais `#...` sao registrados no runtime e nao podem ser substituidos por pacotes externos de mesmo nome. Operacoes poderosas permanecem em modulos explicitos (`#file`, `#net`, `#process`, `#connector`). Uma sandbox real baseada em mecanismos oficiais do Windows continua no roadmap; nenhuma flag `--sandbox` e anunciada antes de existir isolamento verificavel.

## Fonte, parser e bytecode

O scanner limita fonte a 16 MiB; lexer limita quantidade e tamanho de tokens; parser limita profundidade recursiva. `.jlb` usa cabecalho binario `JLSB`, versao little-endian, flags, comprimento de 64 bits e SHA-256 do payload. O validador rejeita magic, versao, flags, tamanho, truncamento e integridade invalidos. O formato nao desserializa structs dependentes de ABI.

## Filesystem, processos e rede

Arquivos compactados rejeitam traversal, links simbolicos e hardlinks. `#process.iniciar(programa, argumentos)` usa criacao direta de processo; `#process.executar` e intencionalmente uma operacao de shell e deve receber apenas comandos confiaveis. O compilador chama `g++` com vetor de argumentos, sem concatenar entrada em shell. HTTPS valida certificado e hostname pelas APIs do sistema, rejeita downgrade para HTTP e aplica timeout/limite. Download nunca implica execucao automatica.

## Atualizacao

O updater aceita somente HTTPS e uma versao superior. Nome, tamanho e SHA-256 sao obrigatorios. O instalador vai para um arquivo temporario reservado, recebe limite de 512 MiB e precisa passar hash, tamanho e Authenticode/chain trust antes de abrir uma interface visivel. O instalador faz a substituicao transacional; falha anterior a ele nao altera a instalacao atual. Um manifesto destacado e assinado e pin de certificado do publisher permanecem melhorias planejadas; por isso o binario Authenticode e atualmente a ancora final obrigatoria.

## Instalacao Windows

A instalacao por usuario usa `%LOCALAPPDATA%\Programs\JLScript`, adiciona somente `bin` ao PATH do usuario e registra `JLScript.Source` em HKCU. O verbo padrao abre no Notepad; executar e um verbo separado e explicito. A desinstalacao remove somente os registros, atalhos, PATH e arquivos da instalacao. Metadados PE nao substituem Authenticode.

## Release e chaves

Build, testes, SBOM e hashes precedem assinatura. A chave privada nunca fica no repositorio; o script aceita um thumbprint do certificate store ou segredo efemero do CI. Depois de assinar, o artefato nao pode ser alterado. Releases novas podem continuar com reputacao SmartScreen desconhecida ate o publisher construir reputacao legitimamente.

## Threat model resumido

| Ativo | Ataque | Impacto | Mitigacao atual | Risco restante |
|---|---|---|---|---|
| Runtime | Fonte com nesting/tokens gigantes | DoS/stack overflow | limites de fonte, token e profundidade | novas formas de complexidade algoritimica |
| Bytecode | `.jlb` truncado/corrompido | crash/corrupcao | header, bounds, versao e SHA-256 | executor de bytecode ainda nao existe |
| Update | servidor/TLS comprometido | execucao remota | HTTPS, anti-downgrade, hash/tamanho e Authenticode | pin do publisher/manifesto destacado pendente |
| Pacotes | confusion/traversal | sobrescrita/execucao | namespace `#`, nomes e caminhos validados | registry/lockfile ainda em roadmap |
| DLLs | DLL hijacking | execucao de codigo | DLLs privadas ao lado do exe, lista fechada no build | politica `SetDefaultDllDirectories` pendente |
| Arquivos | Zip Slip/symlinks | escrita fora do destino | normalizacao e rejeicao de links | formatos futuros exigem mesma regra |
| Processos | command injection | execucao arbitraria | API direta com argv; shell explicitamente documentado | codigo `.jls` do usuario continua poderoso |
| Banco | SQL injection | perda de dados | parametros preparados suportados/testados | SQL concatenado pelo usuario nao pode ser tornado seguro |
| HTTP server | exposicao/DoS | acesso indevido | localhost e limites devem ser preservados | auditoria adicional de headers/conexoes |
| Signing key/CI | roubo de chave | release falsa | secrets restritos a release/tag, verificacao posterior | seguranca operacional do provedor |
