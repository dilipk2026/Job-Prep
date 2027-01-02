# Admin Backend & Multi-Role RBAC Architecture Blueprint

## Why `admin.html` Does Not Fake Multi-User Login on GitHub Pages

Job Prep is currently deployed as a **zero-build static PWA on GitHub Pages** with an optional **Google Apps Script (`Code.gs` v8)** backend. Static hosting **cannot** securely run:
- Server-side password hashing (`bcrypt` / `argon2`)
- HTTP-only `Secure; SameSite=Strict` session cookies
- Multi-admin Role-Based Access Control (RBAC) enforcement
- CSRF tokens or relational foreign-key constraints

Accordingly, **`admin.html`** serves honestly as an **Owner Content Studio** that:
- Stores **zero hardcoded passwords**
- Accepts the `Code.gs` `SHARED_SECRET` inside **`sessionStorage` only** (cleared when the browser tab closes)
- Enforces token checks server-side inside `Code.gs` on every HTTP request

---

## Upgrade Path: True Multi-Role Backend (Supabase / Firebase / Node + Postgres)

A ready-to-apply Postgres RBAC + Editorial CMS migration is included at **`supabase/admin_cms_schema.sql`** (apply after `supabase/schema.sql` and `supabase/community_schema.sql`). It defines the 5 roles (`super_admin`, `content_admin`, `recruitment_admin`, `moderator`, `analyst`), `public.has_admin_permission(resource, action)` RLS helper, `content_revisions`, `content_approvals`, `recruitment_notices`, `import_jobs`, `link_verification_logs`, `platform_settings`, `notification_campaigns`, and append-only `admin_audit_logs` with zero hardcoded passwords.

When moving from a personal/single-owner deployment to a multi-user platform, adopt this relational schema and server-side API contract:

### Core Database Tables
| Table | Key Columns |
|---|---|
| `admins` | `id`, `email`, `password_hash` (`argon2id`), `role_id`, `is_active`, `last_login_at` |
| `roles` | `id`, `name` (`super_admin`, `content_admin`, `moderator`, `support`) |
| `permissions` | `id`, `role_id`, `resource`, `action` (`create`, `read`, `update`, `delete`, `publish`, `approve`) |
| `users` | `id`, `email`, `display_name`, `status` (`active`, `suspended`), `created_at` |
| `examinations` | `id`, `slug`, `name`, `category` (`ssc`, `railway`, `banking`, `up_govt`), `marking_scheme_json`, `is_active` |
| `courses` | `id`, `title`, `teacher`, `channel`, `subject`, `level`, `playlist_url`, `verify_status`, `status` (`draft`, `in_review`, `published`) |
| `questions` | `id`, `exam_id`, `year`, `shift`, `subject`, `topic`, `difficulty`, `question_en`, `question_hi`, `options_json`, `correct_index`, `explanation_en`, `explanation_hi`, `source_ref`, `is_verified_pyq` |
| `mock_tests` | `id`, `exam_id`, `title`, `duration_sec`, `marking_scheme_json`, `question_ids_json`, `status` |
| `current_affairs` | `id`, `headline`, `summary`, `category`, `published_date`, `source_url`, `lang`, `status` |
| `content_approvals` | `id`, `entity_type`, `entity_id`, `submitted_by`, `reviewer_id`, `status`, `rejection_reason`, `reviewed_at` |
| `audit_logs` | `id`, `admin_id`, `action`, `entity_type`, `entity_id`, `created_at` *(never store passwords/tokens)* |

### Mandatory Security Controls
1. Parameterized SQL / ORM queries (no string concatenation).
2. Server-side RBAC middleware checking `role_permissions` on every `/api/admin/*` route.
3. Rate limiting on `/api/admin/login` (e.g., 5 attempts / 15 min) + temporary lockout.
4. `HttpOnly; Secure; SameSite=Strict` session cookies + CSRF token verification.
5. Strict MIME + size validation on uploaded images/PDFs stored in object storage (not DB blobs).
6. Never expose API keys or private credentials in `index.html`, `admin.html`, or client bundles.
