<div align="center">

<img src="assets/readme-hero.svg" alt="Job Prep — Unified Exam Study Tracker" width="100%" />

<h1>Job Prep — Unified Exam Study Tracker</h1>
<p><strong>SSC CGL &bull; Banking &bull; Railways</strong> — Personal exam preparation &amp; productivity platform built with HTML5, CSS3, Vanilla JavaScript, LocalStorage, Google Sheets sync, and offline PWA support.</p>

<p>
  <a href="index.html"><strong>Launch Current App &rarr;</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="readme-gui.html"><strong>Open Interactive 3D GUI Guide &rarr;</strong></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Release-Production%20Ready-10b981?style=for-the-badge" alt="Production Ready" />
  <img src="https://img.shields.io/badge/Stack-HTML5%20%7C%20CSS3%20%7C%20Vanilla%20JS-22d3ee?style=for-the-badge" alt="Tech Stack" />
  <img src="https://img.shields.io/badge/Sync-Google%20Sheets%20v6-10b981?style=for-the-badge" alt="Google Sheets Sync v6" />
  <img src="https://img.shields.io/badge/Deploy-GitHub%20Pages-6366f1?style=for-the-badge" alt="GitHub Pages" />
</p>

</div>

> **Production Release Ready (`sw.js` `job-prep-v18`):** Includes GitHub Pages deployment workflow (`.github/workflows/deploy.yml`), CI validation (`.github/workflows/qa.yml`), `.nojekyll`, `robots.txt`, Open Graph / Twitter metadata, complete modular `css/` + `js/` + `integrations/` architecture, `Code.gs` v6 (with optional `SHARED_SECRET`), and safe `legacy/` archive. Live URL after enabling Pages: `https://dilipk2026.github.io/Job-Prep/`.

---

## 1. Design Vision

Transform **Job Prep** into a premium, modern exam preparation and productivity platform:

- **Visual style:** Premium glassmorphism UI over a deep midnight background (`#050816` / `#070b1a`)
- **Accent gradients:** Purple (`#a855f7`), violet (`#7c3aed`), indigo/blue (`#6366f1` / `#3b82f6`), and cyan (`#22d3ee`)
- **Surfaces:** Frosted glass cards with `backdrop-filter: blur(18px)` and subtle glowing borders
- **Motion & UX:** Smooth cubic-bezier transitions, reduced-motion support, modern typography (`Inter` + system fallbacks)
- **Responsiveness:** Mobile-first Grid/Flexbox layouts across ultrawide, desktop, tablet, and smartphone (with thumb-friendly bottom navigation)
- **Technology:** Strictly HTML5, CSS3, Vanilla JavaScript, CSS Grid/Flexbox, `localStorage`, Google Sheets (`Code.gs` v5), and PWA (`manifest.json` + `sw.js`) — zero frameworks

---

## 2. Project Structure (Redesigned)

```text
Job-Prep/
├── index.html                        # Active app (preserved in Stage 1; redesigned in Stage 2)
├── README.md                         # Architecture, migration plan & setup guide
├── manifest.json                     # PWA install manifest (preserved)
├── sw.js                             # Offline Service Worker (preserved; update cache list in Stage 2)
├── Code.gs                           # Google Apps Script v5 backend (preserved)
├── assets/
│   ├── images/                       # Photos & raster banners (.gitkeep)
│   ├── icons/                        # App & UI icons (.gitkeep)
│   ├── logos/                        # Brand & exam portal logos (.gitkeep)
│   └── illustrations/                # SVG illustrations & empty-state art (.gitkeep)
├── css/
│   ├── reset.css                     # Modern CSS reset, .hidden utility & reduced-motion
│   ├── variables.css                 # Midnight glassmorphism tokens & gradients
│   ├── global.css                    # Typography & midnight radial background
│   ├── glassmorphism.css             # .glass-panel, frosted blur & glowing border utilities
│   ├── layout.css                    # App shell, sidebar/topbar & grid layouts
│   ├── components.css                # Reusable buttons, badges, inputs, modals & toasts
│   ├── animations.css                # Keyframes, transitions & micro-interactions
│   ├── responsive.css                # Consolidated desktop/tablet/mobile breakpoints
│   └── sections/
│       ├── dashboard.css
│       ├── timetable.css
│       ├── tasks.css
│       ├── focus.css
│       ├── mock-tests.css
│       ├── current-affairs.css
│       ├── revision.css              # Shared by Revision Hub, Flashcards & Weak Areas
│       ├── analytics.css
│       └── resources.css
├── js/
│   ├── app.js                        # Bootstrapper & window.JobPrep namespace
│   ├── navigation.js                 # 12-section SPA router + legacy data-view aliases
│   ├── storage.js                    # Safe localStorage wrapper + preserved key registry
│   ├── notifications.js              # Web Audio alarms, reminders & Push Notifications
│   ├── sync.js                       # Debounced auto-sync, offline queue & sync log
│   ├── components.js                 # Reusable UI factories (toasts, modals, confetti)
│   ├── modules/
│   │   ├── dashboard.js
│   │   ├── timetable.js
│   │   ├── tasks.js
│   │   ├── focus-timer.js
│   │   ├── mock-tests.js
│   │   ├── current-affairs.js
│   │   ├── flashcards.js
│   │   ├── revision.js
│   │   ├── weak-areas.js
│   │   ├── analytics.js
│   │   └── resources.js
│   └── utils/
│       ├── helpers.js                # escapeHtml, debounce, CSV/JSON export helpers
│       ├── date-utils.js             # Weekday, ISO date, week number & countdown math
│       └── chart-utils.js            # Pure SVG line charts, bar charts & ring gauges
└── integrations/
    └── google-sheets.js              # Code.gs v5 GET/POST + JSONP fallback client
```

> **Preserved legacy root files during Stage 1:** `app.js`, `features.js`, `current-affairs.js`, `focus-lab.js`, `styles.css`, `ui-rebuild.css`, `responsive.css`, `readme-gui.html`, and existing files directly inside `assets/` (`icon-192.png`, `icon-512.png`, `icon.svg`, `readme-hero.svg`) remain untouched so the live app stays operational.

---

## 3. Existing Repository Audit & Migration Plan

### File-by-File Mapping

| Existing File | Size | Stage 1 Action | Stage 2 Action & Target Files |
| :--- | :--- | :--- | :--- |
| `Code.gs` | 737 lines | **Preserve** | Keep at root (Google Apps Script v5 backend: `StudyLog`, `MockScores`, `CurrentAffairs`, `Magazines`, `AppState`, `Dashboard`, live RSS feed) |
| `manifest.json` | 32 lines | **Preserve** | Update icon paths if icons move into `assets/icons/` |
| `sw.js` | 57 lines | **Preserve** | Bump `CACHE_NAME` and cache new `css/**`, `js/**`, and `integrations/**` assets |
| `index.html` | 1,262 lines | **Preserve** | **Refactor** into semantic 12-section glassmorphism shell loading modular `css/` & `js/` |
| `styles.css` | 3,259 lines | **Preserve** | **Split** into `css/reset.css`, `variables.css`, `global.css`, `glassmorphism.css`, `layout.css`, `components.css`, `animations.css`, `responsive.css`, and `css/sections/*.css` |
| `ui-rebuild.css` | 353 lines | **Preserve** | **Merge & Split** into `css/layout.css`, `css/glassmorphism.css`, and `css/sections/focus.css` |
| `responsive.css` | 384 lines | **Preserve** | **Move & Consolidate** into `css/responsive.css` |
| `app.js` | 3,406 lines | **Preserve** | **Split** into `js/app.js`, `storage.js`, `notifications.js`, `sync.js`, `components.js`, `utils/*`, `integrations/google-sheets.js`, and `modules/{dashboard,timetable,tasks,focus-timer,analytics}.js` |
| `features.js` | 966 lines | **Preserve** | **Split** into `js/navigation.js`, `sync.js`, `utils/{date-utils,chart-utils}.js`, and `modules/{dashboard,mock-tests,flashcards,revision,weak-areas,resources}.js` |
| `current-affairs.js` | 926 lines | **Preserve** | **Split** into `modules/{current-affairs,flashcards,resources}.js` + `integrations/google-sheets.js` |
| `focus-lab.js` | 381 lines | **Preserve** | **Split** into `modules/focus-timer.js` (ambient audio, Zen overlay, shortcuts), `modules/dashboard.js` (XP/Rank & quotes), and `js/components.js` (confetti & spotlight) |
| `readme-gui.html` | 42 KB | **Preserve** | Keep as optional interactive 3D GUI documentation portal |
| `assets/*.svg, *.png` | 4 files | **Preserve** | Keep for active links in Stage 1; move into `assets/icons/` & `assets/illustrations/` in Stage 2 (updating `manifest.json` & `sw.js`) |

> **Important working-tree note:** Existing local uncommitted modifications in `Code.gs`, `app.js`, `current-affairs.js`, `features.js`, `index.html`, `styles.css`, `sw.js` and untracked `focus-lab.js`, `responsive.css`, `ui-rebuild.css` were preserved verbatim and **not** reverted.

---

## 4. Main Website Sections (12-Section Architecture)

| # | Section | Legacy Location | CSS File | JS Module |
| :- | :--- | :--- | :--- | :--- |
| 1 | **Dashboard** | `#viewDashboard` (top overview, KPIs, D-Day, XP) | `css/sections/dashboard.css` | `js/modules/dashboard.js` |
| 2 | **My Timetable** | `#scheduleList` + weekly grid | `css/sections/timetable.css` | `js/modules/timetable.js` |
| 3 | **Study Tasks** | `#viewTodo` / `#todoSection` + habits + notes | `css/sections/tasks.css` | `js/modules/tasks.js` |
| 4 | **Focus Studio** | `#timerCard` + `#zenOverlay` + ambient sound | `css/sections/focus.css` | `js/modules/focus-timer.js` |
| 5 | **Mock Tests** | `#viewMocks` + portals + SVG chart | `css/sections/mock-tests.css` | `js/modules/mock-tests.js` |
| 6 | **Current Affairs** | `#viewCA` (daily log + live RSS feed) | `css/sections/current-affairs.css` | `js/modules/current-affairs.js` |
| 7 | **Flashcards** | `#caQuizBox` & SRS card reveal UI | `css/sections/revision.css` | `js/modules/flashcards.js` |
| 8 | **Revision Hub** | `#viewRevision` (1–3–7–21 SRS queue) | `css/sections/revision.css` | `js/modules/revision.js` |
| 9 | **Weak Areas** | Heatmap section inside `#viewRevision` | `css/sections/revision.css` | `js/modules/weak-areas.js` |
| 10 | **Analytics** | `#weeklyChart`, streak KPIs & exports | `css/sections/analytics.css` | `js/modules/analytics.js` |
| 11 | **Resources** | Magazine library & Quick Links | `css/sections/resources.css` | `js/modules/resources.js` |
| 12 | **Settings** | Theme select, alarm prefs, sync & backup | `css/components.css` *(shared)* | `js/app.js` / `js/sync.js` / `js/notifications.js` |

*(If desired in Stage 2, `css/sections/settings.css` and `js/modules/settings.js` can be added as dedicated files.)*

---

## 5. Preserved Features & Data Compatibility

### Core Features Kept Intact
1. **Unified Study Timetable** — Mon–Sat (2h rotating core subjects + alternating Vocab/Science) & Sunday (6h rotating mock: SSC CGL → Banking → Railways)
2. **Daily Task Management** — Auto-populated schedule tasks, custom tasks, recurring habits, `All / Pending / Completed / With Alarm` filters, and per-day study/mistake notes
3. **Pomodoro Focus Timer & Zen Mode** — SVG circular ring, presets (`10m / 25m / 45m / 60m`), `-5m / +5m`, auto-check on finish, ambient Web Audio soundscapes (`Rain`, `Library`, `Warm Drone`), and XP/confetti feedback
4. **Alarms & Notifications** — Daily scheduled alarm, per-task reminder modal, 5-minute snooze, `Start Task Timer Now`, Push Notifications, and 3 Web Audio tones (`Gentle Chime`, `Classic Beep`, `Double Bell`)
5. **Mock Test Tracking** — Mock portals/links CRUD, score/accuracy/percentile logging, SVG trend chart, and `MockScores` Sheet sync
6. **Current Affairs** — Live RSS feed (`PIB`, `RBI`, `AIR` via `Code.gs` v5), daily log with search/category/language/period filters, and `CurrentAffairs` Sheet sync
7. **Flashcards** — Interactive CA quiz cards & SRS reveal/grading deck
8. **Spaced Repetition (1–3–7–21 Days)** — Mistake queue with due counter, reveal/reset/advance controls, and `AppState` cloud sync
9. **Weak-Topic Heatmap** — Subject-wise weak-area tracking & Sunday priority indicator
10. **Exam Countdowns (D-Day)** — Manage target exams with live days remaining
11. **Google Sheets Sync (`Code.gs` v5)** — Debounced auto-sync (1.5s), offline retry queue, `Pull Sheet`, `Sync Week`, activity log, and hidden `SHEET_CONFIG.scriptUrl`
12. **Free Magazine Library & Quick Links** — Monthly English/Hindi PDF library & featured no-login publishers
13. **PWA & Offline Support** — Installable `manifest.json`, `sw.js` stale-while-revalidate caching, and CSV/JSON import & export

### Preserved `localStorage` Keys (`js/storage.js`)

- **Core (`app.js`):** `examTracker_tasks_v1_*`, `examTracker_notes_v2_*`, `examTracker_focus_v2_*`, `examTracker_theme_v1`, `examTracker_alarm_v1`, `examTracker_alarmLastKey_v1`, `examTracker_remLast_*`, `examTracker_sound_v2`, `examTracker_timerPrefs_v2`, `examTracker_autoSync_v2`, `examTracker_sheetMeta_v2`, `examTracker_lastSync_v1`, `examTracker_syncQueue_v2`, `examTracker_syncLog_v2`, `examTracker_mockOffset_v1`, `examTracker_habits_v3`
- **Features (`features.js`):** `examTracker_exams_v3`, `examTracker_quickLinks_v3`, `examTracker_mockLinks_v4`, `examTracker_mocks_v3`, `examTracker_srs_v3`
- **Current Affairs & Library (`current-affairs.js`):** `examTracker_currentAffairs_v4`, `examTracker_magazines_v6`

---

## 6. Architecture Decisions

1. **Zero-Build `window.JobPrep` Namespace:** Rather than native ES module `import`/`export` (which fail on `file://` due to browser CORS rules), modules attach cleanly to `window.JobPrep` — matching the existing `ExamTrackerBridge` / `ExamTrackerV3` / `ExamTrackerCA` pattern so the app works identically on **GitHub Pages**, `http://localhost`, and direct `file://`.
2. **Relative Paths Only:** All stylesheets, scripts, icons, and manifest entries use relative paths (`./css/...`, `./js/...`, `./assets/...`) so GitHub Pages project subpaths (`/Job-Prep/`) work seamlessly.
3. **Single-Source Event Binding:** Each module exposes an idempotent `init()` hook orchestrated once by `js/app.js` to avoid duplicate listeners.
4. **Hidden Apps Script Config:** `SHEET_CONFIG.scriptUrl` stays inside `integrations/google-sheets.js` rather than exposing raw deployment URL inputs in the public UI.

---

## 7. Google Sheets Sync Setup (`Code.gs` v5)

<details>
<summary><strong>Click to expand step-by-step setup</strong></summary>

1. Create a new Google Sheet (or open your existing tracker sheet).
2. Go to **Extensions → Apps Script**.
3. Paste the exact contents of [`Code.gs`](Code.gs) and save (`Ctrl + S`).
4. Deploy as **Web app** (*Execute as: Me*, *Who has access: Anyone*). If updating an existing deployment, use **Manage deployments → Edit → Version: New version**.
5. Copy the generated `/exec` URL and configure `SHEET_CONFIG.scriptUrl` (in `app.js` for the current live app, and in `integrations/google-sheets.js` during Stage 2).
6. Refresh the page — `Dashboard`, `StudyLog`, `MockScores`, `CurrentAffairs`, `Magazines`, and `AppState` tabs are auto-created and synced in the background.

</details>

---

## 8. Keyboard Shortcuts

- **`Space`** — Start / Pause the Block Countdown Timer (when not typing in a field)
- **`F`** — Toggle full-screen Zen Focus Room
- **`Esc`** — Close active Alarm, Reminder, Guide, or Zen Focus overlay

---

## 9. Next Steps (Stage 2)

1. Build the redesigned glassmorphism `index.html` shell with all 12 dedicated section views and responsive navigation.
2. Migrate styles from `styles.css`, `ui-rebuild.css`, and `responsive.css` into the modular `css/` files.
3. Migrate logic from `app.js`, `features.js`, `current-affairs.js`, and `focus-lab.js` into `js/`, `js/modules/`, `js/utils/`, and `integrations/google-sheets.js` while keeping all existing `localStorage` keys and `Code.gs` v5 endpoints intact.
4. Update `manifest.json` and `sw.js` cache list for the new modular paths and verify offline installability + GitHub Pages compatibility.
