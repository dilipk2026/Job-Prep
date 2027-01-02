-- Job Prep — Scholarships, Free Government Learning Platforms & Verification Schema (Supabase Postgres)
-- Apply AFTER `supabase/schema.sql` and `supabase/admin_cms_schema.sql`.
-- Transparency & Security Rules:
--   1. Clearly separates free learning access from optional paid certification fees.
--   2. Explicitly tracks `login_required` for every platform.
--   3. Never store scholarship portal passwords, OTPs, or public identity/income docs.

-- 1. Verified Official Scholarships Directory
create table if not exists public.scholarships (
  id text primary key,
  name text not null,
  authority text not null,
  scope text not null check (scope in ('Central', 'Uttar Pradesh', 'State', 'Private Foundation')),
  education_levels text[] default '{}',
  academic_year text,
  opening_date date,
  closing_date date,
  official_url text not null check (official_url ~* '^https://'),
  required_docs text,
  editorial_status text not null default 'draft' check (editorial_status in ('draft', 'pending_review', 'published', 'expired')),
  last_verified_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.scholarships enable row level security;
create policy "Public reads published scholarships"
  on public.scholarships for select
  using (editorial_status = 'published' or public.has_admin_permission('courses', 'read'));
create policy "Content admins manage scholarships"
  on public.scholarships for all
  using (public.has_admin_permission('courses', 'manage'))
  with check (public.has_admin_permission('courses', 'manage'));

-- 2. Structured Scholarship Eligibility Rules
create table if not exists public.scholarship_eligibility_rules (
  scholarship_id text primary key references public.scholarships(id) on delete cascade,
  min_qualification text,
  income_cap_note text,
  state_restriction text,
  category_notes text,
  official_rule_url text check (official_rule_url is null or official_rule_url ~* '^https://')
);

alter table public.scholarship_eligibility_rules enable row level security;
create policy "Public reads eligibility rules of published scholarships"
  on public.scholarship_eligibility_rules for select
  using (exists (select 1 from public.scholarships s where s.id = scholarship_id and s.editorial_status = 'published')
    or public.has_admin_permission('courses', 'read'));

-- 3. Free Government Learning & Skill Platforms
create table if not exists public.learning_platforms (
  id text primary key,
  name text not null,
  category text not null check (category in ('mooc', 'school', 'skills', 'digital_library', 'open_education')),
  official_url text not null check (official_url ~* '^https://'),
  is_free_learning boolean not null default true,
  certification_fee_note text,
  login_required boolean not null default false,
  languages text[] default '{English,Hindi}',
  last_verified_at timestamptz
);

alter table public.learning_platforms enable row level security;
create policy "Public reads learning platforms"
  on public.learning_platforms for select using (true);

-- 4. Resource Link Verification Logs (populated by server worker only)
create table if not exists public.resource_verification_logs (
  id uuid primary key default gen_random_uuid(),
  resource_type text not null,
  resource_id text not null,
  checked_url text not null check (checked_url ~* '^https://'),
  http_status integer,
  availability text not null check (availability in ('verified', 'unavailable', 'expired', 'needs_review')),
  checked_at timestamptz not null default now()
);

alter table public.resource_verification_logs enable row level security;
create policy "Admins read resource verification logs"
  on public.resource_verification_logs for select
  using (public.has_admin_permission('link_logs', 'read'));

-- 5. Student Saved Scholarships & Resources (private)
create table if not exists public.saved_education_resources (
  user_id uuid not null references auth.users(id) on delete cascade,
  resource_type text not null check (resource_type in ('scholarship', 'platform', 'course', 'pdf')),
  resource_id text not null,
  saved_at timestamptz not null default now(),
  primary key (user_id, resource_type, resource_id)
);

alter table public.saved_education_resources enable row level security;
create policy "Users manage own saved education resources"
  on public.saved_education_resources for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_scholarships_scope_close on public.scholarships(scope, closing_date);
