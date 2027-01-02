-- Job Prep — Student Helpdesk, Tickets, Internal Notes & FAQ Schema (Supabase Postgres)
-- Apply AFTER `supabase/schema.sql` and `supabase/admin_cms_schema.sql`.
-- Security Rules:
--   1. Students read/create ONLY their own tickets & public messages.
--   2. `support_internal_notes` are STRICTLY blocked from students (authorized support/admins ONLY).
--   3. Zero fake live-agent availability.

-- 1. Support Tickets
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_no text unique not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null check (char_length(subject) between 4 and 180),
  category text not null,
  priority text not null default 'Normal' check (priority in ('Low', 'Normal', 'High', 'Urgent')),
  status text not null default 'Open' check (status in ('Open', 'Assigned', 'In Progress', 'Waiting for Student', 'Escalated', 'Resolved', 'Closed')),
  description text not null,
  assigned_to uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.support_tickets enable row level security;
create policy "Students read own tickets"
  on public.support_tickets for select
  using (auth.uid() = user_id or public.has_admin_permission('community_reports', 'manage'));
create policy "Students create own tickets"
  on public.support_tickets for insert
  with check (auth.uid() = user_id);
create policy "Admins manage tickets"
  on public.support_tickets for update
  using (public.has_admin_permission('community_reports', 'manage'))
  with check (public.has_admin_permission('community_reports', 'manage'));

-- 2. Ticket Public Messages (student <-> agent)
create table if not exists public.support_ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);

alter table public.support_ticket_messages enable row level security;
create policy "Ticket participants read messages"
  on public.support_ticket_messages for select
  using (exists (select 1 from public.support_tickets t where t.id = ticket_id and (t.user_id = auth.uid() or public.has_admin_permission('community_reports', 'manage'))));
create policy "Ticket participants post messages"
  on public.support_ticket_messages for insert
  with check (auth.uid() = sender_id and exists (select 1 from public.support_tickets t where t.id = ticket_id and (t.user_id = auth.uid() or public.has_admin_permission('community_reports', 'manage'))));

-- 3. Internal Admin Notes (NEVER visible to students)
create table if not exists public.support_internal_notes (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  note text not null,
  created_at timestamptz not null default now()
);

alter table public.support_internal_notes enable row level security;
create policy "Only support admins access internal notes"
  on public.support_internal_notes for all
  using (public.has_admin_permission('community_reports', 'manage'))
  with check (public.has_admin_permission('community_reports', 'manage'));

-- 4. FAQ Knowledge Base Articles
create table if not exists public.faq_articles (
  id text primary key,
  category text not null,
  question text not null,
  answer text not null,
  lang_code text not null default 'en' check (lang_code in ('en', 'hi', 'hinglish')),
  is_published boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.faq_articles enable row level security;
create policy "Public reads published FAQ articles"
  on public.faq_articles for select using (is_published = true);

-- 5. FAQ Helpfulness Feedback
create table if not exists public.faq_feedback (
  faq_id text not null references public.faq_articles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  helpful boolean not null,
  created_at timestamptz not null default now(),
  primary key (faq_id, user_id)
);

alter table public.faq_feedback enable row level security;
create policy "Users submit own FAQ feedback"
  on public.faq_feedback for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. Ticket Satisfaction Ratings
create table if not exists public.support_satisfaction_ratings (
  ticket_id uuid primary key references public.support_tickets(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  feedback text,
  created_at timestamptz not null default now()
);

alter table public.support_satisfaction_ratings enable row level security;
create policy "Users rate own tickets"
  on public.support_satisfaction_ratings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_tickets_user_status on public.support_tickets(user_id, status);
create index if not exists idx_ticket_msgs_ticket on public.support_ticket_messages(ticket_id, created_at asc);
