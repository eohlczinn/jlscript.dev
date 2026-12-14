# Ownership e lifetime — auditoria fase 4

Fonte: `D:/JLScripter/src`, 03/10/2026. Esta fase geral e PARTIAL.

## Modelo confirmado

| Tipo | Criacao | Owner atual | Destruicao / risco |
| --- | --- | --- | --- |
| AST | Parser unique_ptr; Interpreter adota | Interpreter::astNodes | ultimo membro destruido; callbacks devem parar antes |
| Scope de chamada/bloco | automatico na pilha | chamada/bloco | closures capturam mapas de bindings compartilhados |
| Binding | Scope::definir cria shared_ptr<Value> | Scope e suas capturas | compartilhamento preserva atribuicoes; pode formar ciclo |
| Function | Interpreter cria; Value::fromFunction retém | shared_ptr<Function> | closureRetida e Scope podem referenciar a propria Function |
| Object/List/Module | factories e Interpreter usam new | nenhum owner geral definido | fromObject/fromLista/fromModule sao referencias cruas; vazamentos pendentes |
| NativeObject | make_shared | Value.nativo e registradores especificos | RAII real de SQLite, audio, sockets, tasks; pode ser retido por closure |
| BYTES | Value::fromBytes | shared_ptr<ByteBuffer> imutavel | ultima referencia libera; nenhum ciclo de volta ao runtime |
| stb decode | stbi_load | unique_ptr com stbi_image_free | libera mesmo em erro da copia de pixels |

Caso emprestado real: `StyleObject::paraJson` usa `Object object` automatico e `Value::fromObject(&object)`. Adotar indiscriminadamente todos os ponteiros em fromObject destruiria objeto da pilha. AndroidDevice tambem tem `delete erros` quando o objeto temporario nao e retornado. APIs de ownership precisam separar emprestado de gerenciado explicitamente.

## Primeira correcao: closures no shutdown

Um ciclo real e: `Function -> closureRetida -> binding shared_ptr<Value> -> Function`. O registro de capturas em Scope contem somente weak_ptr, por runtime raiz, com limpeza periodica de entradas expiradas; nao e dono dos escopos nem coletor global.

`Interpreter::~Interpreter` primeiro para/join os servidores, cancela timers e so depois chama `global.encerrar()`, mantendo AST vivo. Handles diretos da raiz sao liberados/joined antes de limpar bindings das capturas. O encerramento esvazia mapas compartilhados de capturas sobreviventes para romper ciclos. Nao desativa closures nem altera seus valores enquanto o programa roda. Chamadas de encerramento sao idempotentes; nao e operacao publica JLScript nem safe point de GC.

Isso libera Functions/Scopes/NativeObjects/Bytes retidos por esses ciclos no encerramento. **Nao libera Object/List/Module crus**, nao coleta continuamente ciclos durante um servidor longo e nao torna Interpreter thread-safe. Registry usa mutex apenas para metadados, nao para executar a linguagem. Chamadas externas que tentem usar Function depois de destruir seu Interpreter ja nao tinham lifetime valido e nao passam a ser suportadas.

Testes: `scope_lifetime_test.cpp` usa weak_ptr e contadores reais de destruicao, 10000 ciclos aninhados, reatribuicao visivel, recurso NativeObject e buffer BYTES; depois de encerrar devem expirar exatamente uma vez. `.jls` E2E usa contador lexicamente mutavel, 2000 closures ciclicas e closure retendo uma conexao SQLite real. Build/test ainda devem confirmar a fatia antes de marcar READY.

## RuntimeHeap: proxima integracao, nao classe vazia

Direcao recomendada apos estabilizar os safe points/transferencia de isolates: heap por runtime, ownership explicito de Object/List/Module e rastreamento de raizes/arestas; referencias entre objetos nao devem tornar o heap dono de si proprio. Nao foi adicionado um RuntimeHeap sem uso nem uma troca generalizada para shared_ptr.

Antes de integrar, requisitos obrigatorios:

- explicitar API gerenciada versus emprestada e migrar cada factory;
- capturar/transferir resultados de isolates sem apontar para heap destruido;
- parar produtores de callbacks antes de coletar; nao criar GC concorrente sobre Scope sem sincronizacao;
- preservar ciclos validos e closures mutaveis; nao rejeitar recursos para contornar coleta;
- testar roots temporarias durante avaliacao, nested list/object, erro parcial de factories, modulos capturando callbacks e servidores prolongados;
- escolher politica de coleta em safe points e instrumentar alocacoes/destruicoes; shutdown-only nao basta para servidor longo.

A auditoria e a correcao localizada de closures nao concluem esses itens nem autorizam status READY global de memoria.
