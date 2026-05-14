param(
    [switch]$WithWhatsApp,
    [switch]$WithOCR,
    [switch]$SkipInstall,
    [int]$BackendPort = 5000,
    [int]$FrontendPort = 5173
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$FrontendDir = Join-Path $Root "frontend"
$BackendDir = Join-Path $Root "flask_backend"
$EnvFile = Join-Path $BackendDir ".env"
$EnvExample = Join-Path $BackendDir ".env.example"

function Write-Step($Message) {
    Write-Host ""
    Write-Host "==> $Message" -ForegroundColor Cyan
}

function Test-Command($Name) {
    return [bool](Get-Command $Name -ErrorAction SilentlyContinue)
}

function Start-ManagedProcess($Name, $FilePath, $Arguments, $WorkingDirectory, $Visible = $false) {
    $LogDir = Join-Path $Root "runtime_logs"
    New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
    $OutLog = Join-Path $LogDir "$Name.out.log"
    $ErrLog = Join-Path $LogDir "$Name.err.log"

    Write-Step "Starting $Name"
    
    if ($Visible) {
        # Start in a new visible window for terminal QR code
        Start-Process -FilePath $FilePath `
            -ArgumentList $Arguments `
            -WorkingDirectory $WorkingDirectory | Out-Null
    } else {
        Start-Process -FilePath $FilePath `
            -ArgumentList $Arguments `
            -WorkingDirectory $WorkingDirectory `
            -WindowStyle Hidden `
            -RedirectStandardOutput $OutLog `
            -RedirectStandardError $ErrLog | Out-Null
    }
}

function Stop-PortOwner($Port) {
    $Lines = netstat -ano | Select-String ":$Port\s+.*LISTENING"
    foreach ($Line in $Lines) {
        $Parts = ($Line.ToString().Trim() -split "\s+")
        $TargetPid = [int]$Parts[-1]
        if ($TargetPid -gt 0) {
            try {
                Write-Host "Stopping old process on port $Port (PID $TargetPid)" -ForegroundColor Yellow
                Stop-Process -Id $TargetPid -Force -ErrorAction Stop
            } catch {
                Write-Host "Could not stop PID $TargetPid on port ${Port}: $($_.Exception.Message)" -ForegroundColor Yellow
            }
        }
    }
}

try {
    if (!(Test-Command "node")) {
        Write-Host "Node.js is required. Install Node.js 20+ and run this again." -ForegroundColor Red
        pause
        exit 1
    }

    $Python = Get-Command "python" -ErrorAction SilentlyContinue
    if (!$Python) {
        $Python = Get-Command "py" -ErrorAction SilentlyContinue
    }
    if (!$Python) {
        Write-Host "Python is required. Install Python 3.10+ and run this again." -ForegroundColor Red
        pause
        exit 1
    }

    if (!(Test-Path $EnvFile) -and (Test-Path $EnvExample)) {
        Copy-Item $EnvExample $EnvFile
        Write-Host "Created flask_backend\.env from .env.example. Review passwords before real use." -ForegroundColor Yellow
    }

    if (!$SkipInstall) {
        Write-Step "Installing frontend packages if needed"
        if (!(Test-Path (Join-Path $FrontendDir "node_modules"))) {
            Push-Location $FrontendDir
            npm install
            Pop-Location
        }

        Write-Step "Installing backend Python packages"
        & $Python.Source -m pip install -r (Join-Path $BackendDir "requirements-core.txt")

        if ($WithOCR) {
            Write-Step "Installing optional OCR packages"
            & $Python.Source -m pip install -r (Join-Path $BackendDir "requirements-ocr.txt")
        }

        if ($WithWhatsApp) {
            $WhatsAppDir = Join-Path $Root "whatsapp_bot"
            if (!(Test-Path (Join-Path $WhatsAppDir "node_modules"))) {
                Write-Step "Installing WhatsApp bot packages"
                Push-Location $WhatsAppDir
                npm install
                Pop-Location
            }
        }
    }

    $env:FLASK_PORT = "$BackendPort"
    $env:ENABLE_SCHEDULER = "true"
    $env:VITE_API_BASE_URL = "http://127.0.0.1:$BackendPort/api"

    Stop-PortOwner $BackendPort
    Stop-PortOwner $FrontendPort

    Start-ManagedProcess "backend" $Python.Source @((Join-Path $BackendDir "app.py")) $Root
    Start-Sleep -Seconds 3
    Start-ManagedProcess "frontend" "npm.cmd" @("run", "dev", "--", "--host", "127.0.0.1", "--port", "$FrontendPort") $FrontendDir

    if ($WithWhatsApp) {
        $WhatsAppDir = Join-Path $Root "whatsapp_bot"
        $env:FLASK_BACKEND_URL = "http://127.0.0.1:$BackendPort"
        # Run WhatsApp bot in a visible window so user can scan QR in terminal
        Start-ManagedProcess "whatsapp" "node.exe" @("index.js") $WhatsAppDir -Visible $true
    }

    $Url = "http://127.0.0.1:$FrontendPort"
    Write-Step "Opening dashboard"
    Start-Process $Url

    Write-Host ""
    Write-Host "AI Helpline is running." -ForegroundColor Green
    Write-Host "Dashboard: $Url"
    Write-Host "Backend:   http://127.0.0.1:$BackendPort/health"
    Write-Host "Logs:      $Root\runtime_logs"
    Write-Host ""
} catch {
    Write-Host "An error occurred during startup: $($_.Exception.Message)" -ForegroundColor Red
} finally {
    Write-Host "Startup script finished."
}

Write-Host "Close the Node/Python processes from Task Manager when finished, or reboot. Installer mode can add a cleaner service wrapper later."
pause
