-- Job Prep — Optional Supabase Postgres Schema with Strict Row-Level Security (RLS)
-- Apply inside Supabase SQL Editor when upgrading from single-owner Google Sheets sync
-- to multi-user authenticated accounts.
-- Security rule: Every private table enforces `auth.uid() = user_id`.
-- Public course listings remain readable by anonymous guests without login.

create extension if not exists "pgcrypto";

-- 1. User Profiles (minimum personal data)
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Achiever',
  target_exam text default 'SSC CGL',
  preferred_language text default 'English' check (preferred_language in ('English', 'Hindi', 'Hinglish', 'Bilingual')),
  prep_level text default 'Beginner' check (prep_level in ('Beginner', 'Intermediate', 'Advanced')),
  daily_study_hours numeric(4,2) default 2.5,
  theme text default 'light',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;
create policy "Users manage own profile"
  on public.user_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Public Free Course Catalog (readable by Guests, writable only by service role)
create table if not exists public.public_courses (
  id text primary key,
  title text not null,
  teacher text,
  channel text,
  subject text not null,
  exams text[] default '{}',
  level text default 'Beginner',
  language text default 'English',
  playlist_url text not null check (playlist_url ~* '^https://'),
  is_free boolean not null default true,
  verify_status text default 'Needs Review',
  description text,
  updated_at timestamptz not null default now()
);

alter table public.public_courses enable row level security;
create policy "Anyone can read public free courses"
  on public.public_courses for select
  using (true);

-- 3. Study Tasks (conflict-safe with updated_at + soft delete tombstone)
create table if not exists public.study_tasks (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  study_date date not null,
  title text not null,
  completed boolean not null default false,
  duration_min integer default 0,
  subject text,
  priority text default 'Medium',
  notes text,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

alter table public.study_tasks enable row level security;
create policy "Users isolate own tasks"
  on public.study_tasks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Course Progress (per-user continuation state)
create table if not exists public.course_progress (
  course_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'Not Started',
  bookmarked boolean not null default false,
  notes text,
  last_watched_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, course_id)
);

alter table public.course_progress enable row level security;
create policy "Users isolate own course progress"
  on public.course_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Mock Test Attempts (immutable historical records per user)
create table if not exists public.mock_attempts (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  exam text not null,
  test_name text not null,
  attempt_date date not null,
  score numeric(8,2) not null,
  max_score numeric(8,2) not null,
  accuracy numeric(5,2),
  details_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.mock_attempts enable row level security;
create policy "Users isolate own mock attempts"
  on public.mock_attempts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. PYQ Attempts & Bookmarks
create table if not exists public.pyq_records (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  exam text,
  year text,
  shift text,
  subject text,
  topic text,
  question text not null,
  payload_json jsonb not null default '{}'::jsonb,
  bookmarked boolean not null default false,
  for_revision boolean not null default false,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

alter table public.pyq_records enable row level security;
create policy "Users isolate own PYQ records"
  on public.pyq_records for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7. Personal Notes & SRS Flashcards
create table if not exists public.personal_notes (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subject text,
  topic text,
  tags text,
  body text,
  pinned boolean not null default false,
  archived boolean not null default false,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

alter table public.personal_notes enable row level security;
create policy "Users isolate own notes"
  on public.personal_notes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.flashcards (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  front text not null,
  back text not null,
  subject text,
  difficulty text default 'Medium',
  stage integer not null default 0,
  next_due date,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

alter table public.flashcards enable row level security;
create policy "Users isolate own flashcards"
  on public.flashcards for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 8. Generic Key-Value Preferences & Exam Checklists (syllabus, roadmap, goals)
create table if not exists public.user_appstate (
  user_id uuid not null references auth.users(id) on delete cascade,
  state_key text not null,
  json_value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, state_key)
);

alter table public.user_appstate enable row level security;
create policy "Users isolate own appstate"
  on public.user_appstate for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Helpful indexes for multi-device incremental delta sync
create index if not exists idx_tasks_user_updated on public.study_tasks(user_id, updated_at);
create index if not exists idx_pyq_user_updated on public.pyq_records(user_id, updated_at);
create index if not exists idx_notes_user_updated on public.personal_notes(user_id, updated_at);
create index if not exists idx_flashcards_user_updated on public.flashcards(user_id, updated_at);
