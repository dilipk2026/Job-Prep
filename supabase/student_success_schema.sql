-- Job Prep — Student Success, Selection Journey, Portfolio & Verified Stories Schema (Supabase Postgres)
-- Apply AFTER `supabase/schema.sql`, `supabase/community_schema.sql`, and `supabase/admin_cms_schema.sql`.
-- Security & Privacy Rules:
--   1. All achievement, attempt, goal, and evidence records are PRIVATE BY DEFAULT.
--   2. Public success stories require BOTH `publication_consent = true` AND `status = 'published'`.
--   3. Evidence documents are visible ONLY to the owning student and authorized admins (NEVER public).
--   4. Duplicate XP/reward claims are blocked by UNIQUE `(user_id, achievement_def_id)`.

-- 1. Student Privacy Settings (private by default)
create table if not exists public.student_privacy_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  profile_public boolean not null default false,
  show_target_exam boolean not null default true,
  show_platform_badges boolean not null default true,
  show_mock_stats boolean not null default false,
  show_exam_results boolean not null default false,
  show_personal_milestones boolean not null default false,
  preferred_language text not null default 'English' check (preferred_language in ('English', 'Hindi', 'Hinglish')),
  updated_at timestamptz not null default now()
);

alter table public.student_privacy_settings enable row level security;
create policy "Users manage own privacy settings"
  on public.student_privacy_settings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Examination Attempts (self-reported vs officially verified)
create table if not exists public.examination_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_name text not null,
  recruitment_year integer not null check (recruitment_year between 2000 and 2100),
  attempt_number integer not null default 1 check (attempt_number >= 1),
  stage text,
  exam_date date,
  score_text text,
  qualification_status text not null default 'in_progress' check (qualification_status in ('in_progress', 'qualified', 'not_qualified', 'appeared', 'selected')),
  observations text,
  next_goal text,
  verification_source text not null default 'self_reported' check (verification_source in ('self_reported', 'admin_verified')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.examination_attempts enable row level security;
create policy "Users manage own examination attempts"
  on public.examination_attempts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Selection Journey Stages (per examination attempt)
create table if not exists public.selection_journey_stages (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.examination_attempts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  stage_key text not null check (stage_key in (
    'notification', 'eligibility', 'applied', 'admit_card',
    'prelims_attempt', 'prelims_qual', 'mains_attempt', 'mains_qual',
    'interview_skill', 'doc_verify', 'final_result', 'selected'
  )),
  is_applicable boolean not null default true,
  completed boolean not null default false,
  completed_date date,
  updated_at timestamptz not null default now(),
  unique (attempt_id, stage_key)
);

alter table public.selection_journey_stages enable row level security;
create policy "Users manage own journey stages"
  on public.selection_journey_stages for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Personal Study & Exam Goals
create table if not exists public.student_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  goal_type text not null check (goal_type in ('Weekly Study', 'Monthly Target', 'Mock Test', 'Subject Completion', 'Exam Milestone')),
  target_value numeric(10,2) not null check (target_value > 0),
  current_value numeric(10,2) not null default 0 check (current_value >= 0),
  deadline date,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.student_goals enable row level security;
create policy "Users manage own student goals"
  on public.student_goals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Achievement Definitions (managed by Super Admin / read-only to students)
create table if not exists public.achievement_definitions (
  id text primary key,
  title text not null,
  category text not null,
  description text not null,
  xp_reward integer not null default 0 check (xp_reward >= 0),
  is_auto_verified boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.achievement_definitions enable row level security;
create policy "Anyone can read achievement definitions"
  on public.achievement_definitions for select
  using (true);
create policy "Super admins manage achievement definitions"
  on public.achievement_definitions for all
  using (public.has_admin_permission('platform_settings', 'manage'))
  with check (public.has_admin_permission('platform_settings', 'manage'));

-- 6. Student Achievements Portfolio (private by default)
create table if not exists public.student_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_def_id text references public.achievement_definitions(id) on delete set null,
  title text not null,
  category text not null,
  description text,
  exam_name text,
  earned_date date not null default current_date,
  evidence_status text not null default 'self_reported' check (evidence_status in ('platform_verified', 'admin_verified', 'self_reported')),
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.student_achievements enable row level security;
create policy "Users read own achievements or explicitly public ones"
  on public.student_achievements for select
  using (auth.uid() = user_id or is_public = true);
create policy "Users manage own personal achievements"
  on public.student_achievements for insert
  with check (auth.uid() = user_id and evidence_status = 'self_reported');
create policy "Users update own achievement visibility"
  on public.student_achievements for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
create policy "Users delete own personal achievements"
  on public.student_achievements for delete
  using (auth.uid() = user_id);

-- 7. Achievement Rewards Ledger (prevents duplicate XP grants)
create table if not exists public.achievement_rewards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_def_id text not null references public.achievement_definitions(id) on delete restrict,
  xp_granted integer not null check (xp_granted >= 0),
  granted_at timestamptz not null default now(),
  unique (user_id, achievement_def_id)
);

alter table public.achievement_rewards enable row level security;
create policy "Users read own reward ledger"
  on public.achievement_rewards for select
  using (auth.uid() = user_id);

-- 8. Student Success Stories (explicit consent required before publishing)
create table if not exists public.success_stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 5 and 180),
  exam_name text not null,
  recruitment_year integer,
  prep_duration text,
  challenges text,
  strategy text not null,
  resources_used text,
  advice_for_beginners text,
  publication_consent boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'under_review', 'verified', 'changes_requested', 'published', 'rejected')),
  is_verified boolean not null default false,
  reviewer_notes text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_story_publish_requires_consent check (status <> 'published' or publication_consent = true)
);

alter table public.success_stories enable row level security;
create policy "Public reads published consented stories"
  on public.success_stories for select
  using ((status = 'published' and publication_consent = true) or auth.uid() = author_id or public.has_admin_permission('content_approvals', 'read'));
create policy "Authors create own stories"
  on public.success_stories for insert
  with check (auth.uid() = author_id and status in ('draft', 'submitted') and is_verified = false);
create policy "Authors edit own draft or changes_requested stories"
  on public.success_stories for update
  using (auth.uid() = author_id and status in ('draft', 'changes_requested'))
  with check (auth.uid() = author_id and status in ('draft', 'submitted') and is_verified = false);
create policy "Admins review and update story status"
  on public.success_stories for update
  using (public.has_admin_permission('content_approvals', 'approve'))
  with check (public.has_admin_permission('content_approvals', 'approve'));
create policy "Authors delete own stories"
  on public.success_stories for delete
  using (auth.uid() = author_id);

-- 9. Supporting Evidence (strictly PRIVATE: owner + authorized verifier admins only)
create table if not exists public.success_story_evidence (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.success_stories(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null,
  doc_type text not null check (doc_type in ('redacted_scorecard', 'official_result_ref', 'other')),
  is_redacted_confirmed boolean not null default false,
  uploaded_at timestamptz not null default now()
);

alter table public.success_story_evidence enable row level security;
create policy "Only owner or reviewer reads evidence"
  on public.success_story_evidence for select
  using (auth.uid() = owner_id or public.has_admin_permission('content_approvals', 'approve'));
create policy "Owners upload own evidence"
  on public.success_story_evidence for insert
  with check (auth.uid() = owner_id);
create policy "Owners delete own evidence"
  on public.success_story_evidence for delete
  using (auth.uid() = owner_id);

-- 10. Success Story Approval History
create table if not exists public.success_story_approvals (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.success_stories(id) on delete cascade,
  reviewer_id uuid references auth.users(id) on delete set null,
  previous_status text,
  new_status text not null,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.success_story_approvals enable row level security;
create policy "Admins read story approvals"
  on public.success_story_approvals for select
  using (public.has_admin_permission('content_approvals', 'read'));

-- 11. Community Story Likes (anti-duplicate unique constraint)
create table if not exists public.story_likes (
  story_id uuid not null references public.success_stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

alter table public.story_likes enable row level security;
create policy "Public reads story likes"
  on public.story_likes for select
  using (true);
create policy "Users manage own likes"
  on public.story_likes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 12. Community Story Comments (with soft-hide moderation)
create table if not exists public.story_comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.success_stories(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  author_display_name text not null,
  body text not null check (char_length(body) between 2 and 3000),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.story_comments enable row level security;
create policy "Public reads visible comments"
  on public.story_comments for select
  using (not is_hidden or auth.uid() = author_id or public.has_admin_permission('community_reports', 'manage'));
create policy "Users post own comments"
  on public.story_comments for insert
  with check (auth.uid() = author_id);
create policy "Authors delete own comments"
  on public.story_comments for delete
  using (auth.uid() = author_id);

-- Seed core platform achievement definitions (matches js/modules/achievements.js)
insert into public.achievement_definitions (id, title, category, description, xp_reward, is_auto_verified) values
  ('first_session', 'First Study Session', 'Study Consistency', 'Log 1 focus session or study minute', 10, true),
  ('streak_7', '7-Day Streak', 'Study Consistency', 'Maintain a 7-day study streak', 50, true),
  ('streak_30', '30-Day Consistency', 'Study Consistency', 'Maintain a 30-day study streak', 150, true),
  ('pyq_100', '100 Questions Solved', 'PYQ Completion', 'Attempt 100 PYQ questions', 60, true),
  ('first_mock', 'First Mock Test', 'Mock-Test Performance', 'Complete 1 full mock test', 30, true),
  ('mock_90', '90% Score Club', 'Mock-Test Performance', 'Score 90%+ in any mock test', 100, true),
  ('first_course', 'First Syllabus Completion', 'Syllabus Completion', 'Complete 1 Free Course', 40, true)
on conflict (id) do nothing;

create index if not exists idx_exam_attempts_user on public.examination_attempts(user_id, recruitment_year desc);
create index if not exists idx_student_goals_user on public.student_goals(user_id, status);
create index if not exists idx_stories_public_search on public.success_stories(status, exam_name, recruitment_year);
create index if not exists idx_story_comments_story on public.story_comments(story_id, created_at desc);
