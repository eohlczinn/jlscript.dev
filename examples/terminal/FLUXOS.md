# Fluxos de desenvolvimento

# # 1. Escrever, verificar e executar

Partindo da raiz que contém `examples/`:

```powershell
cd examples/projetos/02-orcamento
jls check app.jls
jls run app.jls
```

Edite `app.jls` no VS Code e execute novamente. Use `jls check app.jls --format json` para investigar diagnósticos de modo estruturado.

# # 2. Inspecionar a linguagem

```powershell
jls check app.jls --tokens
jls check app.jls --ast
```

Tokens são unidades léxicas; AST é a estrutura reconhecida pelo parser. Essas etapas ajudam a separar erros sintáticos de erros de execução.

# # 3. Bytecode e build nativo

Em uma pasta descartável, copie um exemplo simples como `basics/01-ola.jls` para `app.jls`. Consulte a ajuda do compilador e os alvos:

```powershell
jls targets
jls compile app.jls
jls build app.jls --target windows
```

O terminal informa os arquivos criados. Use `jls verify-bytecode` com o caminho `.jlb` anunciado. Não presuma nomes de pastas ou executáveis. Teste a saída nativa e compare com `jls run app.jls`. Um alvo marcado como Planned/Missing não deve ser tratado como disponível.

# # 4. Exportar interface web

Siga [painel web](../projetos/11-painel-web/README.md). O processo normalmente envolve gerar `dist`, servir o conteúdo com `preview` e testar os eventos no navegador. A toolchain e os recursos de UI precisam estar disponíveis. Não confunda o preview local com hospedagem de produção.

# # 5. API e cliente

Siga [API de produtos](../projetos/08-api-produtos/README.md). Mantenha o servidor ativo em um terminal e o cliente em outro. A API escuta apenas no loopback e não tem autenticação; não exponha a porta externamente.

# # 6. Publicação

Confira o conteúdo do commit com `git diff --cached --stat`. Não versionar arquivos de execução, dados pessoais, cache, sessões, credenciais ou binários. Os comandos Git são executados no repositório de destino, não no shell da linguagem.
