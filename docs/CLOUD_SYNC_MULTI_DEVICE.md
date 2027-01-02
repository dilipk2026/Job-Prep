# Cloud Sync, Multi-Device & Account Infrastructure

## What Works Today (Zero Extra Infrastructure)

Job-Prep is **offline-first** (`localStorage` Schema `v8` + IndexedDB `jobPrepDocsDB` for PDFs/docs) and syncs across your personal devices via **Google Apps Script (`Code.gs`) + Google Sheets**:

- **Incremental sync:** DJB2 checksums (`examTracker_syncHashes_v16`) skip re-uploading unchanged `AppState` payloads (`SRS`, `history`, `notes`, `daily goals`, `SRS intervals`, `habits`, `exams`, `personalization`).
- **Offline queue & retry:** Offline edits queue per unique date (`examTracker_syncQueue_v2`), persist across reloads, and flush automatically when `online` fires or via **Retry Queue**.
- **Conflict safety:** Pull actions (`Pull Today`, `Pull AppState`) require explicit confirmation and save a pre-pull recovery snapshot (`examTracker_recovery_v7`) if none exists; startup hydration only fills empty local keys and never silently overwrites newer local changes.
- **Optional single-owner auth:** Set `SHARED_SECRET` in Apps Script **Script Properties** and paste the matching token in **Settings → Google Sheets Sync** (stored strictly in your browser, never committed to Git).

## Why True Multi-User Accounts Are NOT Faked Here

Job-Prep is a static GitHub Pages site with **no multi-tenant backend database or identity provider**. Implementing login/signup/passwords solely in `localStorage` would be insecure fake authentication and is intentionally **not** implemented.

## Requirements for Full Multi-User Accounts & Device Management

To add multi-user registration, login, password recovery, strict account isolation, and device session revocation, connect a managed backend:

1. **Recommended Stack:** **Supabase** (Postgres + Row-Level Security + Auth) or **Firebase** (Auth + Firestore Security Rules).
2. **Data Model:** Scope every record (`tasks`, `notes`, `mocks`, `pyq`, `srs`, `settings`) with `user_id` + `updated_at` + `deleted_at` (soft-delete tombstones for safe multi-device conflict resolution).
3. **Security Rules:** Enforce `auth.uid() = user_id` server-side so no user can read or write another account's study records.
4. **Device Sessions:** Use provider-managed refresh tokens and active-session revocation endpoints (never store plaintext passwords or expose service-role keys in frontend code).
5. **Binary Files (PDFs):** Store uploaded PDFs in authenticated private object storage buckets (Supabase Storage / Firebase Storage) instead of Google Sheets cells.
