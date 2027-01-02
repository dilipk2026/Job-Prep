# Backup, Migration Safety & Recovery Runbook

## 1. Automated Safety Snapshots Built Into Job Prep
- **Pre-Upgrade Recovery Snapshot:** `examTracker_recovery_v7` is automatically saved before schema migrations, JSON imports (`pre_import`), and cloud pulls (`pre_cloud_pull`).
- **Restore Action:** Open **Settings → Restore Pre-Upgrade Snapshot** to roll back safely.
- **No Silent Overwrites:** `Pull Today`, `Pull AppState`, and `Import JSON` always require explicit user confirmation before overwriting local records.

## 2. Recommended User Backup Schedule
Job Prep does **not** run silent third-party cloud backups on static GitHub Pages.
- **Weekly:** Click **Settings → Export JSON Backup** (downloads all `examTracker_*` keys with schema version metadata).
- **Monthly:** Export **Analytics CSV**, **PYQ Bank CSV/JSON**, and **Course Videos CSV/JSON**.
- **Google Sheets Users:** Use **File → Version history → Name current version** inside your Google Sheet before deploying any new `Code.gs` revision.

## 3. Recovery & Rollback Procedures
1. **Bad JSON Import / Cloud Pull:** Click **Settings → Restore Pre-Upgrade Snapshot**, or re-import your last verified `job-prep-backup-YYYY-MM-DD.json`.
2. **Stale PWA Cache After Release:** Press `Ctrl + Shift + R` (hard reload) or **DevTools → Application → Service Workers → Unregister**; bump `CACHE_NAME` in `sw.js` for new releases.
3. **Git / GitHub Pages Rollback:** Revert the offending commit on `main` (`git revert <sha>`) — GitHub Actions (`deploy.yml`) validates JS syntax, HTML IDs, JSON files, and `sw.js` assets before deploying.
4. **Supabase (If Enabled):** Enable Point-in-Time Recovery / daily Postgres backups in Supabase Project Settings before running schema migrations.
