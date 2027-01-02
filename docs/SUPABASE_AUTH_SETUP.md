# Optional Multi-User Auth & Cloud Sync Setup (Supabase)

## Current Production Mode (Zero Setup Required)
Today, **Job-Prep** works immediately in **Guest Mode** (100% free access to all courses, PYQs, mock engine, planner, GK, analytics, and notes with zero registration) plus optional **single-owner Google Sheets sync** via `Code.gs` v8.

No fake frontend-only login forms, fake Google Sign-In buttons, or plaintext passwords exist in this repository.

## Enabling Real Multi-User Accounts (Supabase Auth + Postgres RLS)

When you are ready to offer student registration, email verification, password reset, Google OAuth, and cross-device isolated cloud accounts:

1. **Create a Supabase Project** at https://supabase.com/
2. **Apply the Schema Migration:** Paste [supabase/schema.sql](../supabase/schema.sql) into **SQL Editor → Run**. All private tables enable Row-Level Security enforcing `auth.uid() = user_id`. Only `public_courses` is readable by anonymous guests.
3. **Configure Authentication Providers:**
   - Enable **Email / Password** + **Confirm email** (email verification).
   - Configure **Site URL** & **Redirect URLs** to `https://dilipk2026.github.io/Job-Prep/`.
   - Optionally enable **Google OAuth** with your real OAuth Client ID & Secret stored strictly inside Supabase Auth (never in frontend JS).
4. **Never Expose Service-Role Keys:** Only the public `SUPABASE_URL` and `SUPABASE_ANON_KEY` belong in client configuration. Keep `service_role` keys strictly server-side.
5. **Safe Guest-to-Account Migration Flow:**
   - Read local `examTracker_*` keys (`tasks`, `mocks`, `pyqBank`, `srs`, `digitalNotes`, `courseVideos`, `examSyllabus`, `roadmap180`).
   - Show a confirmation prompt listing exact counts to migrate.
   - Upsert using stable `(user_id, id)` primary keys with `updated_at` comparisons so newer cloud records are **never** silently overwritten.
   - Preserve a local recovery snapshot (`examTracker_recovery_v7`) until the server confirms success.
6. **Account Deletion & Data Export:**
   - Reuse existing **Settings → Export JSON** for personal data export.
   - Perform account deletion via an authenticated server-side RPC / Edge Function calling `auth.admin.deleteUser(userId)` — all user rows cascade-delete via `on delete cascade`.
