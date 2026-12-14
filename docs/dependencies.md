# Inventario de dependencias distribuídas

A fonte de versao e `installer/version.json`; `scripts/Generate-Sbom.ps1` registra hashes e versoes observadas no build. Principais dependencias incorporadas ou distribuidas: SQLite 3.53.4 (public domain), stb_image (decoder interno de UI) (public domain/MIT), OpenSSL, libcurl, libarchive, zlib e runtimes GCC/MinGW/MSYS2. As DLLs esperadas sao a lista fechada `JLS_WINDOWS_RUNTIME_DLLS` em `CMakeLists.txt`; o runtime nao baixa DLL ausente.

Antes de release, execute o gerador de SBOM e revise advisories aplicaveis. Dependencias nao devem apontar para `latest`, `main` ou `master`; atualizacoes exigem versao identificavel, testes e novo SBOM.

`#compress` usa zlib diretamente para validar CRC e tamanho de membros GZIP, pois o filtro de leitura libarchive usado anteriormente aceitou CRC inválido no teste controlado. `find_package(ZLIB REQUIRED)` torna explícita essa dependência; `zlib1.dll` já pertence à lista distribuída pelo instalador.

O CMake exige OpenSSL 3.0 ou superior para as APIs EVP_KDF/provider usadas pelo hash de senha. O ambiente auditado usa OpenSSL 3.6.3; Argon2id depende da disponibilidade do provider e scrypt permanece como fallback.
