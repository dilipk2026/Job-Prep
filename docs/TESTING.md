# Testing & Verification Report (`v27`)

## Executed & Verified Locally

| Check | Measured Result |
| :--- | :--- |
| HTML encoding (`U+FFFD` in `index.html`) | `0` replacement bytes |
| HTML tag balance | `<section> 17/17`, `<article> 99/99`, `<div> 643/643`, `<form> 23/23`, `<button> 231/231` |
| Unique HTML IDs | `536` unique (`0` duplicates) |
| Navigation & modal targets | `0` invalid `data-view` or `data-close-modal` targets |
| External link safety | `0` `target="_blank"` links missing `rel="noopener"` |
| CSS balance & cascade | `22/22` balanced; `./css/responsive.css` loads **last** |
| Local relative references | `69/69` valid (`0` missing) |
| Service Worker (`job-prep-v27`) | `73/73` assets verified **HTTP 200** over `127.0.0.1:8765` |
| `manifest.json` | Valid JSON (`Job Prep — Exam Preparation Workspace`) |
| Security scan | `0` hardcoded secrets, `0` `eval` / `new Function` / `document.write` |
| Dynamic `getElementById` IDs | Only 4 runtime-created IDs absent from static HTML (`pwaUpdateToast`, `pwaReloadBtn`, `mockFsRevealBox`, `mentorSaveDraftsBtn`) |

## Pending External Verification (Not Yet Executed)

- **Live browser emulation (`320px–1920px`):** `chrome_devtools` MCP is currently disconnected in this session. Test the hamburger drawer, mobile calendar, Full-Screen Mock Engine, and modals in Chrome/Edge DevTools (`Ctrl+Shift+M`) before publishing screenshots to `assets/screenshots/`.
- **Lighthouse audit:** Not measured locally without Chrome DevTools connection.
- **Node.js `node --check`:** Local machine does not have `node` installed; `.github/workflows/qa.yml` runs full `node --check` automatically on push/PR to `main`.
- **Cross-browser matrix (Firefox, Safari, Android Chrome, iOS Safari):** Manual check pending.
