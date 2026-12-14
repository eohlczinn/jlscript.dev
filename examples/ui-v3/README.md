# JLScript UI V3 — exemplos

Execute `jls run examples/ui-v3/<arquivo>.jls` com a versão atual do runtime.
Estes exemplos selecionam `app.motor("web")` explicitamente e exigem WebView2 no Windows.

- `login.jls`: campos, validação local e submit; não simula autenticação de servidor.
- `dashboard.jls`: métricas demonstrativas, progress e atualização local.
- `formulario.jls`: inputs, textarea e envio de formulário ao callback JLScript.
- `menu_lateral.jls`: sidebar e navegação com alterações de texto.
- `cards_responsivos.jls`: CSS Grid auto-fit e limites de tamanho.
- `animacoes.jls`: keyframes, hover, transform, transition e movimento reduzido.
- `eventos_estado.jls`: input, checked, disabled, contador e fechamento por callback.

As janelas não fazem solicitações externas e não gravam credenciais.
As propriedades e callbacks permanecem JLScript; HTML/CSS são detalhes internos do renderer.
