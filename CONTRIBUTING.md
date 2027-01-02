# Contributing to Job-Prep

Thanks for contributing! Job-Prep is a zero-build Vanilla JS project — keep changes focused, modular, and strictly data-safe.

## Guidelines

1. **No unnecessary frameworks or build tools.** Keep HTML5, CSS3, and Vanilla JS compatible with GitHub Pages and `file://`.
2. **Preserve user data.** Never rename, delete, or overwrite existing `examTracker_*` `localStorage` keys without a non-destructive migration in `js/storage.js`.
3. **Never fabricate data.** Do not add fake news, fake statistics, invented PYQ questions, or simulated AI responses.
4. **Never commit secrets.** Keep API keys and tokens out of frontend files and commits.
5. **Keep `sw.js` and `responsive.css` clean.** Add new assets to `sw.js` `ASSETS`, bump `CACHE_NAME`, and keep `./css/responsive.css` as the last stylesheet in `index.html`.
6. **Escape dynamic HTML.** Use `JobPrep.utils.escapeHtml()` and `JobPrep.utils.safeUrl()`.

## Submitting Changes

1. Create a feature branch from `main` (e.g., `feature/your-change`).
2. Test locally and ensure all checks in `.github/workflows/qa.yml` pass on your PR.
3. Open a clear pull request describing what changed, why, and how it was tested.
