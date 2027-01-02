-- Job Prep — Private Interview Practice & Transcripts Schema (Supabase Postgres)
-- Apply AFTER `supabase/schema.sql` and `supabase/admin_cms_schema.sql`.
-- Privacy Rules:
--   1. Interview transcripts, notes & audio metadata are STRICTLY PRIVATE (`auth.uid() = user_id`).
--   2. Zero recordings are ever exposed publicly or used for unrelated training without consent.

-- 1. Curated Interview Question Bank
create table if not exists public.interview_questions (
  id text primary key,
  category text not null check (category in ('uppsc', 'upsc', 'banking', 'teaching', 'police', 'sj', 'gd')),
  difficulty text not null default 'Intermediate' check (difficulty in ('Beginner', 'Intermediate', 'Advanced')),
  question_en text not null,
  question_hi text,
  guidance_notes text,
  is_verified boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.interview_questions enable row level security;
create policy "Public reads published interview questions"
  on public.interview_questions for select
  using (is_published = true or public.has_admin_permission('courses', 'read'));
create policy "Content admins manage interview questions"
  on public.interview_questions for all
  using (public.has_admin_permission('courses', 'manage'))
  with check (public.has_admin_permission('courses', 'manage'));

-- 2. Private Interview Sessions
create table if not exists public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  difficulty text not null default 'Beginner',
  language text not null default 'English' check (language in ('English', 'Hindi', 'Hinglish')),
  duration_min integer default 15,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table public.interview_sessions enable row level security;
create policy "Users strictly isolate own interview sessions"
  on public.interview_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Private Interview Responses & Transcripts (never public)
create table if not exists public.interview_responses (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.interview_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  question_text text not null,
  transcript_text text not null,
  input_mode text not null default 'text' check (input_mode in ('text', 'voice')),
  audio_storage_path text,
  consent_for_review boolean not null default false,
  feedback_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.interview_responses enable row level security;
create policy "Users strictly isolate own interview responses"
  on public.interview_responses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Solo Group Discussion Practice Drafts
create table if not exists public.gd_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic text not null,
  arguments_for text,
  counterarguments text,
  summary text,
  updated_at timestamptz not null default now()
);

alter table public.gd_drafts enable row level security;
create policy "Users isolate own GD drafts"
  on public.gd_drafts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_iv_sessions_user on public.interview_sessions(user_id, started_at desc);
create index if not exists idx_iv_questions_cat on public.interview_questions(category, difficulty);
