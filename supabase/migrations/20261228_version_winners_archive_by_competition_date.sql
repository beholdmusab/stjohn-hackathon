alter table public.hackathon_winners
  drop constraint if exists hackathon_winners_one_place_per_event;
alter table public.hackathon_winners
  add constraint hackathon_winners_competition_date_required_for_publish
  check (status <> 'published' or competition_date is not null);
alter table public.hackathon_winners
  add constraint hackathon_winners_one_place_per_edition
  unique (hackathon_slug, competition_date, place);
