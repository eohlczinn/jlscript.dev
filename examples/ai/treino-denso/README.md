# Treino neural em CPU com #ia

O exemplo aprende XOR com uma rede densa: duas entradas, oito neurônios tanh e uma saída linear. Executar em uma pasta de teste com o candidato nativo atualizado. A saída contém perdas calculadas com os pesos reais e o programa grava denso-pesos.json na pasta de trabalho.

ia.denso(entradas, ocultas, seed opcional) não carrega uma LLM. rede.treinar(dados, epocas, aprendizado, lote opcional) atualiza duas camadas por backpropagation e SGD. Sem lote, usa o dataset inteiro. A lista resultante contém a loss inicial e uma medição após cada época; avaliar usa metade do erro quadrático médio. Os registros são objetos com entrada (vetor numérico) e alvo (número). A validação do exemplo usa pontos distintos do treino.

O checkpoint JSON v1 é local, com dimensões e checksum SHA-256. O checksum detecta corrupção, não autentica quem criou o arquivo. Reabrir exige o mesmo tamanho de rede. O treino é limitado e síncrono no interpretador que o executa; para não bloquear a aplicação, a rede pode ser criada dentro de uma tarefa isolada, que só devolve dados transferíveis. Não há autograd genérico, AdamW, GPU ou treino/fine-tuning de LLM neste recorte.


O quinto argumento de treinar é um callback síncrono com um parâmetro de evento. Para usar o dataset inteiro e ainda receber eventos, passe null no argumento lote. O evento informa epoca, loss medida e progresso de 0 a 1. Retornar falso cancela o treino sem substituir os pesos anteriores.
