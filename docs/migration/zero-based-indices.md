# Migracao para indices base zero

A correcao do nucleo de 12/11/2026 padroniza listas e texto em base zero.
**Esta mudanca afeta programas antigos que usavam base um**, mesmo mantendo
a versao de trabalho 3.2.0. Ela deve acompanhar a distribuicao do runtime.
Nao existe um modo ambiguo no qual 0 e 1 significam a mesma posicao.

| Operacao | Antes | Agora |
| --- | --- | --- |
| Primeiro / segundo elemento | `a[1]` / `a[2]` | `a[0]` / `a[1]` |
| Primeiro por metodo | `a.pegar(1)` | `a.pegar(0)` |
| Ultimo elemento | `a[a.tamanho()]` | `a[a.tamanho()-1]` |
| Inserir ao final | `a.inserir(a.tamanho()+1,v)` | `a.inserir(a.tamanho(),v)` |
| Copiar toda a sequencia | `a.fatiar(1,a.tamanho()+1)` | `a.fatiar(0,a.tamanho())` |
| Busca que encontra o primeiro | `1` | `0` |
| Busca sem resultado | `-1` | `-1` |
| Callback de lista `(valor,indice,lista)` | indices `1..N` | indices `0..N-1` |

## Procedimento

1. Preserve uma copia dos programas e de seus resultados esperados.
2. Revise colchetes e `pegar/get`, `definir/set`, `inserir/insert`,
   `removerEm/removeAt`, `retirar/pop`, `trocar/swap`, `fatiar/slice`,
   `substring`, `preencher/fill`, `caractere/charAt` e `codigo/charCodeAt`.
3. Posicoes antigas positivas diminuem em um. O antigo alias 0 continua 0.
   Nao diminua tamanhos, quantidades, valores de elementos nem chaves de objetos.
4. Revise comparacoes com `indiceDe/indexOf`, `ultimoIndiceDe/lastIndexOf`,
   `indice/index` e `encontrarIndice/findIndex`. Teste `>=0` para encontrado;
   um resultado 0 nao deve ser interpretado como ausencia.
5. Callbacks agora recebem base zero. Para exibir numero de linha/posicao ao
   usuario, some 1 somente na apresentacao. Para indexar outra lista, use o
   indice diretamente. O reduce sem acumulador inicial comeca no indice 1.
6. Execute os testes do programa com o novo runtime antes de distribui-lo.

Nao execute uma substituicao global de numeros ou colchetes. Dados retornados
por database, JSON, arquivos e outros modulos sao listas nativas e seguem a mesma
regra; os numeros de linha/coluna em diagnosticos continuam comecando em 1.
Buffers BYTES ja eram base zero e nao mudaram. Caminhos de objetos continuam
compostos por nomes de propriedades, sem indexacao de listas por ponto.

```jls
va lista=[10,20,30]
mostrar(lista.pegar(0)) // 10
mostrar(lista.pegar(1)) // 20
mostrar(lista.pegar(2)) // 30
mostrar(lista.fatiar(0,lista.tamanho())) // todos os elementos
```

Texto conta pontos de codigo Unicode, nao bytes ou caracteres visiveis. `"😀"`
tem 4 bytes UTF-8 e 1 ponto de codigo; `"é"` tem 2 pontos de codigo e pode ser
desenhado como um caractere. Familias com ZWJ tambem ocupam varios pontos de
codigo. A migracao altera a base, mantendo essas unidades e o fim exclusivo.

Os testes/exemplos oficiais afetados foram migrados individualmente com assercoes
preservadas. Rascunhos e programas particulares fora dessas suites nao foram
alterados automaticamente. Versoes antigas de bytecode/source tambem precisam
de revisao/recompilacao quando contiverem posicoes base um.
