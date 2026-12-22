# Sotto Easy Windows Setup & Build Helper
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts/easy-install.ps1         # Build release installer (.exe / .msi)
#   powershell -ExecutionPolicy Bypass -File scripts/easy-install.ps1 -Dev    # Launch live dev app
param([switch]$Dev)

$ErrorActionPreference = "Stop"

if (-not (Test-Path "package.json")) {
    Write-Host "Please run this script from the root 'sotto' folder." -ForegroundColor Red
    exit 1
}

# Ensure Rust cargo is on PATH in this session
$cargoBin = Join-Path $env:USERPROFILE ".cargo\bin"
if ((Test-Path $cargoBin) -and ($env:PATH -notlike "*$cargoBin*")) {
    $env:PATH = "$cargoBin;$env:PATH"
}

Write-Host ""
Write-Host "Sotto Easy Setup" -ForegroundColor Cyan
Write-Host "================"

foreach ($tool in @("node", "npm", "cargo", "rustc")) {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
        Write-Host "[MISSING] $tool was not found on PATH." -ForegroundColor Yellow
        if ($tool -in @("cargo", "rustc")) {
            Write-Host "Install Rust from https://rustup.rs/ then reopen PowerShell." -ForegroundColor Gray
        } else {
            Write-Host "Install Node.js LTS from https://nodejs.org/ then reopen PowerShell." -ForegroundColor Gray
        }
        exit 1
    }
}

Write-Host "[1/3] Checking toolchain..." -ForegroundColor Green
Write-Host "  Node : $(node --version)"
Write-Host "  Cargo: $(cargo --version)"

Write-Host "[2/3] Installing Tauri CLI (including devDependencies)..." -ForegroundColor Green
npm install --include=dev

$tauriCmd = Join-Path (Get-Location) "node_modules\.bin\tauri.cmd"
if (-not (Test-Path $tauriCmd)) {
    Write-Host "Tauri CLI still missing. Clearing node_modules and retrying..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force node_modules, package-lock.json -ErrorAction SilentlyContinue
    npm install --include=dev
}

if ($Dev) {
    Write-Host "[3/3] Launching Sotto in live dev mode..." -ForegroundColor Green
    & $tauriCmd dev
} else {
    Write-Host "[3/3] Building size-optimized Windows release installers (.exe and .msi)..." -ForegroundColor Green
    & $tauriCmd build
    $nsisDir = Join-Path (Get-Location) "src-tauri\target\release\bundle\nsis"
    Write-Host ""
    Write-Host "Build complete!" -ForegroundColor Green
    Write-Host "  Standalone exe: src-tauri\target\release\sotto.exe" -ForegroundColor Cyan
    Write-Host "  NSIS installer: src-tauri\target\release\bundle\nsis\" -ForegroundColor Cyan
    Write-Host "  MSI installer : src-tauri\target\release\bundle\msi\" -ForegroundColor Cyan
    if (Test-Path $nsisDir) {
        Start-Process explorer.exe $nsisDir
    }
}
