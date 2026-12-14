# Contratos de funcoes nativas

Contratos ficam em `src/runtime/core/function_spec.hpp/.cpp`; sao registrados na entrada existente `Module::definirNativo(FunctionSpec, callback)`. O Interpreter continua chamando Module normalmente. Funcoes ainda nao migradas usam os registros antigos e os helpers `ModuleUtils`, cuja validacao basica tambem converge para `NativeValidation`.

`FunctionSpec` declara nome, aliases, parametros, idiomas, documentacao e retorno. `ParameterSpec` declara nome/aliases, posicao opcional (ordem da assinatura), tipos aceitos (vazio significa ANY), obrigatoriedade, default, limites e valores permitidos. `ReturnSpec` declara tipos e documentacao. Defaults e definicoes invalidos sao rejeitados no registro; tipos/quantidade/nomeados sao validados antes de chamar o backend; retorno e conferido depois. Nenhuma conversao implicita de tipos e feita.

Aliases compartilham a mesma entrada, callback e contrato. Por exemplo `json.parsear/parse`, `json.stringificar/stringify`, `api.servidor/server/criarApi/criarServidor/criar/create` e `file.ler/read`.

```jls
import [#json, #file, #api]
file.write("dados.txt", "conteudo real")
mostrar(file.read("dados.txt"))
mostrar(file.ler({caminho: "dados.txt", codificacao: "utf-8"}))
mostrar(json.parse(text: json.stringify(value: {ativo: true})).ativo)
va servidor = api.server({host: "127.0.0.1", port: 3000})
```

`file.read` aceita caminho STRING ou OBJECT com `path/caminho` e `encoding/codificacao` (somente `utf-8/utf8` nesta fatia). O formato simples anterior permanece. A leitura atual continua retornando STRING; dados binarios explicitos pertencem a fase BYTES, ainda pendente.

`api.server` aceita NUMBER ou OBJECT com `host` e `port/porta`; sem argumento usa porta 3000 e loopback. Porta deve ser numero inteiro de 1 a 65535. Tipos incorretos, nomes desconhecidos e configuracoes duplicadas sao rejeitados. Outras opcoes como `workers` ainda nao possuem contrato nesta fatia e sao rejeitadas, em vez de ignoradas.

Erros migrados usam `JLRuntimeError` e o codigo existente JL013 para argumentos. O CLI preserva categoria sem procurar texto no what(). Erros legados ainda passam pela classificacao de compatibilidade; a migracao completa e tratamento try/catch/finally fazem parte da fase 2.

Evidencias: `tests_oficioal/unit/function_spec_test.cpp`, `tests_oficioal/integration/run_function_specs.ps1` e programas `tests_oficioal/e2e/runtime/function_spec*.jls`. Status atual da execucao: consultar `ENGINEERING_PROGRESS.md`.
