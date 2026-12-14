# Painel web de orçamento

**Nível:** Avançado

Interface declarativa de orçamento com dados da sessão, cálculo de saldo e atualização por clique. Exemplo voltado ao fluxo de exportação WASM.

## Executar

No PowerShell, partindo da pasta `examples`:

```powershell
cd .\projetos\11-painel-web
```

```powershell
jls check app.jls
jls dist app.jls --target wasm
jls preview --wasm --port 8084
```

Abra `http://127.0.0.1:8084` se esse endereço for confirmado no terminal. Pare com Ctrl+C. Antes de refazer a exportação, confira e renomeie uma pasta `dist` existente para preservar a versão anterior.

`check` analisa o código sem executar; `run` executa o aplicativo. Use um `jls` atualizado no PATH.

## Como o projeto funciona

`dist --target wasm` solicita exportação web. O preview serve os artefatos localmente. É um painel de demonstração com despesa fixa por clique, não um sistema contábil persistente. Requer toolchain WASM e runtime compatível.

## Roteiro de teste manual

Abra o endereço exibido pelo preview. Clique duas vezes em registrar: despesas R$ 100, saldo R$ 1900. Reinicie: saldo R$ 2000.

As saídas são resultados esperados pela lógica, não logs de uma execução comprovada neste pacote. Veja [validação](../../terminal/VALIDACAO.md).
