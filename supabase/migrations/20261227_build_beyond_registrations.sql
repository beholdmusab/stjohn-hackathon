alter table public.applications
  add column if not exists hackathon_slug text not null default 'make-anything-useful';

alter table public.applications
  drop constraint if exists applications_hackathon_slug_check;
alter table public.applications
  add constraint applications_hackathon_slug_check
  check (hackathon_slug in ('make-anything-useful'));

create table if not exists public.hackathon_registrations (
  id uuid primary key default gen_random_uuid(),
  hackathon_slug text not null default 'build-beyond' check (hackathon_slug in ('build-beyond')),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  grade_class text not null check (char_length(btrim(grade_class)) between 1 and 40),
  contact_email text not null check (char_length(contact_email) between 5 and 254 and position('@' in contact_email) > 1),
  participation_type text not null check (participation_type in ('individual','team')),
  project_idea text not null check (char_length(btrim(project_idea)) between 10 and 2000),
  project_category text not null check (project_category in ('Hardware','Software','AI','Electronics/IoT','Robotics','Other')),
  team_name text,
  team_members jsonb not null default '[]'::jsonb check (jsonb_typeof(team_members) = 'array'),
  team_leader_contact text,
  previous_experience text,
  planned_tools text,
  additional_comments text,
  status text not null default 'new' check (status in ('new','reviewing','approved','rejected')),
  created_at timestamptz not null default now(),
  constraint build_beyond_team_fields_required check (participation_type <> 'team' or (nullif(btrim(team_name), '') is not null and jsonb_array_length(team_members) >= 1 and nullif(btrim(team_leader_contact), '') is not null))
);

create unique index if not exists hackathon_registrations_event_email_unique on public.hackathon_registrations (hackathon_slug, lower(contact_email));
create index if not exists hackathon_registrations_created_at_idx on public.hackathon_registrations (created_at desc);

alter table public.hackathon_registrations enable row level security;
revoke all on public.hackathon_registrations from anon, authenticated;
grant select, update on public.hackathon_registrations to authenticated;
grant all on public.hackathon_registrations to service_role;

drop policy if exists build_beyond_organizer_read on public.hackathon_registrations;
create policy build_beyond_organizer_read on public.hackathon_registrations for select to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'));
drop policy if exists build_beyond_organizer_update on public.hackathon_registrations;
create policy build_beyond_organizer_update on public.hackathon_registrations for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer')) with check ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'));
