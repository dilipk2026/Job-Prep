-- Job Prep — Government Job Notification Intelligence Extension Schema (Supabase Postgres)
-- Apply AFTER `supabase/admin_cms_schema.sql` (reuses `public.recruitment_notices`).
-- Security & Integrity Rules:
--   1. Never auto-publish unverified corrigenda or scraped updates (`review_status` defaults to 'pending_review').
--   2. Student saved jobs, subscriptions, and checklists are STRICTLY PRIVATE (`auth.uid() = user_id`).
--   3. Never store application passwords, OTPs, or unnecessary DOB records.

-- 1. Recruiting Organizations Directory
create table if not exists public.recruitment_organizations (
  id text primary key,
  name text not null,
  category text not null check (category in ('SSC', 'Railway', 'Banking', 'UPSC', 'UP Govt', 'State Govt', 'PSU', 'Teaching', 'Defence', 'Other')),
  official_website text not null check (official_website ~* '^https://'),
  state_scope text default 'All India',
  updated_at timestamptz not null default now()
);

alter table public.recruitment_organizations enable row level security;
create policy "Public reads official organizations"
  on public.recruitment_organizations for select using (true);
create policy "Recruitment admins manage organizations"
  on public.recruitment_organizations for all
  using (public.has_admin_permission('recruitment_notices', 'manage'))
  with check (public.has_admin_permission('recruitment_notices', 'manage'));

-- 2. Recruitment Posts & Vacancies (linked to `public.recruitment_notices`)
create table if not exists public.recruitment_posts (
  id uuid primary key default gen_random_uuid(),
  notice_id text not null references public.recruitment_notices(id) on delete cascade,
  post_name text not null,
  total_vacancies integer check (total_vacancies is null or total_vacancies >= 0),
  qualification_text text,
  pay_level_text text,
  job_location text
);

alter table public.recruitment_posts enable row level security;
create policy "Public reads posts of published notices"
  on public.recruitment_posts for select
  using (exists (select 1 from public.recruitment_notices n where n.id = notice_id and n.editorial_status = 'published')
    or public.has_admin_permission('recruitment_notices', 'read'));

-- 3. Structured Eligibility Rules (for official cutoff-date evaluation)
create table if not exists public.recruitment_eligibility_rules (
  notice_id text primary key references public.recruitment_notices(id) on delete cascade,
  min_age integer check (min_age between 15 and 45),
  max_age integer check (max_age between 18 and 65),
  age_cutoff_date date,
  relaxation_notes text,
  min_qualification text,
  official_rule_url text check (official_rule_url is null or official_rule_url ~* '^https://'),
  updated_at timestamptz not null default now()
);

alter table public.recruitment_eligibility_rules enable row level security;
create policy "Public reads published eligibility rules"
  on public.recruitment_eligibility_rules for select
  using (exists (select 1 from public.recruitment_notices n where n.id = notice_id and n.editorial_status = 'published')
    or public.has_admin_permission('recruitment_notices', 'read'));

-- 4. Official Recruitment Documents & Corrigenda Links
create table if not exists public.recruitment_documents (
  id uuid primary key default gen_random_uuid(),
  notice_id text not null references public.recruitment_notices(id) on delete cascade,
  title text not null,
  doc_type text not null check (doc_type in ('notification_pdf', 'syllabus', 'admit_card', 'answer_key', 'result', 'corrigendum')),
  official_url text not null check (official_url ~* '^https://'),
  published_date date,
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.recruitment_documents enable row level security;
create policy "Public reads verified recruitment documents"
  on public.recruitment_documents for select
  using (is_verified = true or public.has_admin_permission('recruitment_notices', 'read'));

-- 5. Change Detection & Review Queue (never auto-published)
create table if not exists public.recruitment_updates (
  id uuid primary key default gen_random_uuid(),
  notice_id text not null references public.recruitment_notices(id) on delete cascade,
  change_summary text not null,
  source_url text not null check (source_url ~* '^https://'),
  review_status text not null default 'pending_review' check (review_status in ('pending_review', 'verified', 'published', 'dismissed')),
  detected_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz
);

alter table public.recruitment_updates enable row level security;
create policy "Recruitment admins review detected changes"
  on public.recruitment_updates for all
  using (public.has_admin_permission('recruitment_notices', 'manage'))
  with check (public.has_admin_permission('recruitment_notices', 'manage'));

-- 6. Student Saved Recruitments (private)
create table if not exists public.saved_recruitments (
  user_id uuid not null references auth.users(id) on delete cascade,
  notice_id text not null references public.recruitment_notices(id) on delete cascade,
  app_status text not null default 'Interested' check (app_status in ('Interested', 'Preparing', 'Application Started', 'Applied', 'Not Interested')),
  saved_at timestamptz not null default now(),
  primary key (user_id, notice_id)
);

alter table public.saved_recruitments enable row level security;
create policy "Users manage own saved recruitments"
  on public.saved_recruitments for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7. Student Recruitment Alert Subscriptions (private)
create table if not exists public.recruitment_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  qualification_band text default 'all',
  channel text not null default 'in_app' check (channel in ('in_app', 'web_push', 'email')),
  created_at timestamptz not null default now(),
  unique (user_id, category, channel)
);

alter table public.recruitment_subscriptions enable row level security;
create policy "Users manage own alert subscriptions"
  on public.recruitment_subscriptions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 8. Private Application Preparation Checklists
create table if not exists public.application_checklists (
  user_id uuid not null references auth.users(id) on delete cascade,
  notice_id text not null references public.recruitment_notices(id) on delete cascade,
  checklist_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, notice_id)
);

alter table public.application_checklists enable row level security;
create policy "Users manage own application checklists"
  on public.application_checklists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_rec_posts_notice on public.recruitment_posts(notice_id);
create index if not exists idx_rec_docs_notice on public.recruitment_documents(notice_id, doc_type);
create index if not exists idx_rec_updates_status on public.recruitment_updates(review_status, detected_at desc);
