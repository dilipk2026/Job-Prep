-- Job Prep — Enterprise Admin CMS & Multi-Role RBAC Schema (Supabase Postgres)
-- Apply AFTER `supabase/schema.sql` and `supabase/community_schema.sql`.
-- Security model:
--   1. Zero hardcoded passwords or secrets. Authentication uses Supabase Auth (`auth.users`).
--   2. Strict Row-Level Security (RLS) enabled on EVERY table.
--   3. Role checks execute server-side inside Postgres via `public.has_admin_permission(...)`.
--   4. Append-only `admin_audit_logs` (no client UPDATE/DELETE policies; never log tokens/secrets).

-- 1. Admin Roles
create table if not exists public.admin_roles (
  id text primary key check (id in ('super_admin', 'content_admin', 'recruitment_admin', 'moderator', 'analyst')),
  display_name text not null,
  description text not null,
  created_at timestamptz not null default now()
);

alter table public.admin_roles enable row level security;

-- 2. Role Permissions Matrix
create table if not exists public.admin_permissions (
  role_id text not null references public.admin_roles(id) on delete cascade,
  resource text not null,
  action text not null check (action in ('read', 'create', 'update', 'delete', 'publish', 'approve', 'export', 'manage')),
  primary key (role_id, resource, action)
);

alter table public.admin_permissions enable row level security;

-- 3. Role Assignments (mapped to real Supabase Auth users)
create table if not exists public.admin_role_assignments (
  user_id uuid not null references auth.users(id) on delete cascade,
  role_id text not null references public.admin_roles(id) on delete cascade,
  is_active boolean not null default true,
  assigned_by uuid references auth.users(id) on delete set null,
  assigned_at timestamptz not null default now(),
  primary key (user_id, role_id)
);

alter table public.admin_role_assignments enable row level security;

-- Server-side RBAC check helper (used by RLS policies below)
create or replace function public.has_admin_permission(p_resource text, p_action text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_role_assignments ara
    join public.admin_permissions ap on ap.role_id = ara.role_id
    where ara.user_id = auth.uid()
      and ara.is_active = true
      and (
        (ap.resource = '*' and ap.action = 'manage')
        or (ap.resource = p_resource and ap.action = p_action)
        or (ap.resource = p_resource and ap.action = 'manage')
      )
  );
$$;

-- RLS policies for RBAC metadata tables
create policy "Admins read roles"
  on public.admin_roles for select
  using (exists (select 1 from public.admin_role_assignments where user_id = auth.uid() and is_active = true));

create policy "Admins read permissions"
  on public.admin_permissions for select
  using (exists (select 1 from public.admin_role_assignments where user_id = auth.uid() and is_active = true));

create policy "Users read own role assignments"
  on public.admin_role_assignments for select
  using (user_id = auth.uid() or public.has_admin_permission('roles', 'manage'));

create policy "Super admins manage role assignments"
  on public.admin_role_assignments for all
  using (public.has_admin_permission('roles', 'manage'))
  with check (public.has_admin_permission('roles', 'manage'));

-- 4. Editorial Content Revisions (immutable version snapshots)
create table if not exists public.content_revisions (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('course', 'playlist', 'pyq', 'mock_test', 'current_affair', 'recruitment_notice', 'study_material', 'static_page')),
  entity_id text not null,
  version_no integer not null check (version_no > 0),
  snapshot_json jsonb not null,
  editor_id uuid references auth.users(id) on delete set null,
  change_summary text,
  created_at timestamptz not null default now(),
  unique (entity_type, entity_id, version_no)
);

alter table public.content_revisions enable row level security;
create policy "Content/Analyst admins read revisions"
  on public.content_revisions for select
  using (public.has_admin_permission('content_approvals', 'read') or public.has_admin_permission('courses', 'read'));
create policy "Authorized editors insert revisions"
  on public.content_revisions for insert
  with check (
    auth.uid() = editor_id
    and (public.has_admin_permission('courses', 'update') or public.has_admin_permission('recruitment_notices', 'update'))
  );

-- 5. Editorial Approval Workflow (Draft -> Pending Review -> Approved / Rejected)
create table if not exists public.content_approvals (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('course', 'playlist', 'pyq', 'mock_test', 'current_affair', 'recruitment_notice', 'study_material', 'static_page')),
  entity_id text not null,
  status text not null default 'pending_review' check (status in ('draft', 'pending_review', 'approved', 'rejected', 'published')),
  submitted_by uuid references auth.users(id) on delete set null,
  reviewer_id uuid references auth.users(id) on delete set null,
  review_notes text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);

alter table public.content_approvals enable row level security;
create policy "Authorized admins read approvals"
  on public.content_approvals for select
  using (public.has_admin_permission('content_approvals', 'read'));
create policy "Editors submit approvals"
  on public.content_approvals for insert
  with check (auth.uid() = submitted_by and public.has_admin_permission('content_approvals', 'create'));
create policy "Reviewers update approval status"
  on public.content_approvals for update
  using (public.has_admin_permission('content_approvals', 'approve'))
  with check (public.has_admin_permission('content_approvals', 'approve'));

-- 6. Official Recruitment Notices (public read when published; Recruitment Admin writes)
create table if not exists public.recruitment_notices (
  id text primary key,
  title text not null,
  category text not null check (category in ('SSC', 'Railway', 'Banking', 'UP Govt', 'Other')),
  organization text,
  last_date date,
  official_url text not null check (official_url ~* '^https://'),
  summary text,
  editorial_status text not null default 'draft' check (editorial_status in ('draft', 'pending_review', 'published', 'archived')),
  verified_at timestamptz,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.recruitment_notices enable row level security;
create policy "Public reads published recruitment notices"
  on public.recruitment_notices for select
  using (editorial_status = 'published' or public.has_admin_permission('recruitment_notices', 'read'));
create policy "Recruitment admins manage notices"
  on public.recruitment_notices for all
  using (public.has_admin_permission('recruitment_notices', 'manage'))
  with check (public.has_admin_permission('recruitment_notices', 'manage'));

-- 7. Bulk Import Jobs (CSV / JSON dry-run & audit tracking)
create table if not exists public.import_jobs (
  id uuid primary key default gen_random_uuid(),
  target_table text not null,
  file_format text not null check (file_format in ('json', 'csv')),
  dry_run boolean not null default true,
  total_rows integer not null default 0,
  imported_rows integer not null default 0,
  duplicate_rows integer not null default 0,
  invalid_rows integer not null default 0,
  error_report_json jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.import_jobs enable row level security;
create policy "Admins read import jobs"
  on public.import_jobs for select
  using (public.has_admin_permission('import_jobs', 'read'));
create policy "Content admins create import jobs"
  on public.import_jobs for insert
  with check (auth.uid() = created_by and public.has_admin_permission('import_jobs', 'create'));

-- 8. Server-Side Link Verification Logs (populated by Edge Function / worker, NOT browser)
create table if not exists public.link_verification_logs (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id text not null,
  checked_url text not null check (checked_url ~* '^https://'),
  http_status integer,
  is_reachable boolean not null default false,
  error_note text,
  checked_at timestamptz not null default now()
);

alter table public.link_verification_logs enable row level security;
create policy "Admins read link verification logs"
  on public.link_verification_logs for select
  using (public.has_admin_permission('link_logs', 'read'));

-- 9. Platform Settings (non-secret runtime flags only)
create table if not exists public.platform_settings (
  setting_key text primary key,
  json_value jsonb not null default '{}'::jsonb,
  description text,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.platform_settings enable row level security;
create policy "Super admins manage platform settings"
  on public.platform_settings for all
  using (public.has_admin_permission('platform_settings', 'manage'))
  with check (public.has_admin_permission('platform_settings', 'manage'));

-- 10. Notification Campaigns (queued for backend dispatcher — zero fake sends)
create table if not exists public.notification_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  channel text not null check (channel in ('in_app', 'web_push', 'email')),
  audience_filter_json jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'sent', 'cancelled')),
  scheduled_for timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.notification_campaigns enable row level security;
create policy "Admins read notification campaigns"
  on public.notification_campaigns for select
  using (public.has_admin_permission('notification_campaigns', 'read'));
create policy "Super admins manage campaigns"
  on public.notification_campaigns for all
  using (public.has_admin_permission('notification_campaigns', 'manage'))
  with check (public.has_admin_permission('notification_campaigns', 'manage'));

-- 11. Append-Only Admin Audit Logs (no UPDATE/DELETE policies)
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.admin_audit_logs enable row level security;
create policy "Authorized admins read audit logs"
  on public.admin_audit_logs for select
  using (public.has_admin_permission('audit_logs', 'read'));
create policy "Authenticated admins append audit logs"
  on public.admin_audit_logs for insert
  with check (
    auth.uid() = actor_id
    and exists (select 1 from public.admin_role_assignments where user_id = auth.uid() and is_active = true)
  );

-- Seed default roles (idempotent)
insert into public.admin_roles (id, display_name, description) values
  ('super_admin', 'Super Admin', 'Full control over roles, settings, content approvals, campaigns, and audit logs.'),
  ('content_admin', 'Content Admin', 'Manages courses, playlists, PYQs, mock tests, current affairs, and bulk imports.'),
  ('recruitment_admin', 'Recruitment Admin', 'Manages verified official recruitment notices, deadlines, and link logs.'),
  ('moderator', 'Moderator', 'Reviews community reports and moderates discussions safely.'),
  ('analyst', 'Analyst', 'Read-only access to audit logs, import reports, approvals, and link checks.')
on conflict (id) do nothing;

-- Seed role permissions matrix (idempotent)
insert into public.admin_permissions (role_id, resource, action) values
  ('super_admin', '*', 'manage'),
  ('content_admin', 'courses', 'manage'),
  ('content_admin', 'pyqs', 'manage'),
  ('content_admin', 'current_affairs', 'manage'),
  ('content_admin', 'content_approvals', 'read'),
  ('content_admin', 'content_approvals', 'create'),
  ('content_admin', 'import_jobs', 'read'),
  ('content_admin', 'import_jobs', 'create'),
  ('content_admin', 'link_logs', 'read'),
  ('recruitment_admin', 'recruitment_notices', 'manage'),
  ('recruitment_admin', 'content_approvals', 'read'),
  ('recruitment_admin', 'content_approvals', 'create'),
  ('recruitment_admin', 'link_logs', 'read'),
  ('moderator', 'community_reports', 'manage'),
  ('moderator', 'audit_logs', 'read'),
  ('analyst', 'audit_logs', 'read'),
  ('analyst', 'import_jobs', 'read'),
  ('analyst', 'link_logs', 'read'),
  ('analyst', 'content_approvals', 'read')
on conflict (role_id, resource, action) do nothing;

create index if not exists idx_approvals_status on public.content_approvals(status, submitted_at desc);
create index if not exists idx_recruitment_last_date on public.recruitment_notices(last_date);
create index if not exists idx_link_logs_checked_at on public.link_verification_logs(checked_at desc);
create index if not exists idx_audit_created_at on public.admin_audit_logs(created_at desc);
