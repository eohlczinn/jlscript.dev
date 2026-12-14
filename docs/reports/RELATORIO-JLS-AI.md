# Revisão JLS AI
Base: JLS_AI(2).zip. Versão interna preservada: 3.2.0.
Alteração: providers/http_chat.py retém o socket original, sem dup(), que não é suportado por SSLSocket. O watcher usa shutdown; o leitor fecha a resposta. Mantidos os limites e a validação TLS.
Incluído test_jls_ai_transport.py, com limite de cancelamento de 1,5 s inalterado.
Validação local Linux: três testes HTTP, validação de dados (171 exemplos, 41 entradas de conhecimento, 8 linguagens, 4 documentos), compilação Python e sintaxe JS do Studio. Testes HTTPS locais com certificado temporário confiado apenas pelo cliente de teste.
Excluídos .env, backups e caches. Preserve seu .env local; não substitua a pasta por exclusão. Não inclui modelos ou executáveis externos. Não foi testada inferência real, DPAPI, VS Code ou cancelamento Windows. Não foi feita auditoria integral de segurança dos demais módulos.
