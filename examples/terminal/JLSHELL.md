# JLShell — terminal interativo do JLScript

O terminal interativo permite escrever código JLScript diretamente, consultar ajuda e usar ferramentas de desenvolvimento. O objetivo da arquitetura é centralizar o terminal em `jls`, sem depender de um segundo executável `jlshell.exe`.

# # Abrir uma sessão

No PowerShell:

```powershell
jls
```

Caso a sua versão anuncie a rota `repl`, também é possível consultar `jls repl --help` e usar `jls repl` conforme a ajuda. Não instale outro terminal para seguir este guia.

Dentro do JLShell, digite uma linha por vez:

```jls
va preco = 80
va quantidade = 3
mostrar(preco * quantidade)
```

Resultado esperado: `240`. As variáveis pertencem à sessão; não são automaticamente gravadas em um arquivo `.jls`.

# # Comandos de sessão

A ajuda do roteador e o banner do terminal de dezembro documentam estas entradas. A lista completa e as opções dependem do binário instalado.

| Entrada no JLShell | O que faz |
|---|---|
| `.help` | Lista comandos organizados em categorias. |
| `.help <comando>` | Mostra descrição, uso e opções do comando solicitado. Substitua o marcador pelo nome real. |
| `.help <categoria>` | Mostra as entradas da categoria, quando registrada. |
| `.ai` | Entrada para JLS AI; consulte `.help ai` para os subcomandos disponíveis. |
| `.system help` | Consulta os recursos do sistema expostos pelo shell. |
| `.editor` | Entrada de edição multilinha mencionada na ajuda anterior; confira `.help editor` antes de usar. |

Outras entradas (execução de arquivos, navegação, projetos, variáveis, temas, histórico, configuração e sistema) podem existir na versão instalada. Não deduza nomes como `.project criar` a partir de imagens promocionais: copie os nomes e argumentos da própria `.help`. Para executar arquivos de forma independente da sessão, use `jls run caminho.jls` no PowerShell.

# # Atalhos documentados no terminal anterior

| Tecla | Ação |
|---|---|
| Setas, Home, End, Delete | Navegação e edição de entrada |
| Ctrl + setas | Navegação por palavras |
| Tab / Ctrl + Espaço | Completar comandos ou código |
| Ctrl + R | Pesquisar histórico |
| Ctrl + L | Limpar visualização |
| Ctrl + C | Cancelar entrada ou interromper processo |
| Ctrl + D / Ctrl + Z | Sair ou executar conteúdo do editor multilinha, conforme contexto |

Os atalhos dependem do host e da versão; a ajuda local tem precedência. `Ctrl+C` pode encerrar um servidor ou preview em execução.

# # Exercício: testar uma regra de negócio

Dentro do shell:

```jls
va vendas = [100, 200, 50]
mostrar(vendas.reduzir(func(total, valor) { retorne total + valor }, 0))
```

Resultado esperado: `350`. Use esse fluxo para testar expressões antes de salvar o programa num arquivo. O projeto [relatório de vendas](../projetos/06-relatorio-vendas/README.md) transforma essa ideia em leitura CSV e relatório em disco.

# # PowerShell x JLShell

`cd`, `Get-ChildItem`, `Get-Command`, `git` e `Invoke-RestMethod` nos tutoriais são comandos do sistema/PowerShell, não comandos garantidos do JLShell. Os comandos prefixados com `jls` são da CLI externa. As entradas com ponto são comandos da sessão interativa quando registrados. Não misture os três ambientes sem consultar a ajuda.
