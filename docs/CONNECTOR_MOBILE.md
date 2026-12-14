# Conector e mobile

## Arquitetura

```text
programa JLScript
    -> #connector
        -> Connection
            -> TcpConnection (socket TCP)
            -> AdbConnection (ADB por rede)
            -> UsbConnection (ADB por USB)
            -> BluetoothConnection (descoberta do sistema)
            -> #mobile
                -> MobileDevice
                    -> AndroidDevice
                    -> AdbAdapter
                        -> ExternalProcess
```

`Connection` é a fronteira reutilizável entre transporte e consumidor. Ela mantém tipo, estado, endereço, porta, identificador, timeout, último erro e capacidades. `TcpConnection` não conhece Android; `AdbConnection` encapsula a sessão ADB. `#mobile.connect()` apenas consome uma conexão existente.

`ExternalProcess` inicia o executável diretamente com uma lista de argumentos, captura saída, erro e código de saída, e encerra no timeout. Não usa shell para executar ADB e não concatena entrada do programa em comandos.

## ADB

O adaptador procura `adb.exe` no Windows ou `adb` no Linux nesta ordem:

1. `JLS_ADB_PATH`;
2. `ANDROID_SDK_ROOT` ou `ANDROID_HOME` em `platform-tools`;
3. `PATH`.

No Windows, também é reconhecida automaticamente a instalação oficial feita pelo WinGet (`Google.PlatformTools`), mesmo antes de reiniciar o terminal para atualizar o `PATH`.

Antes de conectar, o runtime localiza e valida a versão do executável. O runtime não contorna a confirmação de depuração USB. `state()` usa `connected`, `disconnected`, `unauthorized`, `offline`, `timeout` ou `error`; `estado()` mantém os aliases em português. Falhas recebem o diagnóstico `JL701`.

## USB

```jls
import #connector

mostrar(connector.usb.listar())
va conexao = connector.usb("SERIAL_EXATO")
mostrar(conexao.estado())
```

Sem identificador, `connector.usb()` só escolhe automaticamente quando existe exatamente um dispositivo. Havendo mais de um, o programa deve selecionar o serial retornado por `listar()`.

## TCP/IP genérico

```jls
import #connector

let connection = #connector.ip("192.168.1.25", 8080, timeout = 5 segundos)
```

`connector.ip()` abre um socket TCP real. Ele não executa ADB e não presume que o servidor seja Android. Por isso uma conexão criada por `ip()` é recusada por `#mobile.connect()`.

## ADB por rede

O timeout recebe a duração nativa da JLScript. O IPv4 é validado e a porta deve ser um inteiro entre 1 e 65535. Não existe porta ADB fixa no runtime.

Em Android 11 ou superior, **Depuração sem fio** normalmente exibe duas portas diferentes: uma temporária para pareamento e outra para conexão. Primeiro use a tela “Parear dispositivo com código”:

```jls
show(#connector.adbPair("192.168.1.2", 37123, "123456", {
    timeout: 10 seconds
}))
```

Depois use o IP e a porta de conexão mostrados na tela principal de Depuração sem fio:

```jls
let connection = #connector.adb("192.168.1.2", 39857, timeout = 10 seconds)
show(connection.state())
show(connection.error())
```

Também é aceito `#connector.adb("192.168.1.2:39857")`. A porta de pareamento pode ser diferente da porta de conexão. `#connector.adbDevices()` transforma `adb devices -l` em uma lista de objetos com `id`, `state`, `transport` e metadados disponíveis.

## Bluetooth

```jls
mostrar(connector.bluetooth.listar())
va conexao = connector.bluetooth("Nome ou ID")
mostrar(conexao.estado())
```

No Windows, a listagem consulta os dispositivos Bluetooth conhecidos pelo sistema; no Linux, usa `bluetoothctl` quando disponível. A conexão retorna `recurso_nao_suportado` para operações mobile porque esta versão não presume que um dispositivo Bluetooth forneça o protocolo de diagnóstico do Android. Nenhuma informação de bateria, memória ou armazenamento é inventada.

## Mobile Android

```jls
import #connector
import #mobile

va conexao = connector.usb()
va celular = mobile.conectar(conexao)

mostrar(celular.marca())
mostrar(celular.modelo())
mostrar(celular.sistema())
mostrar(celular.versao())
mostrar(celular.bateria())
mostrar(celular.armazenamento())
mostrar(celular.memoria())
mostrar(celular.cpu())
mostrar(celular.ip())
mostrar(celular.capacidades())
mostrar(celular.estatisticas())
```

Os dados vêm de operações explícitas e somente de leitura no Android autorizado: propriedades do sistema, `dumpsys battery`, `df`, `/proc/meminfo` e rota/IP. Não há API para shell arbitrário. `capacidades()` inclui apenas recursos que responderam; `estatisticas()` omite informações indisponíveis, mantém números em bytes e inclui os dados da conexão.

## Inglês

Use `#connector`, `connector.adb`, `connector.adbPair`, `connector.adbDevices`, `mobile.connect`, `type`, `state`, `connected`, `disconnect`, `address`, `port`, `error`, `brand`, `model`, `battery`, `storage`, `memory` e `stats`.

## Segurança e limitações

- Não há execução arbitrária de comandos exposta à JLScript.
- A autorização e o pareamento ADB nunca são ignorados.
- Cada processo externo tem timeout e captura no máximo 1 MiB por fluxo de saída.
- A descoberta Bluetooth depende das ferramentas do sistema operacional.
- Ainda não existem consumidores `#tv`, `#camera`, `#iot` ou `#car`; eles poderão reutilizar `Connection` futuramente.

## Quando nenhum aparelho aparece

Execute `adb devices -l`. Se a lista estiver vazia, confirme no Android:

1. o cabo suporta dados, não apenas carregamento;
2. o modo USB está em **Transferência de arquivos**;
3. **Opções do desenvolvedor > Depuração USB** está ativada;
4. a janela da chave RSA foi aceita;
5. o Windows não mostra “Falha na Solicitação de Descritor de Dispositivo”.

Uma falha de descritor acontece antes do ADB e precisa ser resolvida trocando a porta/cabo ou reconectando o aparelho. Depois, rode `jls run examples/libraries/mobile_android_info.jls` para exibir as informações formatadas.
