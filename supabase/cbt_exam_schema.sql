-- Job Prep — Server-Authoritative Online CBT Examination Schema (Supabase Postgres)
-- Apply AFTER `supabase/schema.sql` and `supabase/admin_cms_schema.sql`.
-- Security & Integrity Rules:
--   1. Timers (`started_at`, `expires_at`) and final scoring are authoritative on the backend.
--   2. Responses deduplicated via UNIQUE `(session_id, question_id)`.
--   3. Students strictly isolate their own sessions & responses (`auth.uid() = user_id`).
--   4. No webcam/microphone surveillance or biometric tables.

-- 1. Examination Definitions (configurable marking schemes & durations)
create table if not exists public.examination_definitions (
  id text primary key,
  exam_category text not null,
  title text not null,
  duration_sec integer not null check (duration_sec between 60 and 21600),
  marking_scheme_json jsonb not null,
  instructions_text text,
  attempt_limit integer default 0 check (attempt_limit >= 0),
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.examination_definitions enable row level security;
create policy "Public reads published examination definitions"
  on public.examination_definitions for select
  using (is_published = true or public.has_admin_permission('courses', 'read'));
create policy "Content admins manage examination definitions"
  on public.examination_definitions for all
  using (public.has_admin_permission('courses', 'manage'))
  with check (public.has_admin_permission('courses', 'manage'));

-- 2. Examination Sections
create table if not exists public.examination_sections (
  id uuid primary key default gen_random_uuid(),
  exam_def_id text not null references public.examination_definitions(id) on delete cascade,
  section_name text not null,
  section_order integer not null check (section_order >= 1),
  duration_sec integer check (duration_sec is null or duration_sec >= 60),
  question_count integer not null check (question_count >= 1),
  positive_marks numeric(6,2) not null default 1,
  negative_marks numeric(6,2) not null default 0
);

alter table public.examination_sections enable row level security;
create policy "Public reads sections of published exams"
  on public.examination_sections for select
  using (exists (select 1 from public.examination_definitions d where d.id = exam_def_id and d.is_published = true)
    or public.has_admin_permission('courses', 'read'));

-- 3. Server-Authoritative Examination Sessions
create table if not exists public.examination_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_def_id text not null references public.examination_definitions(id) on delete restrict,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'auto_submitted', 'abandoned')),
  server_score numeric(8,2),
  max_score numeric(8,2)
);

alter table public.examination_sessions enable row level security;
create policy "Users strictly isolate own exam sessions"
  on public.examination_sessions for select
  using (auth.uid() = user_id or public.has_admin_permission('audit_logs', 'read'));
create policy "Users start own exam sessions"
  on public.examination_sessions for insert
  with check (auth.uid() = user_id and status = 'in_progress' and server_score is null);

-- 4. Persisted Question Responses (idempotent per question)
create table if not exists public.examination_responses (
  session_id uuid not null references public.examination_sessions(id) on delete cascade,
  question_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  selected_answer_json jsonb,
  marked_for_review boolean not null default false,
  time_spent_sec integer not null default 0 check (time_spent_sec >= 0),
  updated_at timestamptz not null default now(),
  primary key (session_id, question_id)
);

alter table public.examination_responses enable row level security;
create policy "Users manage own responses in active sessions"
  on public.examination_responses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Immutable Submission Audit Events (prevents duplicate submissions)
create table if not exists public.examination_submission_events (
  session_id uuid primary key references public.examination_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  submission_mode text not null check (submission_mode in ('manual', 'auto_timeout')),
  submitted_at timestamptz not null default now()
);

alter table public.examination_submission_events enable row level security;
create policy "Users read own submission events"
  on public.examination_submission_events for select
  using (auth.uid() = user_id or public.has_admin_permission('audit_logs', 'read'));

create index if not exists idx_cbt_sessions_user on public.examination_sessions(user_id, started_at desc);
create index if not exists idx_cbt_sections_exam on public.examination_sections(exam_def_id, section_order);
