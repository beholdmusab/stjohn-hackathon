drop policy if exists announcements_select_published on public.announcements;
drop policy if exists announcements_organizer_manage on public.announcements;
create policy announcements_read_published_or_organizer on public.announcements for select to anon, authenticated
  using (status = 'published' or ((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));
create policy announcements_insert_organizer on public.announcements for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));
create policy announcements_update_organizer on public.announcements for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'))
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));
create policy announcements_delete_organizer on public.announcements for delete to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));

drop policy if exists hackathons_select_published on public.hackathons;
drop policy if exists hackathons_organizer_manage on public.hackathons;
create policy hackathons_read_published_or_organizer on public.hackathons for select to anon, authenticated
  using (status = 'published' or ((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));
create policy hackathons_insert_organizer on public.hackathons for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));
create policy hackathons_update_organizer on public.hackathons for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'))
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));
create policy hackathons_delete_organizer on public.hackathons for delete to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));

drop policy if exists hackathon_milestones_public_read on public.hackathon_milestones;
drop policy if exists hackathon_milestones_organizer_manage on public.hackathon_milestones;
create policy hackathon_milestones_read_published_or_organizer on public.hackathon_milestones for select to anon, authenticated
  using (status = 'published' or ((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));
create policy hackathon_milestones_insert_organizer on public.hackathon_milestones for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));
create policy hackathon_milestones_update_organizer on public.hackathon_milestones for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'))
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));
create policy hackathon_milestones_delete_organizer on public.hackathon_milestones for delete to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));

drop policy if exists hackathon_winners_public_read on public.hackathon_winners;
drop policy if exists hackathon_winners_organizer_manage on public.hackathon_winners;
create policy hackathon_winners_read_published_or_organizer on public.hackathon_winners for select to anon, authenticated
  using (status = 'published' or ((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));
create policy hackathon_winners_insert_organizer on public.hackathon_winners for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));
create policy hackathon_winners_update_organizer on public.hackathon_winners for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'))
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));
create policy hackathon_winners_delete_organizer on public.hackathon_winners for delete to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') in ('admin','organizer'));

create index if not exists announcements_created_by_idx on public.announcements(created_by);
create index if not exists announcements_public_feed_idx on public.announcements(status, published_at desc);
create index if not exists hackathons_created_by_idx on public.hackathons(created_by);
create index if not exists hackathons_public_start_idx on public.hackathons(status, starts_at);
create index if not exists hackathon_milestones_created_by_idx on public.hackathon_milestones(created_by);
create index if not exists hackathon_winners_created_by_idx on public.hackathon_winners(created_by);
