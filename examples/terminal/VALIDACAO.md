# Validação dos exemplos

# # Estado deste pacote

- Os projetos foram elaborados com base nos arquivos `.jls` originais e nas referências de comandos existentes.
- Os novos arquivos, caminhos, documentação e dados de exemplo passaram por inspeção de empacotamento. Não há runtime JLScript neste ambiente para executar os novos projetos.
- As saídas dos READMEs são expectativas de teste, não evidências de execução. O catálogo marca todos os projetos novos como `pendente-runtime`.
- Os exemplos antigos podem exigir versões específicas ou recursos ainda em desenvolvimento; foram preservados sem nova certificação.

# # Validar na sua instalação Windows

Na pasta `examples/`, execute:

```powershell
powershell -NoProfile -File .\terminal\validar-projetos.ps1
```

Para selecionar outro executável, caso tenha mais de um instalado:

```powershell
powershell -NoProfile -File .\terminal\validar-projetos.ps1 -Jls 'D:\JLScripter\build\jls.exe'
```

O script registra a versão, a ajuda geral e o resultado de `check` por arquivo. Ele não executa aplicações, servidores, UI, envio de mensagens ou builds. A pasta `jls-validation` não deve ser versionada sem revisão.

Capture também a ajuda dos comandos principais:

```powershell
powershell -NoProfile -File .\terminal\validar-projetos.ps1 -CapturarAjuda
```

Abra `jls-validation/resultado.csv` para identificar códigos de saída diferentes de zero. O script não declara compatibilidade só porque a sintaxe passou; faça os roteiros manuais descritos nos READMEs. Para obter a referência completa do shell, abra `jls` interativamente, execute `.help` e consulte os comandos por categoria. A captura automática do shell interativo não faz parte do script.

# # Problemas comuns

| Sintoma | Ação |
|---|---|
| `jls` não encontrado | Verifique instalação, PATH e `Get-Command jls`. |
| Comando ou opção desconhecida | Consulte `jls --help` e a ajuda específica. |
| Erro de método/biblioteca | Compare a versão e backend com o exemplo original; não substitua APIs por nomes inventados. |
| Porta ocupada | Encerre o processo anterior ou escolha porta livre, atualizando cliente e servidor juntos. |
| UI não abre | Confira backend, WebView2 e versão da UI. |
| Exportação recusa `dist` existente | Preserve ou renomeie o diretório antes de nova exportação. |
| JSON local inválido | Preserve o arquivo corrompido para análise; recrie os dados fictícios em uma pasta nova. |

Antes de publicar como exemplo oficial validado, execute `check`, testes manuais positivos/negativos e, quando aplicável, build e preview com a versão exata que será distribuída.
