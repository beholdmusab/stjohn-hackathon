grant select on table public.applications to authenticated;
grant update (status) on table public.applications to authenticated;

drop policy if exists public_event_applications_organizer_select on public.applications;
create policy public_event_applications_organizer_select
on public.applications
for select
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'organizer'));

drop policy if exists public_event_applications_organizer_update on public.applications;
create policy public_event_applications_organizer_update
on public.applications
for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'organizer'))
with check ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'organizer'));
