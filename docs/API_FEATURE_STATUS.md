# Status da biblioteca `#api`

Esta matriz descreve somente comportamento comprovado no runtime e na rede real.

| Recurso | Estado inicial da auditoria | Evidencia exigida para READY |
|---|---|---|
| JSON automatico no request | READY | E2E `POST /json`, parser oficial e erros 400/415 |
| HEAD | READY | E2E fallback GET, body vazio e Content-Length preservado |
| OPTIONS | READY | E2E com Allow calculado |
| 404/405 | READY | E2E para caminho ausente e método incorreto em rota dinamica |
| CORS/preflight | READY | E2E OPTIONS com origin, methods, headers, credentials e max-age |
| Middleware | READY | E2E global, middleware de rota, next e interrupcao 401 |
| Keep-Alive | READY | dois requests reais na mesma conexao TCP |
| Chunked request | READY | chunks reais, chunk invalido e rejeicao CL+TE |
| Concorrencia | READY | cliente lento + cliente rapido e doze requests simultaneos |
| Multipart/upload | READY | campo, arquivo e filename com traversal por socket real |
| Streaming | READY | response chunked com tres escritas reais e arquivo em blocos |
| LAN configuravel | READY | bind configuravel; default loopback; interfaces reais exibidas |

Evidência principal: `tests_oficioal/helpers/run_http_api_professional_test.ps1`, executado contra o binário `jls.exe` e o servidor JLScript em `tests_oficioal/modules/api/http_api_professional_server.jls`.
