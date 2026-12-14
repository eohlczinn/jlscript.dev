# API HTTP de catálogo

**Nível:** Avançado

Servidor HTTP local com consulta de catálogo e cálculo de pedido por POST. Inclui cliente JLScript e testes PowerShell.

## Executar

No PowerShell, partindo da pasta `examples`:

```powershell
cd .\projetos\08-api-produtos
```

Terminal A:

```powershell
jls check app.jls
jls run app.jls
```

Terminal B, na mesma pasta:

```powershell
jls run cliente.jls
Invoke-RestMethod http://127.0.0.1:8787/produtos
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8787/pedido -ContentType 'application/json' -Body '{"produto":2,"quantidade":3}'
```

`Invoke-RestMethod` é do PowerShell, não do JLShell. A porta 8787 precisa estar livre.

`check` analisa o código sem executar; `run` executa o aplicativo. Use um `jls` atualizado no PATH.

## Como o projeto funciona

`api.server` cria um servidor local; `app.get` e `app.post` registram rotas; `req.json` recebe o corpo, `res.status` define o status e `res.json` devolve os dados. `cliente.jls` usa `aguarda` e `pegar`. É um protótipo local: pedidos não persistem, não há autenticação, validação completa de JSON nem processamento de pagamentos.

## Roteiro de teste manual

GET retorna dois produtos; POST com produto 2 e quantidade 3 retorna status 201 e total 150. Produto 99 deve retornar 400. Pare o servidor com Ctrl+C.

As saídas são resultados esperados pela lógica, não logs de uma execução comprovada neste pacote. Veja [validação](../../terminal/VALIDACAO.md).
