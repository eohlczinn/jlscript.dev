# JLScript — distribuição privada por terminal

## Resultado verificado

Preparação de instaladores e do pipeline de distribuição para o repositório privado
`JLScripter/JLScripter`. A versão canônica continua **3.2.0, build 146**, definida
em `installer/version.json`. Nenhuma publicação, push ou execução remota de Actions
foi realizada nesta tarefa.

| Plataforma | Situação nesta entrega |
| --- | --- |
| Windows x64 / PowerShell | Build, pacote, instalação isolada, atualização e programa real executados |
| Linux glibc x64 e ARM64 | Jobs nativos e instalador preparados; execução Linux pendente |
| Termux Android/Bionic ARM64 | Instalador e job no container oficial preparados; execução Bionic/aparelho pendente |
| macOS Intel e ARM64 | Jobs opcionais preparados; execução pendente |
| Windows ARM64 / Android 32 bits / Alpine musl | Sem pacote validado nesta entrega |

Este Windows não tem distribuição WSL nem Docker utilizáveis para comprovar os
outros sistemas. O pipeline preparado precisa ser executado e revisado antes de
anunciar esses downloads como disponíveis.

## Organização e componentes

- `scripts/package_runtime.py`: empacotador nativo comum, com inventário SHA-256,
  conferência de versão e ABI e seleção dos recursos de runtime. Rejeita a criação
  de um pacote para outra plataforma usando o executável deste computador.
- `scripts/Build-Portable.ps1`: entrada Windows que reutiliza o empacotador comum.
- `installer/scripts/install_runtime.py`: cliente Python 3.10+ sem dependências
  externas. Reutilizado por todos os wrappers para autenticação, download,
  extração, testes e ativação.
- `installer/scripts/install-windows.ps1`, `install.sh`, `install-termux.sh`:
  entradas para PowerShell, Bash e Termux. Termux também aceita `--source` para
  compilar um checkout privado já disponível no aparelho, com autorização explícita
  pelo comando; não baixa o código-fonte automaticamente.
- `installer/scripts/Sync-ReleaseMetadata.ps1`: indexa instaladores e pacotes,
  gera checksums e indica o acesso privado. Cria o histórico mesmo em diretório
  novo e calcula hashes com .NET, compatível com PowerShell 5/7.
- `scripts/Restore-WebView2.ps1`: restauração do SDK oficial Windows fixado no
  manifesto existente, com hashes SHA-512/SHA-256. Script preparado e analisado;
  restauração pela rede ainda não executada nesta entrega.
- `.github/workflows/release.yml`: builds Windows UCRT, Linux x64/ARM64, Termux
  Bionic opcional e macOS opcional. Publicação desabilitada por padrão; exige
  repositório privado, testes aprovados e não sobrescreve uma Release existente.
- `installer/version.json`: metadados de distribuição privada, sem mudar a versão.
- `src/application/ai/jlai_locator.cpp`: busca física de `tools/JLS_AI/main.py`
  em instalações Unix/macOS, inclusive quando o comando é um link.
- `src/tooling/language/generated/native_completion.hpp`: snapshot atualizado
  pelo gerador existente para builds sem Node no momento da geração.
- `CMakeLists.txt`: registro do teste de distribuição no CTest.
- `tests/integration/distribution/test_distribution.py`: testes do contrato de
  instalação, autenticação, arquivos maliciosos, metadados e execução nativa.
- `.gitattributes`: finais de linha LF para scripts Python/Bash/PowerShell/YAML.
- `README.md`, `installer/README.md`, `docs/PRIVATE_DISTRIBUTION.md`: instruções,
  requisitos, comandos e limitações.

Lexer, parser, AST, sintaxe `.jls` e semântica das bibliotecas foram preservados.
Os componentes de instalação não introduzem Python ou Node no interpretador C++.
Python é dependência do instalador/JLS AI; Node 24+ é dependência do Registry.

## Correções e decisões

1. Removido o caminho de instalação que dependia de baixar código privado por URL
   pública. Downloads usam a API autenticada de Releases e o login de `gh` ou
   `GH_TOKEN`/`GITHUB_TOKEN` do ambiente.
2. Token não é escrito em argumentos, URLs, logs ou pacotes e não acompanha
   redirecionamentos para outro host. HTTPS permanece obrigatório.
3. Pacotes deixam de copiar toda a pasta de desenvolvimento indiscriminadamente:
   `.env`, sessões, caches, testes, `node_modules`, pesos GGUF e fontes C++ não
   entram no pacote Windows conferido. `.env.example` permanece como modelo.
4. Linux glibc e Termux Bionic são canais diferentes. O instalador verifica o
   loader ELF, além da arquitetura, evitando apenas renomear um arquivo Linux.
5. SHA-256 externo e inventário interno são validados antes de ativar. Extração
   bloqueia travessia de diretórios, links, dispositivos e entradas duplicadas.
6. Instalação executa `--version` e um programa `.jls` antes da ativação. Há lock,
   rollback e preservação de configurações/modelos locais. Unix usa releases e
   links; Windows guarda a instalação anterior em backup.
7. Corrigido o destino personalizado no Windows e preparado `--no-path` para
   instalações isoladas sem modificar PATH/perfis/registro.
8. Corrigida geração de histórico em diretório vazio. A verificação final também
   encontrou a interferência de caminhos de módulos PowerShell 7 ao chamar 5 por
   Python; o cálculo de hash usa .NET diretamente.
9. Houve uma falha transitória de I/O na pasta temporária do empacotador. A causa
   externa não foi confirmada; a criação do destino foi aproximada da escrita.
   As execuções finais de empacotamento e testes passaram.

O custo desta abordagem é manter builds nativos por plataforma e dependências
do sistema compatíveis. Isso oferece validação real de ABI e recursos, em vez de
usar um único executável Windows ou glibc para todos os terminais.

## Validação executada

Com o toolchain UCRT64 já configurado no PATH:

```powershell
cmake --build build --parallel 2
ctest --test-dir build --output-on-failure -R '^(native_core_flow_v1|runtime_(calc_engine|collections_v2|private_distribution))$'
python -X utf8 -B tests/integration/distribution/test_distribution.py
./scripts/Build-Portable.ps1 -OutputDirectory artifacts/private-distribution/packages
```

Resultado final: **4/4 suítes CTest aprovadas**, somando **56 testes**: Flow 16,
Calc 12, Collections 10 e distribuição 18. A suíte de distribuição também passou
diretamente, incluindo instalação em caminho com espaços/Unicode, atualização
preservando `.env` e modelo local, metadados em pasta nova e wrapper PowerShell
independente. Nesse último teste, somente o transporte `gh` é uma fixture; a
extração, verificação, instalação e execução do runtime são reais. A rede privada
GitHub ainda não foi testada de ponta a ponta contra uma nova Release publicada.

YAML, sintaxe Bash e arquivos Python/PowerShell foram analisados. Os testes de
ABI ELF utilizam cabeçalhos sintéticos e não equivalem a executar Linux/Android.
A suíte completa anterior do projeto não foi repetida; os resultados acima são
das quatro suítes pertinentes a esta entrega.

Executáveis `build/jls.exe`, `bin/jls.exe` e o instalado foram sincronizados com
backup dos anteriores. SHA-256 comum:

```text
a240d573e2b5a45b7dee9281ca4ded306a0e358f59222b23769101014f9bda24
```

O instalado em `%LOCALAPPDATA%/Programs/JLScript/bin/jls.exe` retornou:

```text
JLScript 3.2.0
```

O programa com `adicionar(3,4,5)` e `remover(1,3,5)` retornou `[2, 4]`.

## Artefatos locais e próximos limites

- Pacote: `artifacts/private-distribution/packages/JLScript-3.2.0-windows-x64.zip`.
- Na mesma pasta: quatro clientes de instalação, SHA256SUMS/SHA512SUMS e manifesto.
- Metadados de revisão isolados em `artifacts/private-distribution/metadata-review`;
  os assets antigos de `installer/output` não foram reclassificados.
- Logs e hashes em `artifacts/private-distribution/`.

Ainda é necessário executar os jobs nativos, conferir os resultados e publicar
uma nova Release privada para disponibilizar os comandos de download do guia.
Quem instala deve ter acesso ao repositório. O canal oficial Windows continua
exigindo os secrets do certificado de assinatura; este ZIP local não ganhou uma
assinatura Authenticode por esta tarefa.

O comando nativo `jls update` ainda usa o atualizador anterior e **não autentica
no novo canal privado**; a atualização preparada é repetir o instalador. O
renderer Win32/WebView2 continua exclusivo do Windows. Não há promessa de GUI
Linux/Android nem de compatibilidade completa sem testes nesses ambientes.

Guia de uso: [instalação privada por terminal](docs/PRIVATE_DISTRIBUTION.md).
