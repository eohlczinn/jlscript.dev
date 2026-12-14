# Pré-verificação de compatibilidade — Fase 1

Ferramenta de desenvolvimento, não um novo subcomando do runtime nem um novo parser. Requer Python 3.10+ e o executável oficial JLScript do checkout:

~~~powershell
python -B tools/check_compatibility.py caminho/do/app.jls --target wasm --jls build/jls.exe --json
~~~

Use --target com uma das chaves da [matriz oficial de compatibilidade](phase-1-backend-capabilities.json). Em outra configuração, aponte --jls para o executável oficial conhecido. Se omitido, a ferramenta procura build/jls.exe no checkout Windows ou build/jls em POSIX; não procura um executável no diretório do programa.

O preflight chama exclusivamente jls inspect com --ast e --tokens. O programa do usuário não é executado nem compilado. Os nós do AST comprovam as construções; tokens do lexer oficial localizam as ocorrências sem confundir strings, comentários ou deslocamentos <<< e >>> com pipeline >> e extração <<. São reportados ainda limites de capacidade comprovados para try/throw/await e imports com namespace. As classificações por alvo vêm da matriz, não de uma segunda tabela no preflight.

- Saída 1: ao menos uma incompatibilidade confirmada no recorte inspecionado.
- Saída 2: arquivo ou configuração inválida, falha de inspeção ou diagnósticos do Inspector, sem incompatibilidade confirmada no recorte.
- Saída 0: sem incompatibilidade confirmada; **resultado inconclusivo**, não confirmação de que o programa compila. Estados parciais e não verificados podem aparecer como informação.
- No JSON, findings contém recurso, construção, estado, motivo, alvos documentados como alternativas para aquele recurso e IDs de evidência. inspectorDiagnostics preserva os códigos oficiais já retornados pelo Inspector, sem os reclassificar. A saída não usa códigos JL novos.
- No JSON, a posição usa linhas de base 1. columnByte preserva a coluna UTF-8 em bytes do Inspector v1; column representa a coluna em pontos de código somente quando o prefixo pôde ser decodificado. startByte e endByte são offsets de base 0 com fim exclusivo, expostos quando alinhados com os bytes do arquivo. position é null quando não há âncora inequívoca. Não converter coluna em bytes diretamente em posição UTF-16 de editor.

DIST estático pode avaliar código-fonte durante a exportação. A indisponibilidade de execução dinâmica **após** gerar um site estático não significa que o código de inicialização, incluindo tratamento de exceções, deva ser bloqueado antes da exportação. Essa diferença é preservada pela verificação.

**Não coberto nesta rodada:** arquivos além do .jls selecionado e manifestos JLB, resolução de receptores dinâmicos e métodos, eventos e atributos UI/Style sem posições estruturais, Native Bridge, host, permissões, diagnósticos de linker e garantia de paridade entre backends. Nenhum resultado deste utilitário aprova a Fase 1 ou substitui testes do alvo real.

Regressões, com executável de validação existente:

~~~powershell
$env:JLS_TEST_EXE = (Resolve-Path 'artifacts/fase1-20261211-214244/validation/jls.exe').Path
python -B tests_oficioal/integration/runtime/test_compatibility_preflight.py
~~~
