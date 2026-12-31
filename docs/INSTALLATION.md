# Installation Guide

Job-Prep is a **zero-framework, zero-build** web application. There is **no `package.json`**, **no `npm install`**, and **no build step** required.

## Prerequisites

- Any modern browser: Chrome, Edge, Firefox, or Safari.
- Git (optional, for cloning/updates).
- A local static server (recommended for Service Worker / PWA testing — opening `index.html` over `file://` works for all core features except push notifications and PWA installation).

## 1. Clone the Repository

```bash
git clone https://github.com/dilipk2026/Job-Prep.git
cd Job-Prep
```

## 2. Run Locally

Choose any local static server:

- **VS Code Live Server:** Right-click `index.html` → **Open with Live Server**.
- **Python (if installed):** `python -m http.server 8080` → open `http://localhost:8080/`.
- **Node (`npx`, if installed):** `npx serve .`
- **Direct file:** Double-click `index.html` (`file://` works with Web Audio alarms and LocalStorage; Service Worker requires `localhost` or `https://`).

## 3. Optional Cloud Sync & AI Proxy

- Google Sheets & 6:00 AM IST Current Affairs RSS: see [GOOGLE_SHEETS.md](GOOGLE_SHEETS.md).
- Optional HTTPS AI backend proxy: see [AI_INTEGRATION.md](AI_INTEGRATION.md).

## 4. Deploy to GitHub Pages

See [DEPLOYMENT.md](DEPLOYMENT.md).
