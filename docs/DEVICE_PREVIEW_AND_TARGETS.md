# Device Preview e targets

## Modelo

`#ui` mantém três conceitos separados: dispositivo (mobile, tablet, desktop, TV, carro ou web), plataforma (Windows, Android, iOS, Web ou Android TV) e orientação. O `UIRenderer` usa uma viewport lógica; quando ela não cabe na área de trabalho, a janela é escalada sem alterar as medidas do layout.

```jls
import [#ui, #style]
va app = ui.window()
app.name("Catalog")
app.device("mobile", system="windows", width=390, height=844)
app.orientation("portrait")
app.ui({ main { h1("Catalog") } })
app.open()
```

Aliases PT: `nome`, `dispositivo`, `sistema`, `largura`, `altura`, `orientacao`, `informacoes`.

## CLI

```text
jls preview app.jls --device mobile --platform windows
jls targets
jls doctor windows
jls build --target windows --release
jls clean
jls clean --all
```

`--watch` é recusado explicitamente enquanto a recriação segura da janela não estiver implementada.

## Projeto e pacote Windows

`jls create app MinhaApp` cria `jls.project`, `app.jls`, `assets/`, README, licença e `.gitignore`. O build Windows copia o runtime real, a entrada e os assets para `dist/windows/<nome>/`; o executável empacotado lê `jls.app` e inicia o source sem depender de um `jls.exe` global.

## Estado dos targets

- Windows: funcional e validado por teste que inicia o executável empacotado.
- Web: planejado; o `WebRenderer` ainda não existe.
- Android/Android TV: detecção real de JDK, SDK, NDK, Gradle e ADB; backend e geração de APK/AAB ainda planejados.
- iOS/macOS/Linux: planejados e não anunciados como prontos.

Essa separação fica em `src/tooling/build/`: `ProjectManifest` lê configuração, `ToolchainManager` detecta dependências e `BuildManager` produz artefatos somente para backends realmente implementados.
