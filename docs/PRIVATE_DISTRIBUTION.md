# JLScript: instalação por terminal e Releases privadas

## Estado desta preparação

- Windows x64: build local, pacote real e instalador PowerShell exercitados neste computador.
- Linux glibc x64/ARM64: pipeline nativo preparado; build/execução Linux não realizados neste host Windows.
- Termux Android/Bionic ARM64: instalador e pipeline no container oficial preparados; não executados neste host. O container valida o CLI Bionic, não recursos de hardware/GUI de um aparelho Android.
- macOS Intel/ARM64: jobs opcionais preparados; não validados neste host.
- Nenhuma Release, token, segredo ou fonte privado foi publicado durante esta tarefa.

Todos os comandos de download abaixo dependem de uma **Release privada já publicada**, com pacote nativo, os quatro instaladores e SHA256SUMS.txt. Quem baixa deve ter acesso ao repositório. O runtime permanece na versão definida em `installer/version.json` (3.2.0 nesta preparação).

## Pré-requisitos de quem instala

O instalador requer Python 3.10+; o runtime C++ executa sem Python, exceto ao usar JLS AI. Para downloads privados, prefira GitHub CLI e `gh auth login`. Alternativamente, o cliente Python aceita GH_TOKEN/GITHUB_TOKEN configurados no ambiente pelo seu gerenciador de segredos. Não passe tokens na linha de comando nem os grave no projeto.

Linux glibc precisa das bibliotecas do build: OpenSSL 3, libarchive, libcurl e zlib. Os builds propostos usam Ubuntu 22.04 como base (glibc 2.35); não são binários musl/Alpine. Em Ubuntu/Debian, instale Python, GitHub CLI e dependências de runtime conforme sua versão:

```bash
sudo apt-get install python3 gh libssl3 libarchive13 libcurl4 zlib1g
```

No Windows, instale Python e GitHub CLI se não os tiver. Também é possível usar diretamente o instalador `.exe` assinado da Release, sem Python no instalador.

## Windows / PowerShell

Depois da publicação dos assets preparados:

```powershell
gh auth login
gh release download --repo JLScripter/JLScripter --pattern install-windows.ps1 --dir .\jls-installer
powershell -NoProfile -ExecutionPolicy Bypass -File .\jls-installer\install-windows.ps1
jls --version
```

O wrapper baixa install_runtime.py e SHA256SUMS.txt com o login existente,
confere o hash do cliente e instala o ZIP correto para a arquitetura. Destino
padrão: `%LOCALAPPDATA%/Programs/JLScript`, com `bin` no PATH do usuário e no
PowerShell atual. Nenhum privilégio de administrador é solicitado.

Para testar um pacote local em outra pasta, sem alterar PATH:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File installer/scripts/install-windows.ps1 -ArchivePath "caminho/JLScript-3.2.0-windows-x64.zip" -ChecksumPath "caminho/JLScript-3.2.0-windows-x64.zip.sha256" -InstallDirectory "$env:TEMP/JLScript-teste" -NoPath
```

A versão do nome deve corresponder ao arquivo gerado; não renomeie pacotes.

## Linux / Bash

```bash
gh auth login
gh release download --repo JLScripter/JLScripter --pattern install.sh --dir ./jls-installer
bash ./jls-installer/install.sh
# Abra outro terminal para carregar o PATH do perfil.
jls --version
```

Destino padrão: `~/.local/share/jlscript/releases/<id>` e link
`~/.local/bin/jls`. A instalação não precisa de sudo; a instalação das
bibliotecas do sistema pode precisar. Bash/zsh recebem a linha de PATH no
perfil; outros shells mostram o caminho para configuração manual.

## Termux nativo no Android

```bash
pkg install python gh openssl libarchive libcurl zlib
gh auth login
gh release download --repo JLScripter/JLScripter --pattern install.sh --pattern install-termux.sh --dir ./jls-installer
bash ./jls-installer/install-termux.sh
jls --version
```

O pacote preparado é `jls-termux-arm64.tar.gz`. Não use `jls-linux-arm64.tar.gz`:
Termux usa Bionic/Android, enquanto o pacote Linux usa glibc. O instalador verifica
o interpretador ELF e rejeita a troca, além de verificar CPU e SHA-256.

Destino: `$PREFIX/opt/jlscript/releases/<id>`, com `$PREFIX/bin/jls`. O script
instala dependências com pkg. Android de 32 bits não tem pacote nesta etapa.
Arquivos da linguagem podem ficar no projeto, mas executáveis e build temporário
ficam na área interna executável do Termux.

Para o mantenedor compilar a partir de um checkout privado já presente no aparelho:

```bash
bash /caminho/JLScripter/installer/scripts/install-termux.sh --source /caminho/JLScripter
```

Isso compila com clang/CMake/Ninja do próprio Termux, empacota e executa o teste
real antes de ativar. Não baixa o código privado. O paralelismo padrão é 2 e pode
ser ajustado por JLS_BUILD_JOBS.

## Uso após instalar

```bash
jls --version
jls run app.jls
jls
```

Programa de verificação, em `app.jls`:

```jls
va valores = [1, 2]
valores.adicionar(3, 4, 5)
valores.remover(1, 3, 5)
mostrar(valores)
```

Saída: `[2, 4]`. No JLShell, use Tab para as sugestões existentes. JLS AI exige
Python e configuração dos provedores pelo usuário; modelos GGUF não são
baixados nem incluídos no pacote. Registry exige Node.js 24+.

## Atualização e recuperação

Execute o mesmo instalador novamente para obter a última Release privada ou use
`--version <versão>` no cliente Python/Bash (`-Version` no PowerShell). SHA-256,
inventário, plataforma e execução real são conferidos em staging. `.env` e
modelos locais não são distribuídos e são preservados ao atualizar.

Unix guarda releases anteriores e troca os links; Windows preserva a instalação
anterior em `backups/install-<id>` e restaura os arquivos se a ativação falhar.
Feche sessões JLS antes de substituir um runtime Windows em uso. `--no-path` / `-NoPath`
permite instalação isolada sem alterar perfis/registro do PATH. Há bloqueio contra
instalações simultâneas.

O atual `jls update` ainda usa o atualizador anterior (manifesto/instalador Windows)
e não autentica nesse novo canal privado. **Para este canal, atualize repetindo os
comandos do instalador acima.** Não foi anunciado suporte de atualização privada
pelo comando nativo que ainda não existe.

## Mantenedor: gerar e publicar

1. Use a versão única de `installer/version.json`. Se a tag já tem Release,
   escolha uma nova versão e recompile; o workflow não sobrescreve uma release existente.
2. Faça commit das alterações/dependências necessárias no repositório privado.
3. Em Actions, execute `JLScript - pacotes privados multiplataforma`, inicialmente
   com publish desmarcado. Windows UCRT e Linux x64/ARM64 compilam nativamente.
4. Marque termux para compilar no container oficial `termux/termux-docker:aarch64`
   em runner ARM64. O checkout é montado somente para leitura; os pacotes ficam em
   `/out`. O container tem Bionic e não o runtime gráfico/hardware do Android.
5. Confira os testes e os artifacts. O job não publica por ser apenas build.
6. Para a Release oficial Windows, configure os secrets de assinatura
   JLS_SIGNING_PFX_BASE64 e JLS_SIGNING_PFX_PASSWORD. Execute novamente com publish
   marcado. O workflow assina, testa, gera hashes e publica somente no repositório privado.
7. Só são indexadas plataformas para as quais há um pacote real. Opções macOS e
   Termux não selecionadas não geram assets fictícios. Os nomes preparados e o
   status planned em version.json não significam que um download já exista.

Também é possível baixar artifacts privados de um run com `gh run download` e
usar `--archive/--checksums` para testes internos, antes da Release.

## Arquitetura e limites

- `scripts/package_runtime.py`: empacotador único de Windows/Unix, valida binário,
  versão e sanitiza recursos; Build-Portable.ps1 chama esse mesmo serviço.
- `installer/scripts/install_runtime.py`: autenticação, downloads, validação,
  staging, preservação de dados e ativação; sem bibliotecas Python externas.
- `install-windows.ps1`, `install.sh`, `install-termux.sh`: entradas de terminal.
- `src/application/ai/jlai_locator.cpp`: encontra tools/JLS_AI nas instalações
  Unix físicas e macOS; não depende da pasta atual do projeto.
- `scripts/Restore-WebView2.ps1`: restaura dependência oficial Windows fixada e
  verifica SHA-512/SHA-256. Não desliga o renderer para fazer o build passar.
- `tests_oficioal/integration/distribution/test_distribution.py`: ataques a arquivos,
  autenticação, plataforma/ABI e instalação real isolada.

A UI Win32/WebView2 é Windows; Linux/Termux não ganharam um backend GUI por esta
mudança. Recursos dependentes de navegador, Android/ADB ou ferramentas externas
continuam sujeitos a essas dependências. A execução nativa fora do Windows ainda
precisa dos jobs e testes correspondentes; esta documentação não equivale a uma
validação física de Android, Linux ou macOS.

Referências: [ambiente Termux](https://github.com/termux/termux-packages/wiki/Termux-execution-environment),
[container oficial](https://github.com/termux/termux-docker),
[runners GitHub](https://docs.github.com/en/actions/reference/runners/github-hosted-runners),
[login do GitHub CLI](https://cli.github.com/manual/gh_auth_login).
