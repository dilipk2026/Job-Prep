-- Job Prep — Optional Multi-User Student Community & Doubt-Solving Schema (Supabase Postgres)
-- Apply AFTER `supabase/schema.sql` once Supabase Auth is enabled.
-- Security: Every mutation requires `auth.uid()`, ownership checks protect edits/deletes,
-- and emails/credentials are never exposed in public discussion queries.

create table if not exists public.communities (
  id text primary key,
  slug text unique not null,
  name text not null,
  category text not null check (category in ('SSC', 'Railway', 'Banking', 'UP Govt')),
  description text,
  created_at timestamptz not null default now()
);

alter table public.communities enable row level security;
create policy "Public can read communities" on public.communities for select using (true);

create table if not exists public.community_members (
  community_id text not null references public.communities(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

alter table public.community_members enable row level security;
create policy "Users manage own memberships"
  on public.community_members for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.discussions (
  id uuid primary key default gen_random_uuid(),
  community_id text not null references public.communities(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  author_display_name text not null,
  title text not null check (char_length(title) between 5 and 180),
  body text not null check (char_length(body) between 10 and 8000),
  subject text,
  topic text,
  language text not null default 'English' check (language in ('English', 'Hindi', 'Hinglish')),
  pyq_ref_id text,
  is_doubt boolean not null default false,
  is_solved boolean not null default false,
  accepted_answer_id uuid,
  is_locked boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.discussions enable row level security;
create policy "Public reads visible discussions"
  on public.discussions for select using (not is_hidden or auth.uid() = author_id);
create policy "Authenticated users create own discussions"
  on public.discussions for insert with check (auth.uid() = author_id);
create policy "Authors edit own unlocked discussions"
  on public.discussions for update using (auth.uid() = author_id and not is_locked);
create policy "Authors delete own discussions"
  on public.discussions for delete using (auth.uid() = author_id);

create table if not exists public.discussion_answers (
  id uuid primary key default gen_random_uuid(),
  discussion_id uuid not null references public.discussions(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  author_display_name text not null,
  body text not null check (char_length(body) between 2 and 6000),
  is_ai_draft boolean not null default false,
  is_accepted boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.discussion_answers enable row level security;
create policy "Public reads visible answers"
  on public.discussion_answers for select using (not is_hidden or auth.uid() = author_id);
create policy "Authenticated users post own answers"
  on public.discussion_answers for insert with check (auth.uid() = author_id);
create policy "Authors delete own answers"
  on public.discussion_answers for delete using (auth.uid() = author_id);

create table if not exists public.discussion_bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  discussion_id uuid not null references public.discussions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, discussion_id)
);

alter table public.discussion_bookmarks enable row level security;
create policy "Users isolate own bookmarks"
  on public.discussion_bookmarks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('discussion', 'answer', 'user')),
  target_id text not null,
  reason text not null check (char_length(reason) between 5 and 500),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed', 'actioned')),
  created_at timestamptz not null default now()
);

alter table public.community_reports enable row level security;
create policy "Users submit and read own reports"
  on public.community_reports for select using (auth.uid() = reporter_id);
create policy "Authenticated users create reports"
  on public.community_reports for insert with check (auth.uid() = reporter_id);

create table if not exists public.community_reputation (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('helpful_answer', 'accepted_answer', 'useful_discussion', 'verified_contribution')),
  points integer not null check (points between -50 and 100),
  source_ref text not null,
  created_at timestamptz not null default now(),
  unique (user_id, event_type, source_ref)
);

alter table public.community_reputation enable row level security;
create policy "Users read own reputation"
  on public.community_reputation for select using (auth.uid() = user_id);

-- Performance indexes
create index if not exists idx_discussions_community_created on public.discussions(community_id, created_at desc);
create index if not exists idx_discussions_subject_lang on public.discussions(subject, language);
create index if not exists idx_answers_discussion on public.discussion_answers(discussion_id, created_at asc);
