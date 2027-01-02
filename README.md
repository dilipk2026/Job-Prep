<div align="center">

<img src="assets/readme/hero-banner.svg" alt="Job-Prep — Aurora 3D Glass Hero Banner" width="100%" />

<p>
  <a href="https://dilipk2026.github.io/Job-Prep/"><img src="https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-10b981?style=for-the-badge" alt="Live Demo on GitHub Pages" /></a>
  <img src="https://img.shields.io/badge/Release-v2.0.0%20EdTech%20SaaS-635bff?style=for-the-badge" alt="Release v2.0.0" />
  <img src="https://img.shields.io/badge/Stack-HTML5%20%7C%20CSS3%20%7C%20Vanilla%20JS-22d3ee?style=for-the-badge" alt="Tech Stack" />
  <img src="https://img.shields.io/badge/Sync-Google%20Sheets%20v8%20%2B%20RSS-3b82f6?style=for-the-badge" alt="Google Sheets Sync" />
  <img src="https://img.shields.io/badge/PWA-Offline%20Ready%20(v89)-34d399?style=for-the-badge" alt="Offline PWA" />
</p>

<p>
  <a href="https://dilipk2026.github.io/Job-Prep/"><strong>Open Live App &rarr;</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="admin.html"><strong>Owner CMS Studio &rarr;</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="docs/JOB_PREP_MASTER_SUMMARY.md"><strong>v2.0 Master Summary &rarr;</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="docs/PRODUCTION_AUDIT_V2.md"><strong>Security &amp; QA Audit &rarr;</strong></a>
</p>

</div>

---

## Table of Contents

- [Project Introduction](#project-introduction)
- [Live Demo](#live-demo)
- [Feature Highlights (v2.0.0)](#feature-highlights-v200)
- [Design System & Multilingual Support](#design-system--multilingual-support)
- [Screenshots](#screenshots)
- [Mobile & Tablet Experience](#mobile--tablet-experience)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Installation](#installation)
- [Configuration](#configuration)
- [AI & Voice Integration](#ai--voice-integration)
- [Google Sheets & Optional Supabase Backend](#google-sheets--optional-supabase-backend)
- [PWA & Offline Support](#pwa--offline-support)
- [Security](#security)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Documentation Index & Support](#documentation-index--support)

---

## Project Introduction

**Job-Prep** is a free, offline-first competitive examination preparation platform built for **SSC (CGL, CHSL, MTS, GD), Railway (RRB NTPC, Group D, ALP), Banking (IBPS/SBI PO & Clerk), UPSC, and Uttar Pradesh Government Exams (UPPSC, UPSSSC PET, UP Police, UP Lekhpal, UP RO/ARO)**. It runs with **zero frameworks and zero build tools**, combining a clean EdTech SaaS & Aurora 3D Glass UI with real-data analytics, `1–3–7–21` spaced repetition, native Web Speech voice tools, multilingual **English / हिंदी / Hinglish** support, official portals, and offline PWA caching.

---

## Live Demo

- **GitHub Pages URL:** [https://dilipk2026.github.io/Job-Prep/](https://dilipk2026.github.io/Job-Prep/)
- **Owner Content Studio (`noindex`):** [admin.html](admin.html)
- **Interactive 3D Walkthrough:** [readme-gui.html](readme-gui.html)
- **Static Exam Landing Pages:** [SSC CGL](exams/ssc-cgl.html) &bull; [Railway NTPC](exams/railway-ntpc.html) &bull; [IBPS PO](exams/ibps-po.html) &bull; [UP Govt Exams](exams/up-govt-exams.html)

---

## Feature Highlights (v2.0.0)

<img src="assets/readme/feature-overview.svg" alt="Job-Prep Implemented Feature Pillars" width="100%" />

### Status Breakdown (Accurate to `main` / `job-prep-v89`)

| Status | Module / Capability | Details |
| :---: | :--- | :--- |
| **Available** | **Unified Dashboard & Next Best Action** | Customizable widgets, exam countdowns, daily goals & prioritized Next Action (`dashboard.js`) |
| **Available** | **My Exams, Overlap & Career Matcher** | 17 exams, syllabus checklists, multi-exam overlap, qualification finder & indicative track matcher (`my-exams.js`) |
| **Available** | **Exam Calendar & `.ics` Export** | Chronological agenda, same-day conflict detector & RFC 5545 `.ics` calendar export (`exam-calendar.js`) |
| **Available** | **Free Courses & YouTube Library** | 15 subjects, 4 beginner paths, verified public channels (`verified-courses.json`), Continue Learning (`course-videos.js`) |
| **Available** | **Full-Screen CBT Mock Engine** | 8 marking schemes (SSC/Bank/Rail/UP), 5-state palette, `beforeunload` guard, keyboard nav (`Arrows`/`M`), JSON report (`mock-engine.js`) |
| **Available** | **PYQ Bank & Verified Practice Generator** | 20+ exams, EN/HI toggle, adaptive parametric Math/Reasoning drills labeled `Generated Practice`, Wrong-Answer Notebook (`pyq-bank.js`, `practice-generator.js`) |
| **Available** | **Exam Intelligence & Concept Mastery** | Weighted Readiness (`0–100`), `>=3Q` explainable topic mastery profile & JSON export (`readiness-engine.js`, `concept-mastery.js`) |
| **Available** | **Analytics & Student Report Card** | `mean ± 1 SD`, speed-vs-accuracy quadrant, CSV / JSON / Print-PDF Student Report Card (`analytics-reports.js`, `report-card.js`) |
| **Available** | **Student Success & Selection Journey** | 12-stage journey tracker, private portfolio, personal goals, consent-gated stories w/ PII scan (`student-success.js`) |
| **Available** | **Community & Doubt Workbench** | 25 exam forums, 13 subject filters, private/public doubt drafts, group blueprints, solo focus rooms (`community.js`) |
| **Available** | **Interview Prep & Native Voice Tutor** | Web Speech input/TTS (`en-IN`/`hi-IN`), structure rubric, solo GD, 60s intro timer, `.txt` export, spoken quiz (`interview-studio.js`, `voice-tutor.js`) |
| **Available** | **Current Affairs, Schemes & GK Hub** | Official RSS (`PIB`/`RBI`/`AIR`), daily quiz, Static/Banking/UP GK, Govt Schemes & Reports ref tabs, digest JSON export (`current-affairs.js`, `gk-hub.js`) |
| **Available** | **Knowledge Vault, PDF Library & Formula Bank** | 25 MB IndexedDB PDF reader (zoom/fullscreen/bookmarks), rich notes, 12 verified Quant/Reasoning formula cards + 1-click SRS (`pdf-library.js`, `formula-bank.js`) |
| **Available** | **Govt Jobs, Scholarships & Age Checker** | 11 official portals, 6-step checklist, side-by-side comparison, private in-memory Age Checker (DOB never saved), 9 scholarship/free-course portals (`govt-jobs.js`, `scholarships.js`) |
| **Available** | **EN / हिंदी / Hinglish & Helpdesk** | Global language switcher, Devanagari typography, 18-group transliteration search, 24-term exam glossary, searchable FAQs & ticket drafts (`i18n.js`, `helpdesk.js`) |
| **Available** | **Gamification & Certificate** | 10 real XP levels, 14 badges, daily/weekly challenges, downloadable Milestone Certificate with honest disclaimer (`achievements.js`) |
| **Available** | **Owner CMS (`admin.html`)** | 13 tabs (Courses, PYQs, CA, Recruitment, Stories, Moderation, Tickets, Dry-Run Bulk Import, Quality Checker, Analytics & Health) |
| **External Setup** | **Google Sheets `Code.gs` v8** | Deploy latest `Code.gs` (`CourseVideos` 14-col tab + YouTube Atom RSS + `SHARED_SECRET`) to your Apps Script `/exec` URL |
| **External Setup** | **Multi-User Supabase Backend** | `16` ready-to-apply SQL migrations in `supabase/` (`103/103` tables RLS-enabled, `156` policies) |

See full per-module summary in [docs/JOB_PREP_MASTER_SUMMARY.md](docs/JOB_PREP_MASTER_SUMMARY.md).

---

## Design System & Multilingual Support

- **Themes:** `Light` (default for clean EdTech SaaS readability), `Aurora Dark`, `Midnight`, `AMOLED`, `Ocean`, and `Sunset`.
- **Accents & Motion:** `Violet`, `Cyan`, `Blue`, `Emerald` accents; `Full`, `Balanced`, `Reduced`, `Disabled` motion + `@media (prefers-reduced-motion: reduce)`.
- **Multilingual (`EN` / `हिंदी` / `Hinglish`):** Persistent guest-friendly `#topbarLangSelect`, Devanagari-safe line height (`1.6`), synchronized Mentor/Notification/Success preferences, 18-group transliteration search (`गणित` ↔ `ganit` ↔ `math`), and 24-term exam glossary.

---

## Screenshots

Genuine runtime screenshots can be placed in [`assets/screenshots/`](assets/screenshots/). No fabricated screenshots or mock PNGs are included in the repository.

---

## Mobile & Tablet Experience

- **Responsive Breakpoints (`320px–1920px+`):** Mobile/tablet slide-in drawer (`≤1024px`) with `44×44px` touch targets, `viewport-fit=cover` iOS safe-area padding, scrollable `.exam-cat-tabs` (`≤640px`), and floating desktop sidebar (`≥1025px`).
- **App Bottom Nav:** `Home`, `Courses`, `Practice`, `Planner`, `More` drawer toggle (`#mobileBottomNav`).

---

## Technology Stack

Zero frameworks, zero npm build dependencies:

- **Core:** HTML5, CSS3 (`24` files), Vanilla ES6+ JavaScript (`59` files across `js/` & `integrations/`), inline SVG.
- **Storage & Sync:** `localStorage` (Schema `v8` + recovery snapshots), IndexedDB (`jobPrepDocsDB` for PDFs), Google Apps Script (`Code.gs` v8), optional Supabase Postgres (`16` RLS migrations).
- **Offline & PWA:** `manifest.json` (4 deep-linked `#hash` shortcuts), `sw.js` (`job-prep-v89`, `103` cached assets), standalone `offline.html`.
- **CI/CD:** GitHub Actions (`.github/workflows/deploy.yml`) running `tests/qa-check.mjs` and deploying to GitHub Pages.

---

## Project Architecture

<img src="assets/readme/architecture.svg" alt="Job-Prep Architecture Diagram" width="100%" />

```mermaid
flowchart LR
    U["Browser (Desktop / Tablet / Mobile)"] --> H["index.html (22 SPA Views)"]
    H --> C["24 CSS Files (responsive.css last)"]
    H --> J["59 Vanilla JS Files (window.JobPrep + i18n)"]
    J --> S["storage.js (Schema v8) + IndexedDB PDFs"]
    J --> Y["sync.js + google-sheets.js"]
    Y --> G["Code.gs v8 (CourseVideos + RSS + Optional AI)"]
    A["admin.html (13-Tab Owner CMS)"] --> S
    H --> W["sw.js (job-prep-v89, 103 Assets + offline.html)"]
```

---

## Installation

No `npm install` or build step is required.

```bash
git clone https://github.com/dilipk2026/Job-Prep.git
cd Job-Prep
# Serve over HTTP (required for Service Worker & ES/PWA testing):
python -m http.server 8080
```

Full setup instructions: [docs/INSTALLATION.md](docs/INSTALLATION.md) &bull; [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

---

## Configuration

Works out of the box with zero login. Optional settings live in **Settings** (`#section-settings`): Theme, Accent, Layout, Motion, Language (`EN`/`हिंदी`/`Hinglish`), Quiet Hours, Notification Preferences, `Code.gs` Web App URL, and optional `SHARED_SECRET` (kept in `sessionStorage` inside `admin.html`).

---

## AI & Voice Integration

- **Local Rule-Based Study Mentor:** Analyzes real local tasks, mocks, SRS, and readiness with **zero API keys**.
- **Native Web Speech:** Explicit-permission `SpeechRecognition` (`en-IN`/`hi-IN`) & `SpeechSynthesis` inside Study Mentor and Interview Prep Studio; falls back cleanly to 100% offline text mode.
- **Optional HTTPS AI Proxy:** Configurable in `Code.gs` / Settings (`AI_API_KEY` stays strictly server-side).

---

## Google Sheets & Optional Supabase Backend

- **Single-Owner Sync:** `Code.gs` v8 manages Google Sheets tabs (`Dashboard`, `StudyLog`, `MockScores`, `CurrentAffairs`, `CourseVideos`, `Magazines`, `AppState`, `SyncLogs`) and scheduled RSS updates.
- **Multi-User Upgrade Path (`supabase/`):** `16` relational SQL migrations (**`103/103` tables RLS-enabled**, **`156` policies**) covering Auth isolation, Community, Admin RBAC, Student Success, i18n, Interview Privacy, Recruitment Intel, CBT Exam Sessions, Practice Gen, Helpdesk & BI.

---

## PWA & Offline Support

`manifest.json` and `sw.js` (**`job-prep-v89`**) pre-cache **`103`** assets (`0` missing, `0` uncached JS/CSS), bypass `?action=` / `token=` / `secret=` / `auth=` queries, route PWA `#hash` shortcuts directly, and provide a bilingual `offline.html` fallback.

---

## Security

- `0` hardcoded API keys or passwords; `0` `eval()` / `new Function()` / `document.write()` / `.outerHTML`.
- `0` `target="_blank"` anchors lacking `rel="noopener"`; HTML escaping via `escapeHtml()`, URL validation via `safeUrl()`, prototype-pollution stripping via `stripDangerousKeys()`.
- `robots.txt` disallows `/admin.html` & `/offline.html`; both carry `noindex, nofollow`.
- DOB in the Age Eligibility Checker is never stored (`govt-jobs.js`).

---

## Deployment

Automated via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) on push/PR to `main`: runs `node tests/qa-check.mjs` (JSON/XML validity, unique HTML IDs, local refs, `sw.js` asset completeness, security scan, `helpers.js` unit tests, and Supabase SQL RLS completeness), stages `_site/`, and deploys to GitHub Pages.

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

---

## Documentation Index & Support

| Guide | Purpose |
| :--- | :--- |
| [JOB_PREP_MASTER_SUMMARY.md](docs/JOB_PREP_MASTER_SUMMARY.md) | Complete `v2.0.0` (`job-prep-v89`) platform & SQL inventory |
| [JOB_PREP_V2_RELEASE.md](docs/JOB_PREP_V2_RELEASE.md) | Version 2.0 ecosystem architecture & honest boundaries |
| [PRODUCTION_AUDIT_V2.md](docs/PRODUCTION_AUDIT_V2.md) | Full security, integrity, SEO & bundle audit |
| [ADMIN_BACKEND_ARCHITECTURE.md](docs/ADMIN_BACKEND_ARCHITECTURE.md) | Owner CMS vs Supabase RBAC blueprint |
| [INSTALLATION.md](docs/INSTALLATION.md) | Prerequisites, cloning & running locally |
| [GOOGLE_SHEETS.md](docs/GOOGLE_SHEETS.md) | `Code.gs` tabs, triggers & setup |
| [SUPABASE_AUTH_SETUP.md](docs/SUPABASE_AUTH_SETUP.md) | Optional multi-user Postgres RLS setup |
| [PWA_OFFLINE.md](docs/PWA_OFFLINE.md) | Service Worker & offline caching strategy |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | GitHub Actions & Pages publishing |
| [SECURITY.md](docs/SECURITY.md) | Security audit notes & secret handling |

For issues or suggestions, open a GitHub issue in [`dilipk2026/Job-Prep`](https://github.com/dilipk2026/Job-Prep/issues).
