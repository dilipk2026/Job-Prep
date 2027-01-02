-- Job Prep — Community Extensions: Votes, Study Groups, Rooms, Mentorship & Events (Supabase Postgres)
-- Apply AFTER `supabase/community_schema.sql` and `supabase/admin_cms_schema.sql`.
-- Security & Honesty Rules:
--   1. Prevents vote manipulation via UNIQUE `(user_id, target_type, target_id)`.
--   2. Never exposes student emails or phone numbers.
--   3. `is_verified_educator` defaults to FALSE and can ONLY be granted by authorized admins.

-- 1. Anti-Abuse Community Votes
create table if not exists public.community_votes (
  user_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('discussion', 'answer')),
  target_id uuid not null,
  vote_value smallint not null check (vote_value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

alter table public.community_votes enable row level security;
create policy "Public reads vote counts"
  on public.community_votes for select using (true);
create policy "Authenticated users cast own vote"
  on public.community_votes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Collaborative Study Groups
create table if not exists public.study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 120),
  exam_name text not null,
  description text,
  rules text,
  is_private boolean not null default false,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.study_groups enable row level security;
create policy "Public reads non-private groups"
  on public.study_groups for select
  using (not is_private or auth.uid() = created_by);
create policy "Authenticated users create groups"
  on public.study_groups for insert
  with check (auth.uid() = created_by);
create policy "Group creators update own groups"
  on public.study_groups for update
  using (auth.uid() = created_by)
  with check (auth.uid() = created_by);

-- 3. Group Memberships & Join Requests
create table if not exists public.group_memberships (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'moderator', 'admin')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'blocked')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

alter table public.group_memberships enable row level security;
create policy "Users read own group memberships"
  on public.group_memberships for select
  using (auth.uid() = user_id or exists (select 1 from public.study_groups g where g.id = group_id and g.created_by = auth.uid()));
create policy "Users request own membership"
  on public.group_memberships for insert
  with check (auth.uid() = user_id and role = 'member' and status = 'pending');

-- 4. Scheduled Live Study Room Sessions (real-time presence via Supabase Realtime)
create table if not exists public.group_sessions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.study_groups(id) on delete cascade,
  host_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  shared_goal text,
  duration_min integer not null default 50 check (duration_min between 10 and 240),
  scheduled_start timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

alter table public.group_sessions enable row level security;
create policy "Public reads scheduled/live sessions"
  on public.group_sessions for select using (true);
create policy "Hosts create own study sessions"
  on public.group_sessions for insert
  with check (auth.uid() = host_id);

-- 5. Volunteer Mentor & Verified Educator Profiles
create table if not exists public.mentor_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  bio text,
  subjects text[] default '{}',
  exams text[] default '{}',
  is_volunteer boolean not null default true,
  is_verified_educator boolean not null default false,
  is_accepting_requests boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.mentor_profiles enable row level security;
create policy "Public reads mentor profiles"
  on public.mentor_profiles for select using (true);
create policy "Users edit own mentor profile without self-verifying"
  on public.mentor_profiles for insert
  with check (auth.uid() = user_id and is_verified_educator = false);
create policy "Admins verify educators"
  on public.mentor_profiles for update
  using (public.has_admin_permission('community_reports', 'manage'))
  with check (public.has_admin_permission('community_reports', 'manage'));

-- 6. Mentorship Requests
create table if not exists public.mentorship_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  mentor_id uuid not null references public.mentor_profiles(user_id) on delete cascade,
  message text not null check (char_length(message) between 5 and 1000),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'closed')),
  created_at timestamptz not null default now()
);

alter table public.mentorship_requests enable row level security;
create policy "Participants read own mentorship requests"
  on public.mentorship_requests for select
  using (auth.uid() = student_id or auth.uid() = mentor_id);
create policy "Students send mentorship requests"
  on public.mentorship_requests for insert
  with check (auth.uid() = student_id);

-- 7. Community Events & Challenges
create table if not exists public.community_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  exam_category text,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'upcoming' check (status in ('upcoming', 'active', 'ended')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.community_events enable row level security;
create policy "Public reads community events"
  on public.community_events for select using (true);
create policy "Admins manage community events"
  on public.community_events for all
  using (public.has_admin_permission('community_reports', 'manage'))
  with check (public.has_admin_permission('community_reports', 'manage'));

create index if not exists idx_votes_target on public.community_votes(target_type, target_id);
create index if not exists idx_group_sessions_start on public.group_sessions(scheduled_start);
create index if not exists idx_events_starts on public.community_events(starts_at desc);
