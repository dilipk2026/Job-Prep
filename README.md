<div align="center">

<img src="assets/readme/hero-banner.svg" alt="Job-Prep — Aurora 3D Glass Hero Banner" width="100%" />

<p>
  <a href="https://dilipk2026.github.io/Job-Prep/"><img src="https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-10b981?style=for-the-badge" alt="Live Demo on GitHub Pages" /></a>
  <img src="https://img.shields.io/badge/Release-v1.0.0%20EdTech%20SaaS-635bff?style=for-the-badge" alt="Release v1.0.0" />
  <img src="https://img.shields.io/badge/Stack-HTML5%20%7C%20CSS3%20%7C%20Vanilla%20JS-22d3ee?style=for-the-badge" alt="Tech Stack" />
  <img src="https://img.shields.io/badge/Sync-Google%20Sheets%20%2B%20RSS-3b82f6?style=for-the-badge" alt="Google Sheets Sync" />
  <img src="https://img.shields.io/badge/PWA-Offline%20Ready-34d399?style=for-the-badge" alt="Offline PWA" />
</p>

<p>
  <a href="https://dilipk2026.github.io/Job-Prep/"><strong>Open Live App &rarr;</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="readme-gui.html"><strong>Interactive 3D Guide &rarr;</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="docs/INSTALLATION.md"><strong>Install Guide &rarr;</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="docs/FEATURES.md"><strong>Feature Reference &rarr;</strong></a>
</p>

</div>

---

## Table of Contents

- [Project Introduction](#project-introduction)
- [Live Demo](#live-demo)
- [Feature Highlights](#feature-highlights)
- [Aurora 3D Glass Design](#aurora-3d-glass-design)
- [Screenshots](#screenshots)
- [Mobile & Tablet Experience](#mobile--tablet-experience)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Installation](#installation)
- [Configuration](#configuration)
- [AI Integration](#ai-integration)
- [Google Sheets Integration](#google-sheets-integration)
- [PWA & Offline Support](#pwa--offline-support)
- [Security](#security)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Roadmap](#roadmap)
- [Changelog](#changelog)
- [License](#license)
- [Documentation Index & Support](#documentation-index--support)

---

## Project Introduction

**Job-Prep** is a local-first competitive examination preparation and productivity workspace built for **SSC CGL, Banking, Railways, UPSC, State PSC, Defence, Teaching**, and custom exam tracks. It runs with **zero frameworks and zero build tools**, combining a futuristic **Aurora 3D Glass** interface with real-data study analytics, spaced repetition (`1–3–7–21`), automated official Current Affairs RSS syncing via Google Apps Script (`Code.gs`), and offline PWA support.

---

## Live Demo

- **GitHub Pages URL:** [https://dilipk2026.github.io/Job-Prep/](https://dilipk2026.github.io/Job-Prep/)
- **Interactive 3D Walkthrough:** [readme-gui.html](readme-gui.html)
- **Local Entry Point:** [index.html](index.html)

> **Branch note:** `v24–v37` Aurora 3D Glass releases are committed on `feature/aurora-3d-redesign`. Merge and push to `main` to publish `v37` to GitHub Pages.

---

## Feature Highlights

<img src="assets/readme/feature-overview.svg" alt="Job-Prep v27 Implemented Feature Pillars" width="100%" />

### Status Breakdown (Accurate to Codebase `v27`)

| Status | Feature | Details |
| :---: | :--- | :--- |
| **Available** | **Customizable Dashboard** | 8 drag-and-drop & `↑/↓` reorderable widgets, `1×`/`2×` span resize, show/hide pool, save & restore default |
| **Available** | **Full-Screen Mock Engine** | Multi-section CBT overlay, per-section timers, negative marking, mark for review, auto-save/resume, auto-submit, `s/Q` solving time |
| **Available** | **PYQ Question Bank** | Empty-start (zero fabricated questions), CSV template, CSV/JSON import & export, 6 filters, solutions, notes, custom test launcher |
| **Available** | **Wrong Answer Notebook** | Auto-captures incorrect answers from Mocks & CBT quizzes, tracks repeat counts, runs revision tests, converts directly to SRS |
| **Available** | **Smart Revision & Flashcards** | `1–3–7–21` day SRS, overdue/urgency tracking, 3D flip cards, voice read-aloud, JSON import/export |
| **Available** | **Speed Challenge** | Timed Math, Reasoning (series & alphabet codes), and Vault Vocabulary drills with per-mode personal bests |
| **Available** | **Study Planner & Focus Studio** | Daily planner, **Monthly Study Calendar**, Mon–Sat rotation timetable, Pomodoro (`endAt` accurate), Zen room, ambient Web Audio |
| **Available** | **Current Affairs Center** | Official RSS (`PIB`, `RBI`, `AIR`), search, category/date/unread/bookmark & **Monthly Compilation (`YYYY-MM`)** filters, quiz |
| **Available** | **Analytics & Intelligence** | 7d/14d/monthly charts, 28d heatmap, **Mock Engine Speed vs Accuracy**, rule-based Readiness (`0–100`), 8 exam command tracks |
| **Available** | **Knowledge Vault & Gamification** | Formulas, Static GK, Vocab Builder, Mnemonics, JSON export; optional XP, streaks & badges toggle |
| **Available** | **Rule-Based Mentor + Note Tools** | Local study analysis + extractive **Notes Summarizer** & **Flashcard Draft Extractor** (`Term: Definition` &rarr; SRS) |
| **External Setup** | **Google Sheets `v7+` Sync** | Code ready in `Code.gs` (7 tabs, 6 AM IST trigger). Live `/exec` URL still needs redeploy from `v5` to `v7+` |
| **External Setup** | **Optional Remote AI Proxy** | `Code.gs` `ai_assist` + HTTPS Settings endpoint ready; requires user-supplied Script Properties (`AI_API_KEY`, `AI_ENDPOINT_URL`) |
| **Pending** | **Live Browser Screenshots & Lighthouse** | `assets/screenshots/` prepared; capture pending live Chrome DevTools connection |

See full per-module details in [docs/FEATURES.md](docs/FEATURES.md).

---

## Aurora 3D Glass Design

- **Themes:** `Aurora Dark` (`#080B18` / `#0D1224`), `Midnight`, `AMOLED` (`#000000`), and `Light` (legacy `ocean`/`sunset` preserved).
- **Accents:** Orthogonal `Violet` (`#8B5CF6`), `Cyan` (`#22D3EE`), `Blue` (`#3B82F6`), and `Emerald` (`#34D399`) overrides.
- **Layout Modes:** `Floating Glass`, `Expanded Sidebar`, and `Compact Sidebar` on desktop (`≥1025px`).
- **Motion Controls:** `Full Aurora`, `Balanced`, `Reduced`, and `Disabled` — plus automatic `prefers-reduced-motion` and mobile GPU blur optimization.
- **3D Micro-Interactions:** Specular glass sheen, pointer-tracking card tilt (disabled on coarse touch devices), animated violet/cyan aurora glows, and smooth `cubic-bezier` view transitions.

---

## Screenshots

Genuine runtime screenshots will be stored in [`assets/screenshots/`](assets/screenshots/) (`dashboard.png`, `mobile-dashboard.png`, `tablet-dashboard.png`, `mock-tests.png`, `analytics.png`, `revision-hub.png`).

> **Integrity note:** Live Chrome DevTools capture was not connected during this session, so **no fabricated screenshots or mock PNGs** have been added. Open the app in Chrome/Edge DevTools (`Ctrl+Shift+M`) to capture and drop real PNGs into `assets/screenshots/`.

---

## Mobile & Tablet Experience

- **Breakpoint split:** Smartphones & tablets (`320px–1024px`, portrait & landscape) use a full-height Aurora glass slide-in drawer; desktops (`≥1025px`) retain the floating glass sidebar.
- **Hamburger menu (`v24`):** Single `#mobileMenuBtn` with smooth **hamburger-to-X** animation, **`44×44px`** minimum touch target (also on `#sidebarCloseBtn`), proper stacking (`topbar: 30 < backdrop: 55 < sidebar: 60`), `html`/`body` background scroll lock, touch-scrollable drawer (`touch-action: pan-y`), Escape/backdrop/nav close, and duplicate-listener guard.
- **Mobile polish:** Fluid `clamp()` typography, floating bottom quick-nav (`≤640px`), fixed-inset popovers, compact `#plannerMonthlyCal` cells (`≤520px`), and GPU blur reduction (`≤768px`).
- **Verification status:** CSS/HTML verified across `22/22` balanced stylesheets; live viewport emulation (`320px–1920px`) is pending browser connection.

---

## Technology Stack

Verified directly from repository files (zero npm packages or frontend frameworks):

- **Core:** HTML5, CSS3 (Grid, Flexbox, Custom Properties, `clamp()`, `backdrop-filter`), Vanilla JavaScript (`ES6+`), inline SVG.
- **Storage & Sync:** Browser `localStorage` (Schema `v8` + pre-upgrade recovery snapshot), JSON/CSV import & export, Google Sheets API via **Google Apps Script (`Code.gs`)**.
- **Offline & PWA:** Web App Manifest (`manifest.json`), versioned Service Worker (`sw.js` `job-prep-v37`, `79` cached shell assets).
- **CI/CD & Hosting:** GitHub Actions (`qa.yml`, `deploy.yml`), GitHub Pages.

---

## Project Architecture

<img src="assets/readme/architecture.svg" alt="Job-Prep v27 Architecture Diagram" width="100%" />

```mermaid
flowchart LR
    U["Browser (Desktop / Tablet / Mobile)"] --> H["index.html (17 SPA Views)"]
    H --> C["23 CSS Files (responsive.css last)"]
    H --> J["48 Vanilla JS Modules (window.JobPrep)"]
    J --> S["storage.js (Schema v8 + IndexedDB PDFs)"]
    J --> Y["sync.js + google-sheets.js"]
    Y --> G["Code.gs (7 Tabs + 6 AM IST RSS + Optional AI)"]
    H --> W["sw.js (job-prep-v37, 79 Assets)"]
```

Deep dive: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) &bull; [docs/DATA_STORAGE.md](docs/DATA_STORAGE.md).

---

## Installation

No `npm install` or build step is required.

```bash
git clone https://github.com/dilipk2026/Job-Prep.git
cd Job-Prep
# Open with VS Code Live Server, or any static HTTP server:
python -m http.server 8080
```

Full setup instructions: [docs/INSTALLATION.md](docs/INSTALLATION.md) &bull; [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

---

## Configuration

Works out of the box with zero configuration. Optional customization lives in **Settings**: Themes, Accent Colors, Desktop Layout, Animation Level, Gamification Toggle, Auto Day/Night Theme, Optional Sync `SHARED_SECRET`, and Optional AI HTTPS Endpoint.

Full reference: [docs/CONFIGURATION.md](docs/CONFIGURATION.md).

---

## AI Integration

Job-Prep ships with a **local, rule-based Study Mentor** (plus local Notes Summarizer & Flashcard Draft Extractor) requiring **no API keys**. An optional **HTTPS backend proxy** (`Code.gs` `ai_assist`) can be configured using Apps Script **Script Properties** (`AI_API_KEY`, `AI_ENDPOINT_URL`) with `12s` timeout, `10/min` rate limit, and automatic non-AI fallback.

Full guide: [docs/AI_INTEGRATION.md](docs/AI_INTEGRATION.md).

---

## Google Sheets Integration

`Code.gs` auto-creates and syncs 7 tabs (`Dashboard`, `StudyLog`, `MockScores`, 20-col `CurrentAffairs`, `Magazines`, `AppState`, `SyncLogs`) and schedules daily **6:00 AM IST** RSS fetching (`PIB`, `RBI`, `AIR`) via `setupDailyTrigger()`.

Full setup & redeploy instructions: [docs/GOOGLE_SHEETS.md](docs/GOOGLE_SHEETS.md).

---

## PWA & Offline Support

`manifest.json` and `sw.js` (`job-prep-v27`) pre-cache **73** relative shell assets (verified HTTP `200` locally) while bypassing `?action=` API calls. In-app reload toast alerts users when updates install.

Full guide: [docs/PWA_OFFLINE.md](docs/PWA_OFFLINE.md).

---

## Security

- `0` hardcoded API keys or tokens; `0` `eval()` / `new Function()` / `document.write()`.
- `0` `target="_blank"` links missing `rel="noopener"`; HTML escaping via `escapeHtml()` and URL checks via `safeUrl()`.
- Prototype-pollution stripping on JSON imports (`stripDangerousKeys()`).
- Optional `SHARED_SECRET` and server-side `AI_API_KEY` via Apps Script Script Properties only.

Full audit notes: [docs/SECURITY.md](docs/SECURITY.md).

---

## Deployment

Automated via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) and [`.github/workflows/qa.yml`](.github/workflows/qa.yml) on push to `main` (validates `manifest.json`, runs `node --check` on all 43 JS files, checks HTML IDs & SW assets, stages `_site/` excluding `legacy/`, deploys to GitHub Pages).

Full instructions: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

---

## Roadmap

- Capture verified desktop, tablet, and mobile screenshots into `assets/screenshots/` once Chrome DevTools is connected.
- Run live Lighthouse & cross-browser QA across Chrome, Edge, Firefox, Safari, Android, and iOS.
- Redeploy live `Code.gs` Web App from `v5` to `v7+` with 6:00 AM IST trigger active.
- Merge `feature/aurora-3d-redesign` into `main` to publish `v27` live.

---

## Changelog

See [docs/CHANGELOG.md](docs/CHANGELOG.md) for the complete release history (`v20–v27`).

---

## License

No `LICENSE` file is currently present in this repository. All rights remain with the repository owner (`dilipk2026`) until an explicit license is added.

---

## Documentation Index & Support

| Guide | Purpose |
| :--- | :--- |
| [INSTALLATION.md](docs/INSTALLATION.md) | Prerequisites, cloning & running locally |
| [FEATURES.md](docs/FEATURES.md) | Complete module-by-module status & usage |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Directory structure, data flow & z-index contract |
| [DEVELOPMENT.md](docs/DEVELOPMENT.md) | Coding rules, namespace & branching workflow |
| [CONFIGURATION.md](docs/CONFIGURATION.md) | Themes, layout, motion & Script Properties |
| [AI_INTEGRATION.md](docs/AI_INTEGRATION.md) | Local rule-based tools & optional HTTPS AI proxy |
| [DATA_STORAGE.md](docs/DATA_STORAGE.md) | Schema `v8`, recovery snapshot & key groups |
| [CLOUD_SYNC_MULTI_DEVICE.md](docs/CLOUD_SYNC_MULTI_DEVICE.md) | Incremental sync, conflict handling & auth roadmap |
| [GOOGLE_SHEETS.md](docs/GOOGLE_SHEETS.md) | `Code.gs` tabs, 6 AM IST trigger & setup |
| [PWA_OFFLINE.md](docs/PWA_OFFLINE.md) | Service Worker (`job-prep-v37`) & offline strategy |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | GitHub Actions & Pages publishing |
| [SECURITY.md](docs/SECURITY.md) | Security audit notes & secret handling |
| [TESTING.md](docs/TESTING.md) | Executed QA metrics & pending browser tests |
| [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Common issues & rollback instructions |
| [CHANGELOG.md](docs/CHANGELOG.md) | Version history (`v20–v27`) |

For issues or suggestions, open a GitHub issue in [`dilipk2026/Job-Prep`](https://github.com/dilipk2026/Job-Prep/issues).
