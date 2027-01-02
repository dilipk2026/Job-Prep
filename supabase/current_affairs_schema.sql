-- Job Prep — Current Affairs, Schemes, Reports, Digests & Verification Schema (Supabase Postgres)
-- Apply AFTER `supabase/schema.sql` and `supabase/admin_cms_schema.sql`.
-- Editorial Integrity Rules:
--   1. RSS/automated fetches land as `editorial_status = 'pending_review'` (NEVER auto-published).
--   2. Every article, scheme & report requires an `https://` official source URL.
--   3. Never mix report rankings across different edition years.

-- 1. Authorized News & Official RSS Sources
create table if not exists public.news_sources (
  id text primary key,
  name text not null,
  source_url text not null check (source_url ~* '^https://'),
  source_type text not null check (source_type in ('official_govt', 'rbi_regulator', 'up_govt', 'public_broadcaster', 'rss_feed')),
  is_active boolean not null default true,
  last_checked_at timestamptz
);

alter table public.news_sources enable row level security;
create policy "Public reads active news sources"
  on public.news_sources for select using (true);
create policy "Content admins manage news sources"
  on public.news_sources for all
  using (public.has_admin_permission('current_affairs', 'manage'))
  with check (public.has_admin_permission('current_affairs', 'manage'));

-- 2. Verified Current Affairs Articles
create table if not exists public.current_affairs_articles (
  id text primary key,
  headline text not null,
  category text not null,
  published_date date not null,
  summary text,
  exam_relevance text,
  key_facts text,
  source_id text references public.news_sources(id) on delete set null,
  source_url text not null check (source_url ~* '^https://'),
  lang_code text not null default 'en' check (lang_code in ('en', 'hi', 'hinglish')),
  is_ai_summary boolean not null default false,
  editorial_status text not null default 'pending_review' check (editorial_status in ('draft', 'pending_review', 'verified', 'published', 'archived')),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.current_affairs_articles enable row level security;
create policy "Public reads published current affairs"
  on public.current_affairs_articles for select
  using (editorial_status = 'published' or public.has_admin_permission('current_affairs', 'read'));
create policy "Content admins manage current affairs"
  on public.current_affairs_articles for all
  using (public.has_admin_permission('current_affairs', 'manage'))
  with check (public.has_admin_permission('current_affairs', 'manage'));

-- 3. Central & UP Government Schemes Reference
create table if not exists public.government_schemes (
  id text primary key,
  scheme_name text not null,
  jurisdiction text not null check (jurisdiction in ('Central', 'Uttar Pradesh', 'Other State')),
  ministry_or_dept text,
  launch_date date,
  objective text,
  beneficiaries text,
  official_url text not null check (official_url ~* '^https://'),
  editorial_status text not null default 'draft' check (editorial_status in ('draft', 'pending_review', 'published')),
  updated_at timestamptz not null default now()
);

alter table public.government_schemes enable row level security;
create policy "Public reads published schemes"
  on public.government_schemes for select
  using (editorial_status = 'published' or public.has_admin_permission('current_affairs', 'read'));

-- 4. Official Reports, Rankings & Indices (edition-year keyed)
create table if not exists public.reports_and_indices (
  id text primary key,
  title text not null,
  edition_year integer not null check (edition_year between 1990 and 2100),
  publishing_org text not null,
  key_findings text,
  official_url text not null check (official_url ~* '^https://'),
  published_date date,
  editorial_status text not null default 'draft' check (editorial_status in ('draft', 'pending_review', 'published'))
);

alter table public.reports_and_indices enable row level security;
create policy "Public reads published reports and indices"
  on public.reports_and_indices for select
  using (editorial_status = 'published' or public.has_admin_permission('current_affairs', 'read'));

-- 5. Monthly Revision Magazines
create table if not exists public.monthly_magazines (
  id text primary key,
  month_key text not null check (month_key ~ '^\d{4}-\d{2}$'),
  title text not null,
  lang_code text not null default 'en' check (lang_code in ('en', 'hi', 'hinglish')),
  article_ids_json jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz
);

alter table public.monthly_magazines enable row level security;
create policy "Public reads published monthly magazines"
  on public.monthly_magazines for select
  using (status = 'published' or public.has_admin_permission('current_affairs', 'read'));

-- 6. Article Verification Audit Logs
create table if not exists public.article_verification_logs (
  id uuid primary key default gen_random_uuid(),
  article_id text not null references public.current_affairs_articles(id) on delete cascade,
  reviewer_id uuid references auth.users(id) on delete set null,
  action text not null,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.article_verification_logs enable row level security;
create policy "Content admins read verification logs"
  on public.article_verification_logs for select
  using (public.has_admin_permission('current_affairs', 'read'));

create index if not exists idx_ca_pub_date on public.current_affairs_articles(published_date desc, category);
create index if not exists idx_schemes_jur on public.government_schemes(jurisdiction, editorial_status);
create index if not exists idx_reports_edition on public.reports_and_indices(edition_year desc);
