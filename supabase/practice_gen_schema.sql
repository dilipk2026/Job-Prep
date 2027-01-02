-- Job Prep — Generated Practice Questions, Validation & Templates Schema (Supabase Postgres)
-- Apply AFTER `supabase/schema.sql` and `supabase/admin_cms_schema.sql`.
-- Quality Rules:
--   1. AI/generated questions are strictly tagged `source_type = 'generated_practice'` (NEVER 'official_pyq').
--   2. Unreviewed generated questions remain `review_status = 'draft'` until approved by Content Admin.

-- 1. Generated Practice Question Bank (separate provenance from official PYQs)
create table if not exists public.generated_questions (
  id uuid primary key default gen_random_uuid(),
  exam_name text not null,
  subject text not null,
  topic text not null,
  difficulty text not null default 'Moderate' check (difficulty in ('Beginner', 'Easy', 'Moderate', 'Difficult', 'Advanced')),
  language text not null default 'English' check (language in ('English', 'Hindi', 'Hinglish')),
  question_text text not null,
  options_json jsonb not null,
  correct_index integer not null check (correct_index >= 0),
  explanation text not null,
  source_type text not null default 'generated_practice' check (source_type = 'generated_practice'),
  review_status text not null default 'draft' check (review_status in ('draft', 'pending_review', 'approved', 'rejected')),
  content_hash text unique,
  created_at timestamptz not null default now()
);

alter table public.generated_questions enable row level security;
create policy "Public reads approved generated practice questions"
  on public.generated_questions for select
  using (review_status = 'approved' or public.has_admin_permission('pyqs', 'read'));
create policy "Content admins manage generated questions"
  on public.generated_questions for all
  using (public.has_admin_permission('pyqs', 'manage'))
  with check (public.has_admin_permission('pyqs', 'manage'));

-- 2. Automated Quality Validation Results
create table if not exists public.question_validation_results (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.generated_questions(id) on delete cascade,
  is_valid boolean not null,
  checks_json jsonb not null default '{}'::jsonb,
  validated_at timestamptz not null default now()
);

alter table public.question_validation_results enable row level security;
create policy "Content admins read validation results"
  on public.question_validation_results for select
  using (public.has_admin_permission('pyqs', 'read'));

-- 3. Saved Student Practice Templates (private)
create table if not exists public.practice_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  config_json jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.practice_templates enable row level security;
create policy "Users manage own practice templates"
  on public.practice_templates for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Question Review Audit History
create table if not exists public.question_review_history (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.generated_questions(id) on delete cascade,
  reviewer_id uuid references auth.users(id) on delete set null,
  previous_status text,
  new_status text not null,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.question_review_history enable row level security;
create policy "Content admins read question review history"
  on public.question_review_history for select
  using (public.has_admin_permission('pyqs', 'read'));

create index if not exists idx_gen_q_lookup on public.generated_questions(exam_name, subject, topic, review_status);
