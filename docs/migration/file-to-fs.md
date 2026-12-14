# Migração de #file para #fs

Operações comuns agora são nativas e não exigem import:

```jls
arquivo.escrever("config.txt", "JLScript")
mostrar(file.read("config.txt"))
```

Código anterior continua válido durante a transição:

```jls
import #file
mostrar(file.read("config.txt"))
```

Ele gera `DeprecatedModuleWarning` em stderr, uma vez por interpretador/execução.
O nome oficial da biblioteca é `#fs`; ambos resolvem para a mesma instância e
implementação no registry. Nenhuma biblioteca independente foi mantida.

```jls
import #fs
fs.folder.create("backup")
fs.copy("config.txt", "backup/config.txt")
mostrar(fs.folder.list("backup"))
```

Para recursos básicos, remova o import e use `arquivo`/`file`. Para os recursos
da biblioteca, troque `import #file` por `import #fs`, e `file.` por `fs.`.
Também funciona `import #fs como disco` ou `import #fs as disk`.

Import legado com alias, inclusive `import #file como arquivo`, permanece válido.
Import explícito pode substituir o binding nativo correspondente; nomes definidos
pelo programa continuam protegidos contra colisões de import.

## Diferenças intencionais

| Operação | Core | #fs / alias legado #file |
| --- | --- | --- |
| Leitura de texto | `read`/`ler` valida e decodifica UTF-8/UTF-16 com BOM | `read` preserva o contrato bruto anterior; `readText` oferece decoding |
| Bytes | `readBytes` retorna List de inteiros; `writeBytes` recebe List | Métodos antigos preservam ByteBuffer |
| Escrita de texto | Exige String | Escrita antiga preserva serialização de valores |
| Cópia | Recusa destino existente | `copy` exige `{overwrite: true}` para substituir arquivo |
| Pastas | Métodos básicos de caminho | `folder`/`pasta`, operações recursivas explícitas, listagem, busca e watcher |

Os dois lados usam `runtime/files/FileService`. As diferenças acima são adaptações
de contratos existentes, sem duplicar a implementação de filesystem.

O antigo include C++ `std/file/file_module.hpp` encaminha para `std/fs/fs_module.hpp`;
o código oficial da biblioteca está em `src/std/fs/`.

Consulte [arquivos nativos](../language/native-files.md) para todos os métodos,
encoding, limites, segurança, erros e limitações de plataforma/backend.
