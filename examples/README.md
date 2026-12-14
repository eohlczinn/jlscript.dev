# JLScript — Exemplos e projetos

Aprenda a linguagem criando programas úteis: calculadora, orçamento, estoque, tarefas, agenda, relatórios, API HTTP, CLI e interfaces desktop/web.

> Os exemplos novos foram escritos a partir da sintaxe e APIs presentes no pacote original. A execução no runtime JLScript ainda precisa ser validada. Os exemplos anteriores foram preservados como referência, salvo artefatos gerados, cache e ajustes de dados pessoais.

## Começar em 5 minutos

Instale a versão do JLScript correspondente ao código e abra o PowerShell na raiz do repositório que contém `examples/`.

```powershell
Get-Command jls
jls --version
jls --help
jls check examples/basics/01-ola.jls
jls run examples/basics/01-ola.jls
```

Para iniciar o terminal interativo, use `jls` (ou `jls repl` se anunciado pela instalação). Dentro dele, digite `.help` e depois `mostrar(10 + 20)`. O prompt do shell não deve ser copiado como parte do comando.

## Aprender por projetos

| Projeto | O que você aprende |
|---|---|
| [01 · Calculadora](projetos/01-calculadora/README.md) | Entrada, funções e condições |
| [02 · Orçamento](projetos/02-orcamento/README.md) | Listas, objetos e somatórios |
| [03 · Estoque](projetos/03-estoque/README.md) | Busca, filtros e arquivos |
| [04 · Tarefas](projetos/04-tarefas/README.md) | Persistência JSON e menus |
| [05 · Agenda](projetos/05-agenda/README.md) | Cadastro e busca persistente |
| [06 · Vendas](projetos/06-relatorio-vendas/README.md) | CSV, validação e relatórios |
| [07 · Notas](projetos/07-notas/README.md) | Médias e classificação |
| [08 · API HTTP](projetos/08-api-produtos/README.md) | Servidor, rotas, cliente |
| [09 · Tarefas UI](projetos/09-tarefas-ui/README.md) | UI V3, eventos e estilos |
| [10 · Conversor CLI](projetos/10-cli-ferramentas/README.md) | Subcomandos e argumentos |
| [11 · Painel web](projetos/11-painel-web/README.md) | Interface e exportação WASM |

[Catálogo completo](projetos/README.md) · [Catálogo JSON para integração com o site](projetos/catalogo.json)

## Terminal JLScript

- [Comandos da CLI](terminal/COMANDOS.md): ajuda, execução, análise, build, distribuição e ferramentas.
- [JLShell interativo](terminal/JLSHELL.md): sessão, ajuda contextual, atalhos e código.
- [Fluxos de trabalho](terminal/FLUXOS.md): da edição ao build/preview.
- [Validação e diagnóstico](terminal/VALIDACAO.md): script PowerShell para capturar a ajuda da sua versão e verificar os projetos.

## Exemplos por recurso

| Pasta | Conteúdo | Observação |
|---|---|---|
| [`basics/`](basics/) | Sintaxe, variáveis, funções, pipeline, entrada | Comece por `01-ola.jls` |
| [`collections/`](collections/) e [`collections-v2/`](collections-v2/) | Listas, objetos, aliases | Versão do runtime importa |
| [`strings/`](strings/) | Manipulação de texto | Sem rede |
| [`files/`](files/) | Leitura, escrita, cópia | Execute em diretório de teste |
| [`calc/`](calc/) | Expressões, álgebra, estatística e outros | Requer versão com `#calc` |
| [`api/`](api/) | HTTP local, GET, POST, async | Inicie `native_server.jls` antes dos clientes |
| [`libraries/`](libraries/) | JSON, CLI e integrações | Rede e dispositivos podem exigir dependências |
| [`languages/`](languages/) | MiniLang e Language Development Kit | Veja o README local |
| [`ui/`](ui/) e [`ui-v3/`](ui-v3/) | UI, eventos, estilo e interfaces 3D | WebView2 ou backend compatível |
| [`web-engine/`](web-engine/) e [`sync-v2/`](sync-v2/) | Web Engine e sincronização | Alguns exemplos exigem ponte/backend |
| [`ai/`](ai/) | Chat e treinamento neural CPU | Consulte requisitos de cada app |
| [`universal-build/`](universal-build/) | Modelos de configuração de build | Não são projetos completos isoladamente |

## Segurança e publicação

Não envie `.jls-cache`, sessões WhatsApp, tokens, `.env`, executáveis, artefatos `dist` ou dados locais. O arquivo `.gitignore` ajuda a prevenir isso, mas não remove arquivos já rastreados. Os exemplos de WhatsApp devem ser usados somente com contatos autorizados; o exemplo de link agora solicita o número em vez de incluir um telefone fixo. A senha literal do exemplo básico serve apenas para demonstração de condição, nunca para autenticação real.

A documentação anterior menciona `official_examples_parse`, que verifica sintaxe quando disponível no checkout do compilador. Este pacote não inclui essa suíte ou o binário `jls`.
