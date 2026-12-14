# Referência de comandos da CLI JLScript

Os comandos abaixo são executados no PowerShell, CMD ou outro terminal do sistema. `jls` é o executável principal. O JLShell interativo é documentado [aqui](JLSHELL.md).

**Escopo:** `run`, `dist`, `preview` e `language` constam dos exemplos originais; as rotas de CLI adicionais constam de um README técnico anterior do JLScript. As opções de `check`, `build` e `compile` também se baseiam nos usos registrados em dezembro. A versão exata do executável atual não acompanha o ZIP. Onde a assinatura não está comprovada, mostramos como consultar a ajuda, e não uma sintaxe inventada. Não é um inventário certificado de todas as rotas da versão atual.

# # Ajuda e ambiente

| Comando | Para que serve |
|---|---|
| `jls` | Abre o terminal integrado nas versões que adotam a entrada interativa. |
| `jls --help` | Lista as rotas e opções gerais disponíveis. |
| `jls --version` | Exibe a versão do executável em uso. |
| `jls repl` | Abre o ambiente interativo nas versões que mantêm essa rota. |
| `jls doctor` | Diagnostica o ambiente, instalação e ferramentas disponíveis. |
| `jls targets` | Lista alvos reconhecidos e seu estado de disponibilidade. |
| `jls dev status` | Diagnostica o checkout de desenvolvimento; não é necessário para usuários comuns. |
| `jls config --help` | Consulta operações de configuração. |

# # Código e qualidade

| Comando | Para que serve |
|---|---|
| `jls run app.jls` | Executa um arquivo pelo runtime. |
| `jls check app.jls` | Analisa um arquivo sem executar seu programa. |
| `jls check . --deep` | Solicita análise profunda no diretório atual. Use uma pasta pequena e controlada. |
| `jls check app.jls --format json` | Solicita diagnóstico estruturado em JSON. |
| `jls check app.jls --tokens` | Solicita a visualização dos tokens, úteis para investigar o lexer. |
| `jls check app.jls --ast` | Solicita a árvore sintática abstrata do programa. |
| `jls check app.jls --backend interpreter` | Seleciona o backend do interpretador na análise. |
| `jls check app.jls --backend packaged` | Solicita análise para backend empacotado. |
| `jls check app.jls --backend native` | Solicita análise para backend nativo. |
| `jls check app.jls --target windows` | Solicita análise considerando o alvo Windows, se aceito pela instalação. |
| `jls fmt app.jls` | Formata o código; confira alterações antes do commit. |
| `jls lint app.jls` | Procura problemas por análise estática. |
| `jls fix app.jls` | Tenta aplicar correções suportadas; revise o diff. |
| `jls test --help` | Consulta o mecanismo de testes e seus argumentos antes de executá-lo. |

`--backend` seleciona o caminho de implementação; `--target` seleciona o destino da análise/compilação. Um `check` bem-sucedido não equivale a teste funcional nem garante suporte de todas as bibliotecas naquele backend.

# # Compilação, distribuição e preview

| Comando | Para que serve |
|---|---|
| `jls compile app.jls` | Solicita geração de bytecode `.jlb`. Confira o caminho de saída. |
| `jls verify-bytecode app.jlb` | Verifica o arquivo de bytecode, se essa rota estiver disponível. |
| `jls build app.jls --target windows` | Solicita build para Windows; requer toolchain e suporte do alvo. |
| `jls build --help` | Lista opções de build e perfis aceitos. |
| `jls dist app.jls --target wasm` | Exporta o aplicativo para artefatos web quando o backend WASM o suporta. |
| `jls dist . --target wasm` | Exporta a partir do diretório de projeto, quando há entrada reconhecida. |
| `jls preview --wasm --port 8084` | Serve os artefatos web localmente na porta solicitada. |
| `jls clean --help` | Consulta opções de limpeza antes de remover artefatos. |

`compile` gera bytecode; `build` produz artefatos para um alvo; `dist` prepara distribuição; `preview` permite inspecionar a distribuição local. Não são sinônimos. Não presuma que `jls run app.jlb` funciona: já foi registrado erro de manifesto ausente em um candidato anterior. Consulte `jls run --help` e valide o formato. A configuração `disc` existente em `universal-build/` é um exemplo de manifesto, não prova que todos os alvos estejam prontos.

# # Projetos, pacotes e manutenção

As rotas abaixo aparecem na referência técnica anterior. Consulte a ajuda específica antes de alterar o projeto, instalar pacotes ou atualizar o runtime.

| Comando para consultar | Finalidade da rota |
|---|---|
| `jls new --help` | Criar um projeto novo. |
| `jls init --help` | Inicializar um projeto na pasta de trabalho. |
| `jls install --help` | Instalar pacotes/dependências suportados. |
| `jls list --help` | Listar pacotes segundo a configuração da CLI. |
| `jls search --help` | Buscar pacotes no registro configurado. |
| `jls ai --help` | Consultar ferramentas de assistência por IA. |
| `jls selfhost --help` | Consultar operações relacionadas ao self-hosting da linguagem. |
| `jls update --help` | Consultar atualização suportada pela versão. |
| `jls self-update --help` | Consultar atualização do próprio executável. |

Não use comandos de instalação/atualização desconhecidos em um projeto importante sem revisar o que será modificado.

# # Desenvolvimento de linguagens

Execute dentro de `examples/languages/minilang/`:

| Comando | Para que serve |
|---|---|
| `jls run language.jls` | Executa a definição/configuração do exemplo MiniLang. |
| `jls language inspect MiniLang example.mini --tokens` | Inspeciona os tokens do exemplo. |
| `jls language doctor MiniLang` | Diagnostica o ambiente/definição da MiniLang. |
| `jls language run MiniLang example.mini` | Executa o programa MiniLang; resultado esperado: 30. |

# # Descobrir novos comandos

```powershell
jls --help
jls check --help
jls build --help
jls language --help
```

Se uma rota não aparecer ou retornar erro, não trate a ausência como falha do projeto: pode ser uma diferença de versão. Use [capturar ajuda](VALIDACAO.md) para atualizar a documentação com as rotas realmente anunciadas.
