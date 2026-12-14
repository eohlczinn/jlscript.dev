# Pacotes e providers — JLScript 3.2.0

Bibliotecas oficiais (`#database`, `#net`, `#email`) pertencem ao runtime.
Pacotes instalam capacidades ou módulos externos independentes.
`jls install postgresql` fornece `database:postgresql`; o código continua usando
`import [#database]` e a API comum, sem uma segunda biblioteca PostgreSQL.

## Comandos

```powershell
jls install postgresql
jls install postgresql@1.0.0 --yes
jls install postgresql@latest --dry-run
jls install                 # restaura dependências do manifesto/lock
jls install postgresql --force --yes
jls uninstall postgresql
jls update postgresql
jls update --packages      # todas as dependências dentro dos intervalos
jls list                   # packages é alias
jls search database
jls info postgresql
jls doctor
jls update check           # verifica a linguagem, não as dependências
```

`--yes`/`-y` confirma explicitamente. Sem entrada disponível o comando falha
e pede `--yes`. Instalação/atualização aceita ENTER, y, yes, s e sim; na remoção,
ENTER cancela. n, no, nao e não cancelam ambas. `--dry-run` resolve o plano
sem escrever projeto, cache, pacote ou lock. `--verbose` inclui hash/origem.
`--force` reinstala arquivos corrompidos.

No terminal Windows, confirme digitando a resposta e pressionando ENTER.
O modo de entrada é preparado temporariamente para o prompt e restaurado
depois; `não` com acento também é aceito. Há regressão específica em ConPTY
real, além dos testes com entrada redirecionada.

No JLShell, os mesmos comandos chegam à mesma CLI/PackageManager.
`lib install/remove/search/list` é alias depreciado. `jls update` atualiza a
linguagem; `jls update check` e `jls update --check` apenas consultam a versão.
`jls self-update` permanece como alias. Use `--packages` explicitamente para
atualizar todas as dependências, ou informe o nome de um pacote.

## Registry, manifesto e lockfile

Use `--registry <index.json|https://...>`, `JLS_PACKAGE_REGISTRY` ou o campo
`registry` do `jls.json`. Também se procura `registry/index.json` junto à
distribuição/checkout. O catálogo local preparado neste checkout contém um
provider PostgreSQL real para Windows x64. Não há servidor público obrigatório.

`RegistryClient` aceita JSON local ou HTTPS. Metadata inclui `name`, `version`,
`type`, `jlsVersion`, `platforms`, `architectures`, `dependencies` e `dist`
(URL, SHA-256 e tamanho). Drivers/providers usam `integratesWith` e `provides`;
módulos externos usam `entry` e `modules`. O arquivo compactado contém
`jls-package.json` com a mesma metadata sem `dist`.

```json
{
  "name":"postgresql", "version":"1.0.0", "type":"driver",
  "integratesWith":"database",
  "provides":[{"id":"database:postgresql","kind":"libpq","entry":"native/libpq.dll"}],
  "jlsVersion":">=3.2.0 <4.0.0", "platforms":["windows"],
  "architectures":["x64"], "dependencies":{}
}
```

`jls.json` preserva os campos atuais (`nome`, `principal`, etc.) e acrescenta
`dependencies`. `jls.project` conserva configuração de target/UI, sem uma
lista concorrente de dependências. `jls.lock` registra versões exatas, hash,
origem, integrações, dependências e hashes de todos os arquivos instalados.
Instalação sem argumentos pode restaurar pelo lock/cache sem registry online.

Pacotes ficam em `.jls/packages/<nome>`. Cache Windows:
`%LOCALAPPDATA%/JLScript/cache/packages`; outros sistemas: `~/.jls/cache/packages`.
`JLS_PACKAGE_CACHE` isola cache em CI. Instalação não executa scripts do pacote.
Um módulo externo `.jls` é executado somente quando importado pelo programa.

## Banco universal

```jls
import [#database, #env]
va db = database.connect(env.get("DATABASE_URL"))
va usuario = db.queryOne("SELECT name FROM users WHERE id = ?", [1])
mostrar(usuario)
db.close()
```

SQLite embutido: `sqlite://dados.db`, `sqlite://:memory:` e API compatível
`database.sqlite("dados.db")`. PostgreSQL instalado: `postgresql://...` ou
`postgres://...`. Defina `DATABASE_URL` no ambiente, mantendo segredos fora do
código. Esta tarefa usa `#env` existente, sem acrescentar leitura automática de `.env`.
Para carregar explicitamente esse arquivo, use `env.carregar(".env")` ou
`env.load(".env")` antes de `env.get("DATABASE_URL")`.

Métodos PT/EN: conectar/connect, executar/execute, buscar/query,
buscarUm/queryOne, iniciar/begin, confirmar/commit, cancelar/rollback,
fechar/close, ultimoId/lastId, alterados/changes, capacidades/capabilities.
`db.driver` identifica o backend. Parâmetros são vinculados pelo SQLite ou
enviados separadamente por libpq. PostgreSQL aceita `$1` e `?`, respeitando
strings/comentários; use `$n` quando seu SQL contém operadores JSON `?`.

PostgreSQL usa `INSERT ... RETURNING id` com `queryOne`, sem `lastId` fictício.
`capabilities()` expõe diferenças. Timeout de conexão: 5 segundos.
Pool e parâmetros nomeados SQL ainda não foram implementados. MySQL, MariaDB,
SQL Server, WebSocket e SMTP adicionais precisam de adaptadores/pacotes reais.

## Segurança e build

Módulos oficiais são reservados. O resolvedor verifica versões, ciclos,
conflitos, plataforma e arquitetura. SHA-256/tamanho são conferidos em downloads
e cache; o runtime verifica arquivos instalados antes de carregar a capacidade.
São rejeitados caminhos absolutos/`..`, ADS/nomes reservados Windows, duplicatas
sem distinção de caixa, links e arquivos especiais. Limites: 128 MiB compactados,
512 MiB expandidos, 10 mil entradas. HTTPS verifica certificados e não permite
redirecionamento para HTTP.

Trava exclusiva, `.jls/transaction` e backups protegem as alterações. Falhas
voltam ao estado anterior. Uma transação interrompida bloqueia uso até recuperação
confirmada por `jls install --yes`, seguida de novo cálculo do plano.
Falhas físicas de disco/energia durante escrita do journal não têm garantia
de durabilidade absoluta. Não altere manualmente os backups durante recuperação.

`jls build --target windows` verifica e empacota manifestos, lock e providers
junto ao runtime. O backend C++ standalone antigo rejeita projetos com pacotes
explicitamente e recomenda o target funcional. `jls doctor` verifica pacotes
presentes; ausência de provider opcional não é falha.
JL870–JL882 distinguem resolução, integridade, transação, provider ausente e driver.

## Preparação e testes reais

`scripts/Prepare-PostgreSQLRegistry.py` prepara um ZIP oficial fornecido
explicitamente e registra SHA-256/proveniência. Não é hook de instalação e não
inicia servidor. Upstream: [binários EDB](https://www.enterprisedb.com/download-postgresql-binaries),
[API libpq](https://www.postgresql.org/docs/current/libpq-exec.html).
As licenças das dependências nativas devem acompanhar redistribuição.

`tests_oficioal/integration/packages/test_packages.py` usa arquivos reais para testar
confirmações, persistência, lock, cache, corrupção, rollback, imports e SQLite.
`test_postgresql_real.py` inicia servidor temporário em loopback, instala driver,
executa SQL/transações, gera/executa um aplicativo empacotado, remove o pacote
e encerra apenas esse servidor. Arquivos e logs permanecem em `artifacts/packages/`.

[Entrega verificada em 12/10/2026](PACKAGE_MANAGER_DELIVERY_2026-10-12.md).
# Módulos com namespace

O guia da [Module Infrastructure V1](MODULE_INFRASTRUCTURE_V1.md) descreve o formato `package.json`, o catálogo local e os comandos para módulos em `jls_module/`.

## Versões e intervalos dos módulos

As versões de pacote exigem `major.minor.patch`. Podem incluir prerelease (`1.2.3-rc.1`) e metadados (`1.2.3+ci.4`). Os metadados identificam a publicação e ficam fora da precedência SemVer. A resolução preserva uma versão compatível do lockfile durante a instalação normal. Ao escolher uma versão do catálogo, usa a ordem SemVer e resolve empates com versão textual, plataforma, arquitetura e hash.

Intervalos aceitam `^`, `~`, `=`, `>`, `>=`, `<`, `<=`, versões parciais, `*`/`x`/`X`, faixas com hífen separado por espaços, interseções por espaço e alternativas com `||`. Para aceitar um prerelease, a mesma cláusula precisa mencionar um prerelease com o mesmo `major.minor.patch`. Por exemplo, `>=1.2.3-rc.1 <2` pode incluir `1.2.3-rc.2`, mas exclui `1.3.0-rc.1`. [SemVer 2.0.0](https://semver.org/spec/v2.0.0.html) · [Regras de intervalo do npm](https://github.com/npm/node-semver#ranges)

O JLScript valida uma gramática estrita. Cláusulas vazias, prefixos `v`, componentes numéricos após um wildcard e prereleases sem os três componentes são rejeitados. `latest` funciona como intervalo para versões estáveis. O parser aceita até 256 bytes por versão e 4.096 por intervalo. Cada componente aceita até `9223372036854775807`. Se uma expansão exigir um limite acima desse valor, a expressão é rejeitada com um diagnóstico de versão.
