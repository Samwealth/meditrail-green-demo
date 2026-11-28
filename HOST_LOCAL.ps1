param()

$project = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodeDir = "C:\Users\USER\AppData\Local\Temp\opencode\node-portable\node-v22.23.5-win-x64"
$npm = Join-Path $nodeDir "npm.cmd"
$env:PATH = "$nodeDir;$env:PATH"

Set-Location $project

$existingPids = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique

foreach ($procId in $existingPids) {
  Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
}

Start-Sleep -Milliseconds 800

$stdoutLog = Join-Path $project "host-local.log"
$stderrLog = Join-Path $project "host-local.err.log"

$proc = Start-Process `
  -FilePath $npm `
  -ArgumentList @("run", "start") `
  -WorkingDirectory $project `
  -WindowStyle Hidden `
  -RedirectStandardOutput $stdoutLog `
  -RedirectStandardError $stderrLog `
  -PassThru

$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object {
    $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*"
  } | Select-Object -First 1).IPAddress

Write-Host "MediTrail local host started."
Write-Host "PID: $($proc.Id)"
Write-Host "Local: http://localhost:3000"
if ($ip) { Write-Host "Network: http://$ip`:3000" }
Write-Host "Logs: $stdoutLog"
Write-Host "Errors: $stderrLog"

Start-Process "http://localhost:3000"
