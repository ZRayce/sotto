# Quick launcher for Sotto (adds cargo to PATH and ensures devDependencies exist)
$ErrorActionPreference = "Stop"

if (-not (Test-Path "package.json")) {
    Write-Error "Run this script from the project root directory."
    exit 1
}

$cargoBin = Join-Path $env:USERPROFILE ".cargo\bin"
if ((Test-Path $cargoBin) -and ($env:PATH -notlike "*$cargoBin*")) {
    $env:PATH = "$cargoBin;$env:PATH"
}

if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
    Write-Host "Cargo was not found on PATH. Running diagnostics..." -ForegroundColor Yellow
    & "$PSScriptRoot\setup-check.ps1"
    exit 1
}

$tauriCmd = Join-Path (Get-Location) "node_modules\.bin\tauri.cmd"
if (-not (Test-Path $tauriCmd)) {
    Write-Host "Installing npm dependencies (including devDependencies)..." -ForegroundColor Cyan
    npm install --include=dev
}

& $tauriCmd dev
