# Agenda de contatos local

**Nível:** Intermediário

Cadastra e busca contatos fictícios em um JSON persistente. Não envia mensagens nem usa rede.

## Executar

No PowerShell, partindo da pasta `examples`:

```powershell
cd .\projetos\05-agenda
```

```powershell
jls check app.jls
jls run app.jls
```

`check` analisa o código sem executar; `run` executa o aplicativo. Use um `jls` atualizado no PATH.

## Como o projeto funciona

A agenda usa JSON e pesquisa parcial sem diferença entre maiúsculas e minúsculas. A checagem do email é básica, não verifica existência. Use dados fictícios; o arquivo não é criptografado.

## Roteiro de teste manual

Cadastre `Ana` e `ana@example.com`, depois execute novamente e busque `ana`. O registro deve aparecer. Teste nome vazio e email sem @.

As saídas são resultados esperados pela lógica, não logs de uma execução comprovada neste pacote. Veja [validação](../../terminal/VALIDACAO.md).
