-- Job Prep — Adaptive Learning, Concept Mastery & Weakness Detection Schema (Supabase Postgres)
-- Apply AFTER `supabase/schema.sql` and `supabase/admin_cms_schema.sql`.
-- Responsible AI & Privacy Rules:
--   1. Minimum sample threshold enforced before weakness labeling (no single-mistake labels).
--   2. Every student's mastery profile, weaknesses & progress history are strictly private (`auth.uid() = user_id`).

-- 1. Topic Performance Metrics (aggregated per user/subject/topic)
create table if not exists public.topic_performance_metrics (
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  topic text not null,
  attempted_count integer not null default 0 check (attempted_count >= 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  avg_time_sec numeric(8,2),
  wrong_notebook_count integer not null default 0 check (wrong_notebook_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, subject, topic)
);

alter table public.topic_performance_metrics enable row level security;
create policy "Users isolate own topic metrics"
  on public.topic_performance_metrics for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Concept Mastery Levels (explainable status enum)
create table if not exists public.student_mastery_levels (
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  topic text not null,
  mastery_status text not null default 'Not Started' check (mastery_status in (
    'Not Started', 'Need More Data', 'Learning', 'Needs Practice', 'Improving', 'Proficient', 'Ready for Revision'
  )),
  confidence_note text,
  updated_at timestamptz not null default now(),
  primary key (user_id, subject, topic)
);

alter table public.student_mastery_levels enable row level security;
create policy "Users isolate own mastery levels"
  on public.student_mastery_levels for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Weakness Detection Results (evidence-backed, private)
create table if not exists public.weakness_detection_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  topic text not null,
  sample_size integer not null check (sample_size >= 3),
  accuracy_pct numeric(5,2) not null,
  recommended_action text not null,
  detected_at timestamptz not null default now()
);

alter table public.weakness_detection_results enable row level security;
create policy "Users isolate own weakness results"
  on public.weakness_detection_results for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Learning Path Templates (admin-configured exam roadmaps)
create table if not exists public.learning_path_templates (
  id text primary key,
  exam_name text not null,
  level text not null default 'Beginner' check (level in ('Beginner', 'Intermediate', 'Advanced')),
  ordered_topics_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.learning_path_templates enable row level security;
create policy "Public reads learning path templates"
  on public.learning_path_templates for select using (true);
create policy "Content admins manage learning paths"
  on public.learning_path_templates for all
  using (public.has_admin_permission('courses', 'manage'))
  with check (public.has_admin_permission('courses', 'manage'));

-- 5. Historical Learning Progress Snapshots (private)
create table if not exists public.learning_progress_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  snapshot_date date not null,
  readiness_score numeric(5,2),
  weekly_study_min integer default 0,
  accuracy_pct numeric(5,2),
  unique (user_id, snapshot_date)
);

alter table public.learning_progress_history enable row level security;
create policy "Users isolate own progress history"
  on public.learning_progress_history for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_weakness_user_date on public.weakness_detection_results(user_id, detected_at desc);
create index if not exists idx_progress_hist_user on public.learning_progress_history(user_id, snapshot_date desc);
