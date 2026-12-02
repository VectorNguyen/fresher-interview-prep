<#
.SYNOPSIS
  Send a prompt to Antigravity CLI (agy) from the project root and keep one conversation going.

.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/agy.ps1 -Prompt "Create hello.txt"
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/agy.ps1 -File reviews/prompt-phase-1.md
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/agy.ps1 -New            # reset session only
  powershell -NoProfile -ExecutionPolicy Bypass -File scripts/agy.ps1 -New -Prompt "..." # fresh session

  Exit code: 0 when status is SUCCESS, 1 otherwise, 2 on usage errors.
  NOTE: keep this file ASCII-only (Windows PowerShell 5.1 reads BOM-less files as ANSI).
#>
[CmdletBinding()]
param(
    [string]$Prompt,
    [string]$File,
    [switch]$New
)

$ErrorActionPreference = 'Stop'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[Console]::OutputEncoding = $utf8NoBom

$root        = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$sessionFile = Join-Path $root '.agy-session'
$logDir      = Join-Path $root 'reviews'
$logFile     = Join-Path $logDir 'agy-log.md'

if ($New -and (Test-Path $sessionFile)) {
    Remove-Item $sessionFile -Force
    Write-Host 'Session reset (.agy-session removed).'
}

if ($File) {
    $path = if ([IO.Path]::IsPathRooted($File)) { $File } else { Join-Path $root $File }
    if (-not (Test-Path $path)) { Write-Error "Prompt file not found: $path"; exit 2 }
    $Prompt = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)
}

if ([string]::IsNullOrWhiteSpace($Prompt)) {
    if ($New) { exit 0 }
    Write-Error 'Provide -Prompt "<text>" or -File <path>.'
    exit 2
}

# Locate agy
$agy = (Get-Command agy -ErrorAction SilentlyContinue).Source
if (-not $agy) { $agy = Join-Path $env:LOCALAPPDATA 'agy\bin\agy.exe' }
if (-not (Test-Path $agy)) { Write-Error 'agy not found. Install Antigravity CLI first.'; exit 2 }

# Quote one argument per CommandLineToArgvW rules (PS 5.1 does not escape embedded quotes).
function ConvertTo-ArgString([string]$s) {
    if ($s -eq '') { return '""' }
    if ($s -notmatch '[\s"]') { return $s }
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.Append('"')
    $bs = 0
    foreach ($c in $s.ToCharArray()) {
        if ($c -eq '\') { $bs++; continue }
        if ($c -eq '"') { [void]$sb.Append('\', 2 * $bs + 1); [void]$sb.Append('"'); $bs = 0; continue }
        if ($bs -gt 0) { [void]$sb.Append('\', $bs); $bs = 0 }
        [void]$sb.Append($c)
    }
    if ($bs -gt 0) { [void]$sb.Append('\', 2 * $bs) }
    [void]$sb.Append('"')
    return $sb.ToString()
}

$argList = @('-p', $Prompt, '--output-format', 'json', '--dangerously-skip-permissions')
$sessionId = $null
if (Test-Path $sessionFile) {
    $sessionId = ([IO.File]::ReadAllText($sessionFile)).Trim()
    if ($sessionId) { $argList += @('--conversation', $sessionId) }
}

$argString = ($argList | ForEach-Object { ConvertTo-ArgString $_ }) -join ' '
if ($argString.Length -gt 30000) {
    Write-Error "Prompt too long for the Windows command line ($($argString.Length) chars). Split it."
    exit 2
}

$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = $agy
$psi.Arguments = $argString
$psi.WorkingDirectory = $root
$psi.UseShellExecute = $false
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$psi.StandardOutputEncoding = $utf8NoBom
$psi.StandardErrorEncoding = $utf8NoBom

$started = Get-Date
$proc = [System.Diagnostics.Process]::Start($psi)
$outTask = $proc.StandardOutput.ReadToEndAsync()
$errTask = $proc.StandardError.ReadToEndAsync()
$proc.WaitForExit()
$stdout = $outTask.Result
$stderr = $errTask.Result
$agyExit = $proc.ExitCode

# Parse the JSON envelope (last line that looks like JSON).
$data = $null
$jsonLine = ($stdout -split "`r?`n" | Where-Object { $_.Trim().StartsWith('{') } | Select-Object -Last 1)
if ($jsonLine) { try { $data = $jsonLine | ConvertFrom-Json } catch { $data = $null } }

$status   = if ($data -and $data.status) { [string]$data.status } else { 'PARSE_ERROR' }
$response = if ($data) { [string]$data.response } else { $stdout }
$errorMsg = if ($data -and $data.error) { [string]$data.error } else { $null }

# Persist the conversation id after the first successful run.
if ($data -and $data.conversation_id -and $status -eq 'SUCCESS' -and -not $sessionId) {
    [IO.File]::WriteAllText($sessionFile, [string]$data.conversation_id, $utf8NoBom)
}

Write-Output "status: $status"
if ($errorMsg) { Write-Output "error: $errorMsg" }
if ($status -ne 'SUCCESS' -and $stderr.Trim()) { Write-Output "stderr: $($stderr.Trim())" }
Write-Output 'response:'
Write-Output $response

# Append to the log.
if (-not (Test-Path $logDir)) { New-Item -ItemType Directory -Path $logDir | Out-Null }
$conv = if ($data -and $data.conversation_id) { $data.conversation_id } else { '-' }
$dur  = if ($data -and $data.duration_seconds) { [math]::Round([double]$data.duration_seconds, 1) } else { '-' }
$fence = '~~~~'
$entry = @"

## $($started.ToString('yyyy-MM-dd HH:mm:ss'))  status: $status

- conversation: $conv
- duration_s: $dur
- agy exit code: $agyExit

**Prompt**

$fence
$Prompt
$fence

**Response**

$fence
$response
$fence
"@
if ($errorMsg) { $entry += "`n**Error:** $errorMsg`n" }
[IO.File]::AppendAllText($logFile, $entry, $utf8NoBom)

if ($status -eq 'SUCCESS') { exit 0 } else { exit 1 }
