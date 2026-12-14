# Excecoes no Interpreter JLScript

```jls
import #json
try {
    json.parse(42)
} catch (error) {
    mostrar(error.code)
    mostrar(error.function)
    mostrar(error.expected)
} finally {
    mostrar("Terminou")
}
```

Equivalentes PT: `tente { ... } capture (erro) { ... } finalmente { ... }`. Uma estrutura inteira deve usar o mesmo idioma, como os if/se existentes. E necessario catch/capture ou finally/finalmente; o bloco catch recebe um objeto real em escopo local.

Campos PT/EN compartilhados: code/codigo, message/mensagem, category/categoria, function/funcao, parameter/parametro, expected/esperado, received/recebido, value/valor, hint/dica e cause/causa. `value/valor` e uma representacao limitada e segura, nao uma serializacao recursiva do argumento.

Excecoes nativas migradas preservam `JLRuntimeError` e o codigo sem heuristicas textuais. Erros legados continuam capturaveis, com categoria `legacy` e diagnostico de compatibilidade. A migracao completa de todos os throws permanece PARTIAL.

finally/finalmente executa no sucesso, no erro e em retorne/break/continue. Controle de fluxo nao e capturado como erro. Erro ou retorno de finally substitui o anterior. Erros nao capturados continuam produzindo stderr e exit code de falha pelo CLI.

As seis palavras novas tornam-se reservadas no lexer. A AST permanece owned pelo Parser/Interpreter; o recurso nao muda ownership de Object/List/Module. A compilacao C++ ainda rejeita comandos nao suportados. O emissor .jlb rejeita TRY explicitamente: este recurso e do Interpreter, nao da VM experimental LanguageKit nem de uma VM oficial inexistente.

Evidencias: `tests_oficioal/unit/exception_parser_test.cpp`, `tests_oficioal/integration/run_exceptions.ps1`, `.jls` em `tests_oficioal/e2e/runtime/exception*.jls` e teste de sintaxe da extensao `exception-language.test.js`. Resultados e status em `ENGINEERING_PROGRESS.md`.
