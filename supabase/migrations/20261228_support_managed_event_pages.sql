alter table public.hackathons
  add column if not exists submission_requirements text not null default '',
  add column if not exists faq text not null default '';

alter table public.hackathon_registrations
  drop constraint if exists hackathon_registrations_hackathon_slug_check;

alter table public.hackathon_registrations
  add constraint hackathon_registrations_hackathon_slug_check
  check (hackathon_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
