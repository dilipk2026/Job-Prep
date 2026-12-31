<div align="center">

<img src="assets/readme-hero.svg" alt="Job Prep — Exam Preparation Workspace" width="100%" />

<h1>Job Prep — Exam Preparation Workspace</h1>
<p><strong>SSC CGL &bull; Banking &bull; Railways</strong> — A modern, midnight-glassmorphism exam preparation &amp; productivity platform built with pure HTML5, CSS3, Vanilla JavaScript, LocalStorage, automated Google Sheets sync (<code>Code.gs</code> v7), and offline PWA support.</p>

<p>
  <a href="https://dilipk2026.github.io/Job-Prep/"><strong>🌐 Open Live App &rarr;</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="https://dilipk2026.github.io/Job-Prep/readme-gui.html"><strong>Interactive 3D GUI Guide &rarr;</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="index.html"><strong>Local Entry &rarr;</strong></a>
</p>

<p>
  <a href="https://dilipk2026.github.io/Job-Prep/"><img src="https://img.shields.io/badge/Live-GitHub%20Pages-10b981?style=for-the-badge" alt="Live on GitHub Pages" /></a>
  <img src="https://img.shields.io/badge/Release-v26%20Aurora%203D%20Glass-06b6d4?style=for-the-badge" alt="Release v26" />
  <img src="https://img.shields.io/badge/Stack-HTML5%20%7C%20CSS3%20%7C%20Vanilla%20JS-22d3ee?style=for-the-badge" alt="Tech Stack" />
  <img src="https://img.shields.io/badge/Sync-Google%20Sheets%20v7-8b5cf6?style=for-the-badge" alt="Google Sheets Sync v7" />
  <img src="https://img.shields.io/badge/Frameworks-Zero-0ea5e9?style=for-the-badge" alt="Zero Frameworks" />
</p>

<p><strong>Live URL:</strong> <a href="https://dilipk2026.github.io/Job-Prep/">https://dilipk2026.github.io/Job-Prep/</a></p>

</div>

---

## Highlights

- **Aurora 3D Glass UI** — Dark obsidian (`#040611`) canvas with animated violet & cyan aurora lighting, glossy translucent 3D glass cards with specular sheen, pointer-tracking 3D hover tilt (`prefers-reduced-motion` safe), floating detached glass navigation docks, smooth 3D view transitions, and 4 themes (`Midnight`, `Ocean`, `Sunset`, `Daylight`) plus optional **Auto Day/Night Theme**.
- **Zero Frameworks & Zero Build Step** — Uses a shared `window.JobPrep` namespace so it works identically on **GitHub Pages**, `localhost`, and direct `file://` URLs (22 CSS files and 43 JS files, including `integrations/google-sheets.js`).
- **v25 Master Platform Upgrades** — Customizable Dashboard widgets (show/hide, drag-and-drop & ↑/↓ reorder, `1×`/`2×` resize, save/reset), Full-Screen Section-Timed Mock Test Engine (auto-save, negative marking, auto-submit, solving time), empty-start **PYQ Question Bank** (CSV/JSON import + template, filters, bookmarks, custom tests), auto-capturing **Wrong Answer Notebook** (→ SRS flashcards & revision tests), expanded **Speed Challenge** (Math, Reasoning & Vocab with per-mode bests), **8 Exam Command tracks** (`SSC CGL`, `Banking`, `Railways`, `UPSC`, `State PSC`, `Defence`, `Teaching`, `Custom`), **Aurora Dark / Midnight / AMOLED / Light** themes + Accent picker (`Violet / Cyan / Blue / Emerald`) + Layout & Motion controls + Gamification toggle, Flashcard & Vault JSON import/export, pre-upgrade recovery snapshot (`Schema v8`), and optional HTTPS backend AI Study Mentor proxy (`Code.gs` Script Properties, zero frontend API keys).
- **Fully Responsive (`320px → 1920px+`)** — Fluid `clamp()` typography, collapsible desktop sidebar, slide-in mobile drawer with close button and background scroll lock, floating mobile capsule bottom navigation, responsive charts/tables/popovers/modals, `min-width: 0` grid containment, and mobile GPU blur/tilt optimization.
- **100% Local, Explainable Study Intelligence** — Rule-based **Exam Readiness Score (0–100)**, **Smart Insights**, **Recommendations**, **Personalised Daily Planner**, **Consistency Intelligence**, and **Weak-Topic Detection** computed strictly from your own data (zero external AI calls, zero fabricated metrics).
- **Cloud Sync & Offline PWA** — Automated daily **6:00 AM IST** Current Affairs RSS fetching (6 official PIB/RBI/AIR feeds, 20-col `CurrentAffairs` tab), debounced two-way **Google Sheets (`Code.gs` v7)** sync with `SyncLogs` audit trail, startup hydration (`?action=all`), conflict guard, optional browser-only `SHARED_SECRET` token, offline retry queue, `manifest.json`, and Service Worker (`sw.js` `job-prep-v26`) with in-app update toast.

---

## Application Sections (17 Views)

| # | Section | Key Features |
| :- | :--- | :--- |
| 1 | **Dashboard** | Welcome hero, XP/Rank bar, Daily Goal ring, 4 KPI cards, **Exam Readiness Score (0–100)**, **Smart Insights**, **Smart Recommendations**, Exam Countdowns, Today's Schedule, mini Focus Timer, Quick Actions, Weekly Bars & Subject Readiness |
| 2 | **My Timetable** | Mon–Sat 2h rotation + Sunday 6h rotating mock (`SSC CGL → Banking → Railways`), direct completion checkboxes, full custom session CRUD, weekly calendar, and **Personalised Daily Study Planner** (confirms before updating timetable) |
| 3 | **Study Tasks** | Create/Edit/Delete tasks, priorities, due dates, alarms, live search, `All / Pending / Completed / Overdue / With Alarm` filters, recurring habits, **Tomorrow's Top 3 Priorities**, and Study & Mistake Notes (`→ To SRS`) |
| 4 | **Focus Studio** | Background-tab-accurate Pomodoro ring (`endAt` timestamp math), custom duration (`1–240m`), live tab countdown, **`+1 Distraction` & Focus Quality %**, **30s Reflection Modal**, ambient Web Audio soundscapes, **4-4-4 Breathing Reset / 20-20-20 Eye Guard**, **Speed Math Trainer**, **Zen Focus Room (`F`)**, and **Paper Mock Clock & Scratchpad** |
| 5 | **Mock Tests** | `SSC CGL / Banking / Railways` filters, subject-wise marks (auto-summed score), **Section Time-Split (`Marks/Min`)**, attempt-over-attempt deltas (`▲`/`▼`), SVG trend chart, **Advanced Mock Analytics**, portal links, history table & Sheet sync |
| 6 | **Current Affairs** | Verified official RSS feed (`PIB`, `RBI`, `AIR` via `Code.gs`) with one-click **`+ Save`** & **`+ SRS`**, log form, search/category/unread/bookmark filters, read/revised toggles, **Daily Quiz**, and **CBT Timed Mini-Quiz** (with negative marking) |
| 7 | **Flashcards** | 3D flip-card deck with Create/Edit/Delete modal, mastery progress bar, subject & difficulty filters, **`🔊 Listen` (Web Speech API)** read-aloud, and Know / Don't Know actions wired to SRS |
| 8 | **Revision Hub** | Spaced repetition (**1–3–7–21 days**), duplicate prevention, overdue sorting, **`Reschedule Missed`**, mastered archive, revision history, and **Revision Intelligence & 7-Day Workload Forecast** |
| 9 | **Weak Areas** | Auto-detected heatmap (Red / Orange / Yellow / Green) combining mock weak sections & active SRS cards, manual severity overrides, one-click `+ Add Task` / `Start 45m`, and **PYQ & Error Log Tracker** (`Concept Gap / Silly Mistake / Time Pressure / Guess`) |
| 10 | **Analytics** | 7-day completion bars, 14-day focus trend, monthly 4-week trend, mock score history, readiness progression, subject-wise bars, 30-day **Consistency Intelligence**, 28-day heatmap, **Achievements**, and **Printable Weekly Review Sheet** |
| 11 | **Resources** | Official exam portals, exam-filterable free monthly EN/HI magazines (two-way Sheet sync), **Formula & Static GK Cheat-Sheet Vault** (pin/search), **Daily English Vocabulary Builder** (`+ SRS`), and **Mnemonics Board** |
| 12 | **Exam Command** | Independent workspaces for **SSC CGL**, **Banking**, and **Railways**: countdown, **3-Phase Milestones**, readiness score, **10-chapter topic syllabus checklist**, **Target Score & Cutoff Planner**, mock history, and **Exam-Day Document Checklist** |
| 13 | **Settings** | Profile preferences, first-run onboarding re-launcher, 4 themes + **Auto Day/Night**, Push Notifications & daily alarm with 3 Web Audio tones, JSON backup/restore + **SRS CSV Import**, **Backup Reminder Badge**, PWA install, and **Google Sheets v6** sync controls & log |

---

## Project Structure

```text
Job-Prep/
├── index.html                        # Production 17-view Aurora 3D Glass app (+ SEO / Open Graph meta)
├── manifest.json                     # PWA install manifest (#040611 theme & relative paths)
├── sw.js                             # Offline Service Worker (job-prep-v23, 68 cached shell entries)
├── Code.gs                           # Google Apps Script v7 backend (6 AM IST trigger, 7 tabs, optional SHARED_SECRET)
├── robots.txt                        # Crawler configuration
├── .nojekyll                         # Disables Jekyll processing on GitHub Pages
├── readme-gui.html                   # Interactive 3D GUI walkthrough
├── README.md                         # Project documentation
├── .github/workflows/
│   ├── deploy.yml                    # QA validation + clean _site/ GitHub Pages deploy
│   └── qa.yml                        # Continuous syntax, ID & asset checks on push/PR
├── assets/
│   ├── icon.svg / icon-192.png / icon-512.png / readme-hero.svg
│   ├── icons/                        # Reserved folder (.gitkeep)
│   ├── illustrations/                # Reserved folder (.gitkeep)
│   ├── images/                       # Reserved folder (.gitkeep)
│   └── logos/                        # Reserved folder (.gitkeep)
├── css/
│   ├── reset.css / variables.css / global.css / glassmorphism.css
│   ├── layout.css / components.css / animations.css / responsive.css / print.css
│   └── sections/
│       ├── dashboard.css / timetable.css / tasks.css / focus.css
│       ├── mock-tests.css / current-affairs.css / revision.css
│       └── analytics.css / resources.css / intelligence.css
├── integrations/
│   └── google-sheets.js              # Code.gs v7 client (CORS GET/POST + JSONP fallback)
├── js/
│   ├── app.js / navigation.js / storage.js / notifications.js / sync.js / components.js
│   ├── utils/
│   │   └── helpers.js / date-utils.js / chart-utils.js
│   └── modules/
│       ├── dashboard.js / timetable.js / tasks.js / focus-timer.js
│       ├── mock-tests.js / current-affairs.js / flashcards.js / revision.js
│       ├── weak-areas.js / analytics.js / resources.js
│       ├── readiness-engine.js / recommendation-engine.js / study-planner.js
│       ├── performance-analysis.js / consistency-engine.js / revision-intelligence.js
│       ├── exam-command-center.js / smart-insights.js / achievements.js
│       ├── speed-math.js / error-log.js / cbt-quiz.js
│       └── command-palette.js / study-vault.js / study-extras.js
└── legacy/                           # Archived pre-redesign root files (safe rollback reference)
    └── app.js / current-affairs.js / features.js / focus-lab.js / responsive.css / styles.css / ui-rebuild.css
```

---

## Architecture & Data Compatibility

- **Real-Time Sync Flow:** `index.html` + `js/sync.js` → debounced `POST` (`no-cors`, `{ entries }` batch for study days, typed payloads for mocks/CA/magazines/`appstate`) → `Code.gs` v7 (`Dashboard`, `StudyLog`, `MockScores`, `CurrentAffairs`, `Magazines`, `AppState`, `SyncLogs`). Read calls use `GET` CORS (`?action=all | ca | ca_feed | mocks | mags | appstate | get`) with automatic JSONP fallback.
- **Exam Readiness Formula:** Weighted sum across `Mock Performance (30%)`, `Subject Coverage (20%)`, `Revision Completion (20%)`, `Study Consistency (15%)`, and `Accuracy Improvement (15%)`. Requires at least 2 active signals before showing a composite score; otherwise displays `"Not enough data"`. *(Indicative tracking metric, not a prediction of exam results.)*
- **Preserved `localStorage` Keys:** All original `examTracker_*` keys are preserved verbatim with non-destructive schema migration (`examTracker_schemaVersion_v7`) and additive keys for newer features (`v8`–`v11`).

---

## Deployment (GitHub Pages)

1. Push your changes to `main`:
   ```bash
   git add -A
   git commit -m "Release Job Prep v18"
   git push origin main
   ```
2. Open **Repository → Settings → Pages → Source** and select **GitHub Actions**.
3. The [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) workflow automatically validates `manifest.json`, runs `node --check` on all 39 JS files, verifies HTML IDs and relative paths, stages `_site/` (excluding `legacy/`), and deploys to:
   `https://dilipk2026.github.io/Job-Prep/`

---

## Google Sheets Setup (`Code.gs` v7 — Automated 6:00 AM IST)

<details>
<summary><strong>Click to expand step-by-step setup &amp; authorization</strong></summary>

1. Open your Google Sheet → **Extensions → Apps Script**.
2. Replace `Code.gs` with [`Code.gs`](Code.gs) from this repository and save (`Ctrl + S`).
3. **Run `setupDailyTrigger()` once** from the Apps Script toolbar and authorize access:
   - Sets spreadsheet timezone to **`Asia/Kolkata`**.
   - Auto-creates/preserves **`Dashboard`**, **`StudyLog`**, **`MockScores`**, **`CurrentAffairs` (20 columns)**, **`Magazines`**, **`AppState`**, and **`SyncLogs`**.
   - Installs a **single non-duplicate daily 6:00 AM IST trigger** for `autoFetchDailyCAToSheet()`.
4. *(Optional Security)* Set `SHARED_SECRET` near the top of `Code.gs` if you want token protection on your `/exec` URL.
5. Deploy:
   - **Existing deployment:** **Deploy → Manage deployments → Edit → Version: New version → Deploy** (keeps the same `/exec` URL).
   - **New deployment:** **Deploy → New deployment → Web app → Execute as: Me → Who has access: Anyone → Deploy**.
6. Verify `SHEET_CONFIG.scriptUrl` in [`integrations/google-sheets.js`](integrations/google-sheets.js) matches your `/exec` URL.

</details>

---

## Keyboard Shortcuts

- **`Ctrl + K` / `⌘ + K`** — Open Command Palette (jump to any section or run quick actions)
- **`Space`** — Start / Pause Pomodoro timer (while inside **Focus Studio**)
- **`F`** — Toggle full-screen **Zen Focus Room**
- **`Esc`** — Close modals, Command Palette, Zen Room, Paper Mock Clock, or mobile drawer

---

## Verification & Local Notes

- **Verified locally (static checks):** 535 unique HTML IDs (0 duplicates), 17/17 balanced sections, 99/99 articles, 643/643 divs, 23/23 forms, 231/231 buttons, 0 `U+FFFD` replacement bytes, `responsive.css` loaded last across 22/22 balanced CSS files, 43 JS files (including `integrations/google-sheets.js`) + `Code.gs`, 69/69 HTML relative refs valid, 73/73 `sw.js` (`job-prep-v26`) entries valid, valid `manifest.json`, 0 security flags, and only dynamically injected `pwaUpdateToast`/`pwaReloadBtn`/`mockFsRevealBox`/`mentorSaveDraftsBtn` IDs outside static HTML.
- **Automated CI:** [`.github/workflows/qa.yml`](.github/workflows/qa.yml) and [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) run full `node --check` validation on every push to `main`.
- **Browser Note:** Live multi-viewport rendering checks & Lighthouse require Chrome DevTools MCP or an interactive browser. Push notifications, Service Worker registration, and PWA installation require `https://` (GitHub Pages) or `http://localhost`. On `file://`, Web Audio alarms and on-screen modals continue to work.
