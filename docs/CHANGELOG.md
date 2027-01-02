# Changelog

## `v37` — Final Master Audit Release (Branch: `feature/aurora-3d-redesign`)
- Fixed remaining multiline hardcoded dark modal background (`.modal-card` in `css/sections/aurora-extras.css`) so **all** modals adapt cleanly in Daylight, Ocean, Warm Focus, Midnight, Aurora Dark, and AMOLED.
- Confirmed `0` uncached CSS (`23/23`), `0` uncached JS (`48/48`), `0` unloaded JS (`48/48`), `0` hardcoded dark section backgrounds, `0` security flags, `0` broken Markdown links, `610` unique HTML IDs (`0` dupes), and `79/79` HTTP `200` assets.
- Bumped Service Worker cache to `job-prep-v37`.

## `v36` — Phase 9: Incremental Cloud Sync & Multi-Device Docs
- Added DJB2 incremental checksum skip (`examTracker_syncHashes_v16`), live Online/Pending badges, `Retry Queue`, safe `Pull AppState` confirmation + pre-pull snapshot, and `docs/CLOUD_SYNC_MULTI_DEVICE.md`.

## `v35` — Phase 8: Custom Date-Range Analytics & Donut Chart
- Added `js/modules/analytics-reports.js` (presets + custom range + JSON/CSV report exports) and theme-aware `renderDonutChartSvg()`.

## `v34` — Phase 7: Digital Notes Workspace & IndexedDB PDF Library
- Added `js/utils/idb-store.js`, `js/modules/notes-workspace.js` (safe Markdown + autosave + `.md`/`.json` export + `→ SRS`), `js/modules/pdf-library.js` (25 MB IndexedDB storage + native viewer), and 11-store unified search.

## `v33` — Phase 6: PYQ Edit/Types/Dedup & Timestamped Mock Engine
- Upgraded `pyq-bank.js` (edit, 4 question types, source/tags, revision flag, duplicate/invalid import report, CSV export, `🎯 Recommended` filter) and `mock-engine.js` (`endAt` timer, Pause/Resume, immutable history reopen).

## `v32` — Phase 5: Configurable SRS, Smart Daily Goals & AI Consent
- Added configurable SRS interval presets/custom days, `js/modules/smart-goals.js`, 9-store unified search, and explicit off-by-default AI external-consent toggle.

## `v31` — Phase 4: Security, `confirmModal` Fix, Error Monitoring & PWA
- Fixed `confirmModal()` signature mismatch across 3 call sites, added backup schema check + confirmation + `pre_import` snapshot, throttled global error handler, referrer meta, split `any`/`maskable` manifest icons, and SW offline `navigate` fallback.

## `v28–v30` — Phases 1–3: Theme Overhaul, WCAG AAA & SaaS Polish
- Centralized semantic tokens across 6 visible themes (**Midnight, Daylight, Ocean, Warm Focus, Aurora Dark, AMOLED**), added synchronous FOUC prevention, fixed `.btn-danger`, accent button/focus-ring WCAG contrast, hover contrast, and added `css/sections/polish.css` (tabular numerals, sticky tables, equal card heights, smooth safe theme transitions).

## `v27` — Final QA Hardening & Documentation Suite (Branch: `feature/aurora-3d-redesign`)
- Fixed `Code.gs` AI proxy to extract `reply` cleanly from common JSON response shapes (`reply`, `text`, `output`, OpenAI, Gemini).
- Added `12s` `AbortController` timeout and `10/min` client-side rate limit to remote AI calls in `js/modules/study-mentor.js`.
- Added `id="achievementsCard"` so `data-gamification="off"` hides Achievements in Analytics.
- Added `@media (max-width: 520px)` compact mobile spacing for `#plannerMonthlyCal`.
- Applied `escapeHtml()` to badge rendering in `js/modules/achievements.js`.
- Added `docs/` suite, `CONTRIBUTING.md`, and Aurora 3D Glass SVG README banners under `assets/readme/`.
- Bumped Service Worker cache to `job-prep-v27` (`73/73` HTTP 200 verified).

## `v26` — Productivity, CA Compilations, AI Note Tools & Speed Analytics
- Added interactive **Monthly Study Calendar** (`js/modules/study-planner.js`).
- Added **Monthly Compilation** (`YYYY-MM`) filter in Current Affairs (`js/modules/current-affairs.js`).
- Added local **Notes Summarizer** & **Flashcard Draft Extractor** (`js/modules/study-mentor.js`).
- Added **Mock Engine Speed vs Accuracy** report in Analytics (`js/modules/analytics.js`).
- Wired **Application Deadline & Admit Card** alerts into Notification Center (`js/modules/notification-center.js`).

## `v25` — Master Aurora 3D Glass Platform Redesign
- Upgraded `SCHEMA_VERSION` to `8` with automatic pre-upgrade recovery snapshot (`examTracker_recovery_v7`).
- Added `Aurora Dark` / `AMOLED` themes, orthogonal accent colors, layout modes, motion levels, and gamification toggle.
- Added `dashboard-customizer.js` (8 drag/reorder/resize/hide widgets).
- Added `mock-engine.js` (full-screen section-timed CBT engine with auto-save & auto-submit).
- Added `pyq-bank.js` (empty-start PYQ bank with CSV template & import/export) and `wrong-notebook.js`.
- Expanded `speed-math.js` (Reasoning + Vault Vocab + per-mode bests) and `exam-command-center.js` (8 exam tracks).
- Added Flashcard JSON I/O, Vault JSON export, and optional `Code.gs` `ai_assist` handler.

## `v24` — Hamburger Menu & Responsive Overhaul
- Fixed inverted drawer z-index (`topbar: 30 < backdrop: 55 < sidebar: 60`), animated `44×44px` hamburger-to-X, `≤1024px` tablet breakpoint, scroll lock, and `responsive.css` load order.

## Earlier Baseline (`v20–v23` / `43358f6`)
- Aurora 3D Glass UI layer (`aurora-3d.css`, `aurora-extras.css`), Notification Center, Practice Arena, Rule-Based Study Mentor, and `Code.gs` v7 (7 tabs, 6:00 AM IST RSS automation).
