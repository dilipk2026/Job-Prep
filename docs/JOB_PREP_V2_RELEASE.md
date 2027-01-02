# Job-Prep Version 2.0 — Ecosystem Integration & Architecture Report

This release unifies the existing zero-build **GitHub Pages PWA** (`index.html`, `admin.html`, `exams/*.html`), optional **Google Apps Script (`Code.gs` v8)** backend, and **Supabase Postgres RLS** upgrade migrations into one cohesive government exam preparation platform covering SSC, Railway, Banking, and Uttar Pradesh exams.

## Version 2.0 Unified Modules (Zero Duplicate Systems)
| Capability | Module(s) | Storage / Backend |
|---|---|---|
| Unified Student Dashboard + **Next Best Action** | `js/modules/dashboard.js` (`#dashNextActionCard`) | Real local signals (Deadlines → SRS → Tasks → Goals → Courses → Mocks) |
| My Exams (17 exams), Common Overlap & Career Finder | `js/modules/my-exams.js` | `examTracker_examSyllabus_v18`, `examTracker_activeExams_v18` |
| Free Courses & YouTube Library (15 subjects) | `js/modules/course-videos.js`, `assets/data/verified-courses.json` | `examTracker_courseVideos_v17` + `Code.gs` v8 `CourseVideos` |
| CBT Mock Tests & Daily Drills | `js/modules/mock-engine.js`, `js/modules/mock-tests.js` | `examTracker_mockEngineResults_v12`, `examTracker_mocks_v3` |
| PYQ Bank (`20+` exams) & Wrong-Answer Notebook | `js/modules/pyq-bank.js`, `js/modules/wrong-notebook.js` | `examTracker_pyqBank_v13` |
| Smart Study Planner & 180-Day Roadmap | `js/modules/study-planner.js`, `js/modules/roadmap-180.js` | `examTracker_plannerRoutine_v19`, `examTracker_roadmap180_v18` |
| SRS Revision, Flashcards, Notes & IndexedDB PDF Library | `revision.js`, `notes-workspace.js`, `pdf-library.js` | `localStorage` + `jobPrepDocsDB` (IndexedDB) |
| Rule-Based Study Mentor (EN/HI/Hinglish) | `js/modules/study-mentor.js` | `examTracker_mentorHistory_v20`, `30/day` remote cap |
| Current Affairs + Static/Banking/UP GK Hub | `current-affairs.js`, `js/modules/gk-hub.js` | `examTracker_currentAffairs_v4`, `examTracker_gkProgress_v20` |
| Cross-Module Analytics & Weakness Detection | `js/modules/analytics-reports.js` | Live PYQ + Mock Engine (`≥3Q` guard) |
| Real-Data XP / Badges / Challenges | `js/modules/achievements.js` | Derived live from actual activity (no fake XP) |
| Student Success, 12-Stage Journey, Portfolio & Stories | `js/modules/student-success.js` | `examTracker_*_v22` (private by default, consent-gated) |
| Govt Job Portals, Deadline Tracker & Private Age Checker | `js/modules/govt-jobs.js` | `examTracker_jobTracker_v21` (DOB never stored) |
| Unified Notification Center (with Quiet Hours) | `js/modules/notification-center.js` | Pulls SRS, tasks, courses, mocks, **job deadlines & goals** |
| Unified Global Search & `Ctrl+K` Command Palette | `js/navigation.js`, `js/modules/command-palette.js` | Searches **all sections, courses, PYQs, notes, PDFs, jobs & success records** |
| Offline-First PWA & Storage Manager | `sw.js` (`job-prep-v68`), `js/modules/pwa-offline.js` | Network-first shell/JS/CSS, offline study pack export |
| Owner CMS, Bulk Dry-Run Import & Quality Checker | `admin.html`, `js/admin.js` | `sessionStorage`-only `Code.gs` token, consent-gated story review |

## Optional Multi-User Postgres RLS Schemas (`supabase/`)
Apply in order when upgrading from GitHub Pages + `Code.gs` to full multi-user Supabase Auth:
1. `supabase/schema.sql` — 9 private student tables + guest-readable `public_courses`.
2. `supabase/community_schema.sql` — 7 community, doubts, reporting & anti-abuse reputation tables.
3. `supabase/admin_cms_schema.sql` — 11 RBAC (`super_admin`, `content_admin`, `recruitment_admin`, `moderator`, `analyst`), approvals, revisions, imports, link logs & append-only audit tables.
4. `supabase/student_success_schema.sql` — 12 privacy-default attempts, journey stages, goals, reward ledger, consent-gated stories, private evidence, likes & comments tables.

## Honest Production Boundaries (Not Fabricated on Static Hosting)
- **Cloud AI LLM calls** require a server-side proxy holding API keys (never embedded in frontend code). The local mentor works fully offline using deterministic analysis of live records.
- **Multi-user Auth, RBAC enforcement, real community discussions/likes, server-side PDF/evidence uploads, live HTTP link probing, and email/push campaigns** activate only when Supabase / backend workers are deployed.
- **Zero fake testimonials, fabricated vacancies, fake student rankings, or guaranteed selection claims.**

## Deployment Checklist
1. Redeploy updated **`Code.gs` v8** Web App in Google Apps Script.
2. Push branch **`feature/aurora-3d-redesign`** to remote **`master`** (and merge into `main` to publish on `https://dilipk2026.github.io/Job-Prep/`).
3. CI workflow (`.github/workflows/deploy.yml`) executes `node tests/qa-check.mjs` including the new Supabase SQL RLS completeness test before deploying.
