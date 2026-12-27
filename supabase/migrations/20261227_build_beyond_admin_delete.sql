grant delete on public.hackathon_registrations to authenticated;

drop policy if exists build_beyond_organizer_delete on public.hackathon_registrations;
create policy build_beyond_organizer_delete
on public.hackathon_registrations
for delete
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'organizer'));
