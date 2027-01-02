# Troubleshooting

## Changes Not Showing After Update
The Service Worker caches the app shell (`job-prep-v27`). Click the in-app **Reload** toast or run a hard refresh (`Ctrl+Shift+R`), or clear site data in **DevTools → Application → Storage**.

## Google Sheets Sync / Current Affairs RSS Fails
- Confirm you are online and `SHEET_CONFIG.scriptUrl` in `integrations/google-sheets.js` points to your deployed Web App `/exec` URL.
- If `SHARED_SECRET` is set in Apps Script Script Properties, enter the matching token in **Settings → Google Sheets Sync**.
- If `?action=mags` or `?action=all` returns a ping response, your live Web App is still on an older `v5` deployment — paste the repo's `Code.gs` and deploy a **New version**.

## Hamburger Menu or Drawer Looks Wrong on Phone/Tablet
Hard-refresh to ensure `responsive.css` loads last and `job-prep-v27` is active. The drawer activates at `≤1024px` (smartphones & tablets portrait/landscape) and keeps the floating sidebar at `≥1025px`.

## Remote AI Mentor Falls Back to Local Mode
Ensure the configured URL in **Settings → Optional AI Backend Endpoint** uses `https://`, accepts CORS `POST` JSON requests, and returns `{ "reply": "..." }`. Rate limit is `10 requests / minute` with a `12s` timeout.

## Roll Back After Schema Upgrade
Open **Settings → Data Backup & Restore → Restore Pre-Upgrade** to recover `examTracker_recovery_v7` saved before migrating to Schema `v8`.
