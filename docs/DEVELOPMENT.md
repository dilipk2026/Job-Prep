# Development Guide

## Conventions

- **Zero frameworks / zero build:** Plain HTML5, CSS3, and ES6+ Vanilla JS attached to `window.JobPrep`.
- **Relative asset paths only:** Always use `./path` so the app runs cleanly at `https://dilipk2026.github.io/Job-Prep/` and locally.
- **No silent data loss:** Never overwrite or delete existing `examTracker_*` `localStorage` keys; add new versioned keys in `js/storage.js` and bump `SCHEMA_VERSION` with a migration guard when changing schemas.
- **HTML escaping:** Always escape user or feed strings with `JobPrep.utils.escapeHtml()` before inserting into `innerHTML`, and sanitize URLs with `JobPrep.utils.safeUrl()`.
- **CSS cascade rule:** Keep `./css/responsive.css` as the **last** `<link rel="stylesheet">` inside `<head>`.
- **Service Worker sync:** Every new CSS, JS, or static asset must be added to `ASSETS` in `sw.js` and `CACHE_NAME` bumped.

## Branching Workflow

- Active redesign branch: `feature/aurora-3d-redesign`.
- Stable baseline rollback commit: `43358f6`.
- Push/PR to `main` runs `.github/workflows/qa.yml` (`node --check` on all JS files, manifest JSON validation, duplicate ID check, and relative/SW asset check).
