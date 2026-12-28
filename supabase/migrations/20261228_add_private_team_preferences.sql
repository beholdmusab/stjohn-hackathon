alter table public.hackathon_registrations
  add column if not exists team_preference text not null default 'individual';
alter table public.applications
  add column if not exists team_preference text not null default 'individual';

update public.hackathon_registrations
set team_preference = case when participation_type = 'team' then 'have_team' else 'individual' end
where team_preference = 'individual' and participation_type = 'team';

update public.applications
set team_preference = case when participation = 'team' then 'have_team' else 'individual' end
where team_preference = 'individual' and participation = 'team';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'hackathon_registrations_team_preference_check') then
    alter table public.hackathon_registrations
      add constraint hackathon_registrations_team_preference_check
      check (team_preference in ('individual','have_team','looking_for_team'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'applications_team_preference_check') then
    alter table public.applications
      add constraint applications_team_preference_check
      check (team_preference in ('individual','have_team','looking_for_team'));
  end if;
end $$;
