param(
    [string]$AppVersion = "1.0.0"
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$InstallerDir = Join-Path $Root "installer"
$OutputDir = Join-Path $Root "release"

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

Write-Host "Building frontend..." -ForegroundColor Cyan
npm install --prefix (Join-Path $Root "frontend")
npm run build --prefix (Join-Path $Root "frontend")

Write-Host "Checking installer compiler..." -ForegroundColor Cyan
$Inno = Get-Command "iscc" -ErrorAction SilentlyContinue
if (!$Inno) {
    $CommonPath = "C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
    if (Test-Path $CommonPath) {
        $Inno = Get-Item $CommonPath
    }
}

if (!$Inno) {
    Write-Host "Inno Setup 6 was not found. Install it from https://jrsoftware.org/isinfo.php, then rerun this script." -ForegroundColor Yellow
    exit 1
}

Write-Host "Compiling installer..." -ForegroundColor Cyan
& $Inno.FullName (Join-Path $InstallerDir "AIHelplineBot.iss") "/DAppVersion=$AppVersion" "/O$OutputDir"

Write-Host "Installer output: $OutputDir" -ForegroundColor Green
