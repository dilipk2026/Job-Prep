# Google Sheets Integration (`Code.gs` v7+)

> **Deployment Note:** The pre-existing live `/exec` endpoint checked earlier is still on an older `v5` deployment (`?action=mags` falls through to default `ping`). Paste the latest `Code.gs` from this repo and publish a **New version** to enable all `v7+` tabs and automation.

## Sheet Tabs Auto-Created by `Code.gs`

1. `Dashboard` — Summary KPIs
2. `StudyLog` — Daily sessions & task logs
3. `MockScores` — Mock test history
4. `CurrentAffairs` — 20-column schema with MD5 dedup IDs
5. `Magazines` — Monthly magazine links
6. `AppState` — Preferences, goals, streaks, and settings snapshot
7. `SyncLogs` — Audit log of sync operations

## Daily 6:00 AM IST Current Affairs Automation

Uses 6 official RSS feeds (`PIB India`, `RBI Releases`, `AIR National`, `Business`, `International`, `Sports`), deduplicates via MD5 normalized URL/headline, and sets spreadsheet timezone to `Asia/Kolkata`.

## Setup Steps

1. Open your Google Sheet → **Extensions → Apps Script**.
2. Replace `Code.gs` with the repository's `Code.gs` and save (`Ctrl + S`).
3. Run `setupDailyTrigger()` **once** and authorize access (creates missing tabs + installs a single non-duplicate daily 6:00 AM IST trigger).
4. *(Optional)* Add `SHARED_SECRET`, `AI_API_KEY`, and `AI_ENDPOINT_URL` under **Project Settings → Script Properties**.
5. **Deploy → Manage deployments → Edit → Version: New version → Deploy** (keeps your existing `/exec` URL).
6. Ensure `SHEET_CONFIG.scriptUrl` in `integrations/google-sheets.js` matches your `/exec` URL.
