# AI WhatsApp Cyber Center Automation System

Production-oriented WhatsApp assistant for local cyber centers: WhatsApp intake, Flask API, SQLite persistence, admin dashboard, CAPTCHA handoff, and Playwright-based status automation.

## What Works Now

- Flask app boots with a real SQLAlchemy model layer and creates the database automatically.
- Admin login uses hashed passwords stored in the `users` table.
- WhatsApp webhook records inbound and outbound messages, detects status numbers, and replies from the database first.
- Scheduler is guarded against recursive Flask app startup and processes queue items sequentially.
- Frontend builds with Vite + Tailwind 4 and has lint passing.
- Secrets are moved to environment variables; use `flask_backend/.env.example` as the template.

## Setup

## One-Click Windows Run

Double-click:

```text
Run AI Helpline.bat
```

The launcher will:

- create `flask_backend\.env` from `.env.example` if missing,
- install frontend and core backend dependencies when needed,
- start Flask on `http://127.0.0.1:5000`,
- start the dashboard on `http://127.0.0.1:5173`,
- open the dashboard in your browser,
- write logs to `runtime_logs\`.

To include the WhatsApp bot in the same startup:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\Start-AIHelpline.ps1 -WithWhatsApp
```

To install the heavier OCR dependencies during startup:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\Start-AIHelpline.ps1 -WithOCR
```

## Easy Customization

Open the dashboard, log in, then go to **Settings**.

From the UI you can change:

- business name,
- dashboard brand text,
- support phone,
- primary color,
- WhatsApp welcome message,
- status-check hint,
- customer-facing service list.

The WhatsApp `services` reply uses the saved service list immediately.

Automation websites are customized from **Engines**, where you can add portal URLs, field selectors, submit selector, CAPTCHA selector, and result selector.

## EXE Installer

This repo includes an Inno Setup installer recipe.

1. Install [Inno Setup 6](https://jrsoftware.org/isinfo.php).
2. Run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\Build-Installer.ps1 -AppVersion 1.0.0
```

The installer is written to:

```text
release\
```

The generated installer installs the project files and creates shortcuts for `Run AI Helpline.bat`.

### Backend

```bash
cd flask_backend
copy .env.example .env
pip install -r requirements.txt
python app.py
```

For faster local setup without OCR:

```bash
pip install -r requirements-core.txt
```

Before production, edit `.env`:

```env
JWT_SECRET_KEY=use-a-long-random-secret
ADMIN_USERNAME=admin
ADMIN_PASSWORD=use-a-strong-password
CORS_ORIGINS=http://localhost:5173
ENABLE_SCHEDULER=true
```

Health check:

```bash
curl http://localhost:5000/health
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Production build:

```bash
npm run lint
npm run build
```

### WhatsApp Bot

```bash
cd whatsapp_bot
npm install
node index.js
```

Scan the QR code when prompted. Set `FLASK_BACKEND_URL` and `ADMIN_PHONE` as environment variables when needed.

### Playwright Automation

```bash
playwright install chromium
```

Add website engines from the dashboard with selectors for fields, submit action, CAPTCHA image, and result extraction.

## Default Local Login

If no admin exists, the backend creates one from `.env`.

- Username: value of `ADMIN_USERNAME`
- Password: value of `ADMIN_PASSWORD`

Change these before using the system with real customers.
