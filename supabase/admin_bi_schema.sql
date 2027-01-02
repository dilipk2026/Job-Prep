-- Job Prep — Admin Business Intelligence, Aggregated Analytics & Scheduled Reports (Supabase Postgres)
-- Apply AFTER `supabase/admin_cms_schema.sql`.
-- Privacy Rule: Analytics aggregates store COUNTS only — never expose private student identities or application numbers.

-- 1. Structured Analytics Events (retention-controlled, no passwords/tokens)
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  entity_type text,
  lang_code text,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.analytics_events enable row level security;
create policy "Analysts and super admins read analytics events"
  on public.analytics_events for select
  using (public.has_admin_permission('audit_logs', 'read'));

-- 2. Daily Pre-Aggregated Metrics (avoids expensive real-time full table scans)
create table if not exists public.analytics_aggregates (
  stat_date date not null,
  metric_key text not null,
  dimension text not null default 'all',
  metric_value numeric(14,2) not null default 0,
  updated_at timestamptz not null default now(),
  primary key (stat_date, metric_key, dimension)
);

alter table public.analytics_aggregates enable row level security;
create policy "Authorized admins read aggregated metrics"
  on public.analytics_aggregates for select
  using (public.has_admin_permission('audit_logs', 'read'));

-- 3. Scheduled Admin Reports (deduped delivery log)
create table if not exists public.scheduled_reports (
  id uuid primary key default gen_random_uuid(),
  report_name text not null,
  report_type text not null check (report_type in ('students', 'courses', 'exams', 'questions', 'recruitment', 'ai_usage', 'moderation', 'health')),
  cadence text not null check (cadence in ('daily', 'weekly', 'monthly')),
  format text not null default 'csv' check (format in ('csv', 'json')),
  is_active boolean not null default false,
  last_run_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.scheduled_reports enable row level security;
create policy "Super admins manage scheduled reports"
  on public.scheduled_reports for all
  using (public.has_admin_permission('platform_settings', 'manage'))
  with check (public.has_admin_permission('platform_settings', 'manage'));

-- 4. Targeted Admin Announcements
create table if not exists public.admin_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  target_exam text default 'all',
  target_lang text default 'all' check (target_lang in ('all', 'en', 'hi', 'hinglish')),
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published', 'archived')),
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.admin_announcements enable row level security;
create policy "Public reads published announcements"
  on public.admin_announcements for select
  using (status = 'published' or public.has_admin_permission('notification_campaigns', 'read'));
create policy "Super admins manage announcements"
  on public.admin_announcements for all
  using (public.has_admin_permission('notification_campaigns', 'manage'))
  with check (public.has_admin_permission('notification_campaigns', 'manage'));

create index if not exists idx_analytics_events_created on public.analytics_events(created_at desc);
create index if not exists idx_analytics_agg_metric on public.analytics_aggregates(metric_key, stat_date desc);
