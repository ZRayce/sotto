# Creates (or removes with -Remove) a Windows Startup shortcut for the built Sotto.exe
param([switch]$Remove)

$startupDir = [Environment]::GetFolderPath("Startup")
$shortcutPath = Join-Path $startupDir "Sotto.lnk"

if ($Remove) {
    if (Test-Path $shortcutPath) {
        Remove-Item $shortcutPath -Force
        Write-Host "Removed Sotto startup shortcut." -ForegroundColor Green
    } else {
        Write-Host "No Sotto startup shortcut found." -ForegroundColor Gray
    }
    exit 0
}

$exePath = Join-Path $PSScriptRoot "..\src-tauri\target\release\sotto.exe"
if (-not (Test-Path $exePath)) {
    Write-Host "Release executable not found at: $exePath" -ForegroundColor Yellow
    Write-Host "Build it first with: npm run tauri build" -ForegroundColor Cyan
    exit 1
}

$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut($shortcutPath)
$lnk.TargetPath = (Resolve-Path $exePath).Path
$lnk.WorkingDirectory = Split-Path $lnk.TargetPath
$lnk.Description = "Sotto: quiet call companion"
$lnk.Save()
Write-Host "Created Startup shortcut: $shortcutPath" -ForegroundColor Green
