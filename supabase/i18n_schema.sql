-- Job Prep — Multilingual Content, Translations, Glossary & Language Analytics Schema (Supabase Postgres)
-- Apply AFTER `supabase/schema.sql` and `supabase/admin_cms_schema.sql`.
-- Security & Quality Rules:
--   1. Machine-generated translations (`is_ai_generated = true`) are NOT auto-published (`review_status` defaults to 'draft').
--   2. Stable content IDs link EN / HI / Hinglish versions so student progress is NEVER duplicated on language switch.
--   3. Language analytics store AGGREGATED daily counts only (zero individual student PII).

-- 1. Supported Languages
create table if not exists public.supported_languages (
  code text primary key check (code in ('en', 'hi', 'hinglish')),
  display_name text not null,
  native_name text not null,
  is_active boolean not null default true
);

alter table public.supported_languages enable row level security;
create policy "Public reads supported languages"
  on public.supported_languages for select using (true);

insert into public.supported_languages (code, display_name, native_name) values
  ('en', 'English', 'English'),
  ('hi', 'Hindi', 'हिंदी'),
  ('hinglish', 'Hinglish', 'Hinglish')
on conflict (code) do nothing;

-- 2. Course Translations (linked to logical `public_courses.id`)
create table if not exists public.course_translations (
  course_id text not null references public.public_courses(id) on delete cascade,
  lang_code text not null references public.supported_languages(code) on delete restrict,
  title text not null,
  description text,
  objectives text,
  notes text,
  is_ai_generated boolean not null default false,
  review_status text not null default 'draft' check (review_status in ('draft', 'pending_review', 'approved', 'published')),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (course_id, lang_code)
);

alter table public.course_translations enable row level security;
create policy "Public reads published course translations"
  on public.course_translations for select
  using (review_status = 'published' or public.has_admin_permission('courses', 'read'));
create policy "Content admins manage course translations"
  on public.course_translations for all
  using (public.has_admin_permission('courses', 'manage'))
  with check (public.has_admin_permission('courses', 'manage'));

-- 3. Question / PYQ Translations (preserves original question meaning & ID)
create table if not exists public.question_translations (
  question_id text not null,
  lang_code text not null references public.supported_languages(code) on delete restrict,
  question_text text not null,
  options_json jsonb,
  explanation_text text,
  is_ai_generated boolean not null default false,
  review_status text not null default 'draft' check (review_status in ('draft', 'pending_review', 'approved', 'published')),
  reviewer_id uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (question_id, lang_code)
);

alter table public.question_translations enable row level security;
create policy "Public reads published question translations"
  on public.question_translations for select
  using (review_status = 'published' or public.has_admin_permission('pyqs', 'read'));
create policy "Content admins manage question translations"
  on public.question_translations for all
  using (public.has_admin_permission('pyqs', 'manage'))
  with check (public.has_admin_permission('pyqs', 'manage'));

-- 4. Government Examination Terminology Glossary
create table if not exists public.glossary_entries (
  id text primary key,
  term_en text not null,
  term_hi text not null,
  term_hinglish text not null,
  category text not null,
  notes text,
  is_verified boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.glossary_entries enable row level security;
create policy "Public reads verified glossary entries"
  on public.glossary_entries for select using (true);
create policy "Content admins manage glossary"
  on public.glossary_entries for all
  using (public.has_admin_permission('courses', 'manage'))
  with check (public.has_admin_permission('courses', 'manage'));

-- 5. Translation Review History
create table if not exists public.translation_reviews (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('course', 'question', 'glossary', 'subject', 'ui')),
  entity_id text not null,
  lang_code text not null references public.supported_languages(code) on delete restrict,
  reviewer_id uuid references auth.users(id) on delete set null,
  status text not null check (status in ('draft', 'pending_review', 'approved', 'changes_requested', 'rejected')),
  notes text,
  created_at timestamptz not null default now()
);

alter table public.translation_reviews enable row level security;
create policy "Admins read translation reviews"
  on public.translation_reviews for select
  using (public.has_admin_permission('content_approvals', 'read'));

-- 6. Aggregated Language Analytics (zero individual student PII)
create table if not exists public.language_usage_daily (
  stat_date date not null,
  lang_code text not null references public.supported_languages(code) on delete restrict,
  resource_type text not null,
  view_count integer not null default 0 check (view_count >= 0),
  primary key (stat_date, lang_code, resource_type)
);

alter table public.language_usage_daily enable row level security;
create policy "Admins read aggregated language usage"
  on public.language_usage_daily for select
  using (public.has_admin_permission('audit_logs', 'read'));

create index if not exists idx_course_tr_lang on public.course_translations(lang_code, review_status);
create index if not exists idx_question_tr_lang on public.question_translations(lang_code, review_status);
create index if not exists idx_glossary_cat on public.glossary_entries(category);
