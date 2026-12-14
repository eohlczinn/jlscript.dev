param(
    [string]$Jls = 'jls',
    [switch]$CapturarAjuda
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Out = Join-Path $Root 'jls-validation'
$Exe = (Get-Command $Jls -CommandType Application -ErrorAction Stop).Source
New-Item -ItemType Directory -Path $Out -Force | Out-Null
function Invoke-JlsCapture {
    param([string]$Destination, [string[]]$Arguments)
    # Windows PowerShell pode tratar stderr nativo como erro; capture ambos.
    $ErrorActionPreference = 'Continue'
    & $Exe @Arguments 2>&1 | Out-File -FilePath $Destination -Encoding utf8
    return $LASTEXITCODE
}
$null = Invoke-JlsCapture -Destination (Join-Path $Out 'versao.txt') -Arguments @('--version')
$null = Invoke-JlsCapture -Destination (Join-Path $Out 'ajuda.txt') -Arguments @('--help')
if ($CapturarAjuda) {
    foreach ($Command in @('run','check','compile','verify-bytecode','build','dist','preview','targets','fmt','lint','fix','test','doctor','config','new','init','install','list','search','ai','clean','language','selfhost','update','self-update','repl')) {
        # --help pode não ser honrado por todas as rotas de versões antigas.
        # Limite a captura automática a rotas não mutantes conhecidas.
        if ($Command -notin @('check','targets','doctor','language')) { continue }
        $null = Invoke-JlsCapture -Destination (Join-Path $Out "help-$Command.txt") -Arguments @($Command,'--help')
    }
}
$Results = foreach ($File in (Get-ChildItem (Join-Path $Root 'projetos') -Filter '*.jls' -Recurse -File | Sort-Object FullName)) {
    $Log = Join-Path $Out ($File.Directory.Name + '-' + $File.BaseName + '.txt')
    Push-Location $File.Directory.FullName
    try {
        $Code = Invoke-JlsCapture -Destination $Log -Arguments @('check', $File.Name)
        [pscustomobject]@{ Projeto=$File.Directory.Name; Arquivo=$File.Name; CodigoSaida=$Code; Log=$Log }
    } finally { Pop-Location }
}
$Results | Export-Csv (Join-Path $Out 'resultado.csv') -NoTypeInformation -Encoding UTF8
$Results | Format-Table -AutoSize
if (@($Results | Where-Object { $_.CodigoSaida -ne 0 }).Count -gt 0) { exit 1 }
exit 0
