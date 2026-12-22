# Sotto Environment Check (Windows PowerShell)
Write-Host ""
Write-Host "Sotto Environment Diagnostics" -ForegroundColor Cyan
Write-Host "-----------------------------"

function Test-Tool($label, $cmd, $hint) {
    $found = Get-Command $cmd -ErrorAction SilentlyContinue
    if ($found) {
        try {
            $ver = & $cmd --version 2>$null | Select-Object -First 1
        } catch {
            $ver = "installed"
        }
        Write-Host "[OK]   $label : $ver" -ForegroundColor Green
        return $true
    } else {
        Write-Host "[MISS] $label : $hint" -ForegroundColor Yellow
        return $false
    }
}

$allOk = $true
$allOk = (Test-Tool "Node.js" "node" "Install LTS from https://nodejs.org/") -and $allOk
$allOk = (Test-Tool "npm" "npm" "Bundled with Node.js") -and $allOk
$allOk = (Test-Tool "Rust (rustc)" "rustc" "Install via https://rustup.rs/ (Rust 1.90+ recommended for latest plugins) then restart VS Code") -and $allOk
$allOk = (Test-Tool "Cargo" "cargo" "Bundled with rustup; ensure %USERPROFILE%\.cargo\bin is on PATH") -and $allOk

# Check MSVC linker (vswhere)
$vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
if (Test-Path $vswhere) {
    $vcPath = & $vswhere -latest -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
    if ($vcPath) {
        Write-Host "[OK]   MSVC C++ Build Tools : $vcPath" -ForegroundColor Green
    } else {
        Write-Host "[MISS] MSVC C++ Build Tools : Install 'Desktop development with C++' in Visual Studio Build Tools" -ForegroundColor Yellow
        $allOk = $false
    }
} else {
    Write-Host "[WARN] vswhere not found. If cargo build fails on link.exe, install VS Build Tools (C++ workload)." -ForegroundColor Yellow
}

# Check WebView2 Runtime
$wv2Key = "HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"
if (Test-Path $wv2Key) {
    Write-Host "[OK]   Edge WebView2 Runtime : installed" -ForegroundColor Green
} else {
    Write-Host "[WARN] WebView2 Runtime not detected in HKLM (may still be installed per-user)." -ForegroundColor Yellow
}

Write-Host ""
if ($allOk) {
    Write-Host "Ready! Run: npm install && npm run tauri dev" -ForegroundColor Green
} else {
    Write-Host "Fix the missing items above, reopen your terminal, and run this check again." -ForegroundColor Yellow
    Write-Host "Tip: You can preview Sotto immediately in any browser by opening src/index.html." -ForegroundColor Gray
}
Write-Host ""
