alter table public.announcements
  add column if not exists image_url text,
  add column if not exists external_url text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'announcements_image_url_http_check') then
    alter table public.announcements add constraint announcements_image_url_http_check check (image_url is null or image_url ~ '^https?://');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'announcements_external_url_http_check') then
    alter table public.announcements add constraint announcements_external_url_http_check check (external_url is null or external_url ~ '^https?://');
  end if;
end $$;

alter table public.hackathons
  add column if not exists slug text,
  add column if not exists tagline text not null default '',
  add column if not exists prize_summary text not null default '',
  add column if not exists registration_opens_at timestamptz,
  add column if not exists registration_closes_at timestamptz,
  add column if not exists submission_deadline timestamptz,
  add column if not exists judging_starts_at timestamptz,
  add column if not exists results_at timestamptz;

create unique index if not exists hackathons_slug_unique on public.hackathons (slug) where slug is not null;

create table if not exists public.hackathon_milestones (
  id uuid primary key default gen_random_uuid(),
  hackathon_slug text not null check (char_length(btrim(hackathon_slug)) between 2 and 100),
  hackathon_title text not null check (char_length(btrim(hackathon_title)) between 2 and 120),
  title text not null check (char_length(btrim(title)) between 2 and 120),
  kind text not null check (kind in ('registration_open','registration_deadline','event_start','submission_deadline','judging','results','other')),
  starts_at timestamptz not null,
  ends_at timestamptz,
  description text not null default '' check (char_length(description) <= 600),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hackathon_milestones_end_after_start check (ends_at is null or ends_at >= starts_at)
);
create index if not exists hackathon_milestones_public_timeline_idx on public.hackathon_milestones (status, starts_at);

create table if not exists public.hackathon_winners (
  id uuid primary key default gen_random_uuid(),
  hackathon_slug text not null check (char_length(btrim(hackathon_slug)) between 2 and 100),
  hackathon_title text not null check (char_length(btrim(hackathon_title)) between 2 and 120),
  competition_date date,
  place smallint not null check (place between 1 and 3),
  winner_name text not null check (char_length(btrim(winner_name)) between 2 and 120),
  project_name text not null check (char_length(btrim(project_name)) between 2 and 120),
  project_image_url text,
  project_url text,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hackathon_winners_image_url_http_check check (project_image_url is null or project_image_url ~ '^https?://'),
  constraint hackathon_winners_project_url_http_check check (project_url is null or project_url ~ '^https?://'),
  constraint hackathon_winners_one_place_per_event unique (hackathon_slug, place)
);
create index if not exists hackathon_winners_public_archive_idx on public.hackathon_winners (status, competition_date desc, hackathon_slug);

alter table public.announcements enable row level security;
revoke all on public.announcements from anon, authenticated;
grant select on public.announcements to anon, authenticated;
grant insert, update, delete on public.announcements to authenticated;
drop policy if exists announcements_select_published on public.announcements;
create policy announcements_select_published on public.announcements for select to anon, authenticated using (status = 'published');
drop policy if exists announcements_admin_manage on public.announcements;
create policy announcements_organizer_manage on public.announcements for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'))
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'));

alter table public.hackathons enable row level security;
revoke all on public.hackathons from anon, authenticated;
grant select on public.hackathons to anon, authenticated;
grant insert, update, delete on public.hackathons to authenticated;
drop policy if exists hackathons_select_published on public.hackathons;
create policy hackathons_select_published on public.hackathons for select to anon, authenticated using (status = 'published');
drop policy if exists hackathons_admin_manage on public.hackathons;
create policy hackathons_organizer_manage on public.hackathons for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'))
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'));

alter table public.hackathon_milestones enable row level security;
revoke all on public.hackathon_milestones from anon, authenticated;
grant select on public.hackathon_milestones to anon, authenticated;
grant insert, update, delete on public.hackathon_milestones to authenticated;
create policy hackathon_milestones_public_read on public.hackathon_milestones for select to anon, authenticated using (status = 'published');
create policy hackathon_milestones_organizer_manage on public.hackathon_milestones for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'))
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'));

alter table public.hackathon_winners enable row level security;
revoke all on public.hackathon_winners from anon, authenticated;
grant select on public.hackathon_winners to anon, authenticated;
grant insert, update, delete on public.hackathon_winners to authenticated;
create policy hackathon_winners_public_read on public.hackathon_winners for select to anon, authenticated using (status = 'published');
create policy hackathon_winners_organizer_manage on public.hackathon_winners for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'))
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'));
