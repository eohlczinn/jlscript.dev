param([switch]$NoWorkspace, [switch]$Installed, [switch]$Ui, [switch]$JLShell, [switch]$Language, [switch]$Diagnostics, [string]$CodeExecutable, [ValidateRange(120,600)][int]$TimeoutSeconds = 120)
$ErrorActionPreference = 'Stop'
$repositoryRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$extensionRoot = Join-Path $repositoryRoot 'vscode-extension'
if ($Installed) {
    $manifest = Get-Content -LiteralPath (Join-Path $extensionRoot 'package.json') -Raw | ConvertFrom-Json
    $identity = ($manifest.publisher + '.' + $manifest.name + '-' + $manifest.version).ToLowerInvariant()
    $extensionRoot = Join-Path (Join-Path $env:USERPROFILE '.vscode\extensions') $identity
    if (!(Test-Path -LiteralPath $extensionRoot)) { throw 'Installed JLScript extension was not found.' }
}
$verificationRoot = Join-Path (Join-Path $repositoryRoot 'artifacts\smart-runner') ([guid]::NewGuid().ToString('N'))
$verificationProject = Join-Path $verificationRoot ('project a' + [char]0x00e7 + [char]0x00e3 + 'o')
New-Item -ItemType Directory -Path $verificationProject -Force | Out-Null
$codePath = if ($CodeExecutable) { [IO.Path]::GetFullPath($CodeExecutable) } else {
    [IO.Path]::GetFullPath((Join-Path (Split-Path (Get-Command code.cmd).Source) '..\Code.exe'))
}
if (!(Test-Path -LiteralPath $codePath)) { throw ('VS Code executable not found: ' + $codePath) }
$runtimePath = if ($env:JLS_EXECUTABLE) { $env:JLS_EXECUTABLE } else {
    Join-Path $env:LOCALAPPDATA 'Programs\JLScript\bin\jls.exe'
}
$runtimePath = [IO.Path]::GetFullPath($runtimePath)
if (!(Test-Path -LiteralPath $runtimePath -PathType Leaf)) { throw ('JLScript runtime not found: ' + $runtimePath) }
$variables = @('JLS_CONFIG_PATH', 'JLS_HISTORY_PATH', 'JLS_EXECUTABLE', 'JLS_AI_SESSION_DIR', 'JLS_NO_UPDATE_CHECK', 'JLS_TEST_PYTHON', 'JLS_TEST_PROJECT', 'JLS_TEST_UI', 'PYTHONPATH', 'JLS_FIXTURE_PACKAGE_ROOT', 'JLS_EXTENSION_TEST_REPORT')
$previous = @{}
foreach ($key in $variables) { $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process') }
try {
    # Keep this test profile isolated. Native config paths currently use narrow
    # filesystem conversions; the code/project path still tests spaces + Unicode.
    $env:JLS_CONFIG_PATH = Join-Path $verificationRoot 'config.txt'
    $env:JLS_HISTORY_PATH = Join-Path $verificationRoot 'history'
    $env:JLS_EXECUTABLE = $runtimePath
    $env:JLS_AI_SESSION_DIR = Join-Path $verificationRoot 'sessions'
    $env:JLS_NO_UPDATE_CHECK = '1'
    $env:JLS_TEST_PYTHON = (Get-Command python).Source
    $env:JLS_TEST_PROJECT = $verificationProject
    $env:JLS_TEST_UI = if ($Ui) { '1' } else { '0' }
    $env:JLS_EXTENSION_TEST_REPORT = Join-Path $verificationRoot 'language-report.json'
    # Observe the actual restricted runtime result from the test process; the .jls
    # fixture must not gain filesystem access just to report a test marker.
    $hook = Join-Path $verificationRoot 'runtime-observer'
    New-Item -ItemType Directory -Path $hook -Force | Out-Null
    Copy-Item -LiteralPath (Join-Path $repositoryRoot 'tests_oficioal\helpers\runtime_observer.py') -Destination (Join-Path $hook 'sitecustomize.py')
    $env:PYTHONPATH = $hook
    $env:JLS_FIXTURE_PACKAGE_ROOT = if ($Installed) {
        Join-Path (Split-Path (Split-Path $runtimePath -Parent) -Parent) 'tools'
    } else { $repositoryRoot }
    $testProfile = Join-Path $verificationRoot 'profile'
    $testProfileUser = Join-Path $testProfile 'User'
    New-Item -ItemType Directory -Path $testProfileUser -Force | Out-Null
    # Only the disposable test profile. No user settings or credentials change.
    $profileSettings = @{
        'jlscript.compilerPath' = $runtimePath
        'telemetry.telemetryLevel' = 'off'
        'chat.disableAIFeatures' = $true
        'extensions.autoCheckUpdates' = $false
        'update.mode' = 'none'
        'workbench.enableExperiments' = $false
    } | ConvertTo-Json
    [IO.File]::WriteAllText((Join-Path $testProfileUser 'settings.json'), $profileSettings, (New-Object System.Text.UTF8Encoding($false)))
    $suite = if ($Diagnostics) { 'diagnostic-engine.vscode.test.js' } elseif ($Language) { 'host\index.js' } elseif ($JLShell) { 'jlshell.vscode.test.js' } else { 'smart-runner.vscode.test.js' }
    $arguments = @(
        '--new-window', '--disable-gpu', '--disable-workspace-trust', '--skip-welcome', '--skip-release-notes',
        ('"--user-data-dir=' + (Join-Path $verificationRoot 'profile') + '"'),
        ('"--extensions-dir=' + (Join-Path $verificationRoot 'extensions') + '"'),
        ('"--extensionDevelopmentPath=' + $extensionRoot + '"'),
        ('"--extensionTestsPath=' + (Join-Path $repositoryRoot ('tests_oficioal\editor\' + $suite)) + '"')
    )
    if ($Language) {
        $jlbPath = Join-Path $repositoryRoot 'jlb-extension'
        if ($Installed) {
            $jlbManifest = Get-Content -LiteralPath (Join-Path $jlbPath 'package.json') -Raw | ConvertFrom-Json
            $jlbIdentity = ($jlbManifest.publisher + '.' + $jlbManifest.name + '-' + $jlbManifest.version).ToLowerInvariant()
            $jlbPath = Join-Path (Join-Path $env:USERPROFILE '.vscode\extensions') $jlbIdentity
        }
        if (!(Test-Path -LiteralPath (Join-Path $jlbPath 'package.json') -PathType Leaf)) { throw ('JLB extension not found: ' + $jlbPath) }
        $arguments += ('"--extensionDevelopmentPath=' + $jlbPath + '"')
    }
    # JLB and project commands delegate to Tools, including the Language suite.
    $toolsPath = if ($Installed) {
        $toolsManifest = Get-Content -LiteralPath (Join-Path $repositoryRoot 'vscode-extension-tools\package.json') -Raw | ConvertFrom-Json
        $toolsIdentity = ($toolsManifest.publisher + '.' + $toolsManifest.name + '-' + $toolsManifest.version).ToLowerInvariant()
        Join-Path (Join-Path $env:USERPROFILE '.vscode\extensions') $toolsIdentity
    } else { Join-Path $repositoryRoot 'vscode-extension-tools' }
    if (!(Test-Path -LiteralPath (Join-Path $toolsPath 'package.json') -PathType Leaf)) { throw ('JLScript Tools not found: ' + $toolsPath) }
    $arguments += ('"--extensionDevelopmentPath=' + $toolsPath + '"')
    if (!$NoWorkspace) { $arguments += ('"' + $verificationProject + '"') }
    Write-Output ('Verification directory: ' + $verificationRoot)
    $windowStyle = if ($Ui) { 'Normal' } else { 'Hidden' }
    $testProcess = Start-Process -FilePath $codePath -ArgumentList $arguments -WindowStyle $windowStyle -PassThru `
        -RedirectStandardOutput (Join-Path $verificationRoot 'stdout.log') `
        -RedirectStandardError (Join-Path $verificationRoot 'stderr.log')
    # Cache the handle before exit; Windows PowerShell may otherwise lose the
    # native exit code after Start-Process's process object has been refreshed.
    $testProcessHandle = $testProcess.Handle
    if (!$testProcess.WaitForExit($TimeoutSeconds * 1000)) {
        throw ("Isolated VS Code test did not finish within $TimeoutSeconds seconds: PID " + $testProcess.Id)
    }
    $evidence = if ($Language) { $env:JLS_EXTENSION_TEST_REPORT } else {
        Join-Path $verificationProject $(if ($Diagnostics) { 'diagnostic-verification.txt' } elseif ($JLShell) { 'jlshell-verification.txt' } else { 'verification.txt' })
    }
    if (Test-Path -LiteralPath $evidence) { Get-Content -LiteralPath $evidence -Encoding UTF8 }
    if ($testProcess.ExitCode -ne 0) {
        Get-Content -LiteralPath (Join-Path $verificationRoot 'stderr.log') -Tail 30
        throw ('Real Extension Host tests failed (exit ' + $testProcess.ExitCode + ').')
    }
    if ($Language) {
        if (!(Test-Path -LiteralPath $evidence) -or (Get-Content -LiteralPath $evidence -Raw | ConvertFrom-Json).status -ne 'PASS') {
            throw 'Language provider verification did not pass.'
        }
    } else {
      $lastCase = if ($Diagnostics) { 'PASS: runtime JSON and Unicode range in VS Code' } elseif ($JLShell) { 'PASS: close and recreate the JLShell' } else { 'PASS: switches back to Output' }
      if (!(Test-Path -LiteralPath $evidence) -or !(Select-String -LiteralPath $evidence -SimpleMatch $lastCase)) {
        throw 'The real Extension Host did not finish all intelligent runner cases.'
      }
    }
} finally {
    foreach ($key in $variables) { [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process') }
}
