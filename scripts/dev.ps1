# Quick launcher for Sotto
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if (-not (Test-Path "package.json")) {
    Write-Error "Run this script from the project root directory."
    exit 1
}

if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
    Write-Host "Cargo was not found on PATH." -ForegroundColor Yellow
    Write-Host "Running environment check..." -ForegroundColor Cyan
    & "$PSScriptRoot\setup-check.ps1"
    exit 1
}

if (-not (Test-Path "node_modules")) {
    Write-Host "Installing npm dependencies..." -ForegroundColor Cyan
    npm install
}

npm run tauri dev
