# PWA & Offline Support

Job-Prep ships with `manifest.json` and a versioned Service Worker (`sw.js`).

## Caching Strategy (`job-prep-v27`)

- **App shell cache:** Pre-caches **73** relative assets (HTML, 22 CSS files, 43 JS files, icons, hero SVG, `readme-gui.html`, `manifest.json`).
- **Dynamic API exclusion:** Requests with `?action=` (Google Sheets sync & RSS feeds) and cross-origin requests bypass the Service Worker cache so live data is never stale or leaked into shared caches.
- **Update detection:** On activation, old cache versions are deleted automatically. `js/app.js` detects newly installed workers and displays an in-app **Reload** toast (`#pwaUpdateToast`).

## Requirements

- Service Worker registration, PWA installation, and browser push notifications require `https://` (GitHub Pages) or `http://localhost` / `http://127.0.0.1`.
- Over `file://`, core modules, `localStorage`, and Web Audio alarms continue to work normally.
