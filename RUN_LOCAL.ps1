$ErrorActionPreference = "Stop"

$npmCmd = "npm.cmd"
$portableNode = "C:\Users\USER\AppData\Local\Temp\opencode\node-portable\node-v22.23.5-win-x64"
if (Test-Path (Join-Path $portableNode "node.exe")) {
    $env:PATH = "$portableNode;$env:PATH"
    $npmCmd = Join-Path $portableNode "npm.cmd"
    Write-Host "Using portable Node.js from $portableNode"
}

Set-Location $PSScriptRoot
& $npmCmd run dev
