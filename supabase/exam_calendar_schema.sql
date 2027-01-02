-- Job Prep — Personal Examination Applications, Events, Reminders & Calendar Export Schema (Supabase Postgres)
-- Apply AFTER `supabase/recruitment_intel_schema.sql`.
-- Privacy Rule: All application references, fee status, notes, reminders & export history are strictly private (`auth.uid() = user_id`).
-- Never store application passwords, OTPs, or banking credentials.

-- 1. Student Personal Application Records
create table if not exists public.student_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  notice_id text references public.recruitment_notices(id) on delete set null,
  exam_name text not null,
  app_status text not null default 'Not Started' check (app_status in (
    'Not Started', 'Eligibility Checked', 'Documents Prepared', 'Application Started',
    'Application Submitted', 'Fee Payment Completed', 'Application Correction Required',
    'Admit Card Available', 'Examination Completed', 'Result Awaited', 'Selected', 'Not Selected', 'Withdrawn'
  )),
  private_ref_no text,
  submitted_date date,
  fee_paid boolean not null default false,
  notes text,
  updated_at timestamptz not null default now()
);

alter table public.student_applications enable row level security;
create policy "Users strictly isolate own applications"
  on public.student_applications for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Official Examination Calendar Events (public when confirmed/published)
create table if not exists public.examination_events (
  id uuid primary key default gen_random_uuid(),
  notice_id text references public.recruitment_notices(id) on delete cascade,
  exam_name text not null,
  event_type text not null check (event_type in ('opening', 'closing', 'correction', 'admit_card', 'exam_date', 'answer_key', 'result')),
  event_date date not null,
  is_confirmed boolean not null default false,
  source_url text check (source_url is null or source_url ~* '^https://'),
  updated_at timestamptz not null default now()
);

alter table public.examination_events enable row level security;
create policy "Public reads official examination events"
  on public.examination_events for select using (true);
create policy "Recruitment admins manage examination events"
  on public.examination_events for all
  using (public.has_admin_permission('recruitment_notices', 'manage'))
  with check (public.has_admin_permission('recruitment_notices', 'manage'));

-- 3. Configurable Deadline Reminders (private per user, deduplicated)
create table if not exists public.examination_reminders (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid not null references public.examination_events(id) on delete cascade,
  days_before integer not null check (days_before in (0, 1, 3, 7, 15, 30)),
  is_enabled boolean not null default true,
  last_sent_at timestamptz,
  primary key (user_id, event_id, days_before)
);

alter table public.examination_reminders enable row level security;
create policy "Users manage own deadline reminders"
  on public.examination_reminders for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Calendar Export Audit History (private)
create table if not exists public.calendar_export_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exported_count integer not null default 0,
  export_format text not null default 'ics',
  exported_at timestamptz not null default now()
);

alter table public.calendar_export_history enable row level security;
create policy "Users read own export history"
  on public.calendar_export_history for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_exam_events_date on public.examination_events(event_date asc);
create index if not exists idx_student_apps_user on public.student_applications(user_id, updated_at desc);
