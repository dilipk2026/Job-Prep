# Changelog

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
