# Architecture Documentation

Job-Prep uses a single global namespace (`window.JobPrep`) with zero build tooling so every file executes identically from GitHub Pages, `localhost`, or `file://`.

## System Flow

```mermaid
flowchart LR
    HTML["index.html (17 Views)"] --> CSS["22 CSS Files (responsive.css last)"]
    HTML --> JS["43 Vanilla JS Files (window.JobPrep)"]
    JS --> BUS["Event Bus (JobPrep.on / emit)"]
    JS --> ST["storage.js (Schema v8 + Recovery Snapshot)"]
    ST --> LS["Browser LocalStorage (examTracker_*)"]
    JS --> SYNC["sync.js + integrations/google-sheets.js"]
    SYNC --> GAS["Code.gs (Sheets + 6 AM IST RSS + Optional AI Proxy)"]
    HTML --> SW["sw.js (job-prep-v27, 73 shell assets)"]
```

## Directory Layout

- `index.html` — Single-page application shell (17 views, 536 unique IDs, 4 legacy view aliases).
- `css/` — Base tokens (`variables.css`), `reset.css`, `global.css`, `glassmorphism.css`, `layout.css`, `components.css`, `animations.css`, `aurora-3d.css`, `print.css`, `responsive.css` (**always loaded last**), plus 12 stylesheets in `css/sections/`.
- `js/` — Core modules (`app.js`, `navigation.js`, `storage.js`, `notifications.js`, `sync.js`, `components.js`), `js/utils/` (`helpers.js`, `date-utils.js`, `chart-utils.js`), and 33 feature modules in `js/modules/`.
- `integrations/google-sheets.js` — CORS `GET`/`POST` client with JSONP fallback and optional browser-only `SHARED_SECRET`.
- `Code.gs` — Google Apps Script backend (7 tabs, 6 official RSS feeds, MD5 dedup, daily 6:00 AM IST trigger, optional `ai_assist` proxy).
- `sw.js` — Versioned Service Worker (`job-prep-v27`) excluding `?action=` dynamic API calls from cache.
- `manifest.json` — Installable PWA manifest (`#040611` theme, relative paths).
- `.github/workflows/` — `qa.yml` and `deploy.yml` (Node 20 syntax checks + asset validation + clean `_site/` deploy).
- `legacy/` — Archived pre-redesign root files (excluded from Pages `_site/`).

## CSS Layering & Z-Index Contract

- `--z-bg: 0` (aurora orbs)
- `--z-base: 1` (`.app-shell`)
- `--z-topbar: 30`
- `.mobile-bottom-nav`: `42`
- `--z-backdrop: 55` (translucent drawer backdrop)
- `--z-sidebar: 60` (navigation drawer — always above backdrop)
- `--z-modal: 80`
- `--z-zen: 100`
- `.exam-fs-overlay`: `120` (full-screen mock engine)
- `--z-toast: 130`
