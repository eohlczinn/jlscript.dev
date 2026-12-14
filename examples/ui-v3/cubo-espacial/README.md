# Cubo espacial

Este exemplo JLScript posiciona seis faces separadas no espaço e gira o conjunto com um botão. O WASM executa a lógica; o Chrome compõe as faces com CSS 3D. Não é um motor geral de malhas, iluminação ou física.

Para gerar, execute `jls dist app.jls --target wasm` nesta pasta com um candidato que tenha o suporte a `transformStyle` e `backfaceVisibility`. Use o comando de preview do JLScript para abrir o resultado. O teste no Chrome conferiu as seis posições e a troca de face visível sem remontar o cubo.
