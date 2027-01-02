# Data Storage & Migrations

All user data is stored locally in `window.localStorage` under `examTracker_*` keys via `js/storage.js` (`SCHEMA_VERSION = 8`).

## Pre-Upgrade Recovery Snapshot

Before upgrading from an older schema version (`currentVer > 0 && currentVer < 8`), `storage.migrateIfNeeded()` saves a read-only copy of all `examTracker_*` keys into `examTracker_recovery_v7`. You can restore it anytime via **Settings → Restore Pre-Upgrade**.

## Key Groups

- **Preserved legacy keys (`v1`–`v6`):** `examTracker_tasks_v1_*`, `notes_v2_*`, `focus_v2_*`, `theme_v1`, `alarm_v1`, `exams_v3`, `mocks_v3`, `srs_v3`, `currentAffairs_v4`, `magazines_v6`, `syncQueue_v2`, `syncLog_v2`, `habits_v3`.
- **Core & Intelligence (`v7`–`v12`):** `profile_v7`, `customSlots_v7`, `focusHistory_v7`, `readinessLog_v8`, `recStates_v8`, `savedPlan_v8`, `speedMath_v9`, `errorLog_v9`, `cheatSheets_v10`, `vocab_v10`, `examTargets_v10`, `distractions_v11`, `mnemonics_v11`, `quizHistory_v12`, `syncToken_v12`.
- **v25+ Additive Keys (`v13`):** `personalization_v13`, `dashboardLayout_v13`, `pyqBank_v13`, `wrongNotebook_v13`, `mockSessions_v13`, `mockEngineResults_v13`, `examRecords_v13`, `aiConfig_v13`, `speedBest_v13`.

## Backup Validation & Safety

- **JSON Backup / Restore:** Validates that keys start with `examTracker_`, values are strings, and blocks dangerous keys (`__proto__`, `constructor`, `prototype`).
- **Module Exports:** Flashcards JSON import/export, PYQ CSV/JSON import/export + downloadable CSV template, and Knowledge Vault JSON export.
- **Storage Quota:** Caught safely with a toast prompting JSON backup export.
