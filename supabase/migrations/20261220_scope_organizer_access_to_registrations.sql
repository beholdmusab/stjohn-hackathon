create or replace function public.is_admin()
returns boolean language sql stable security invoker set search_path = ''
as $$ select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false); $$;

drop policy if exists member_registrations_admin_select on public.member_registrations;
create policy member_registrations_admin_select on public.member_registrations for select to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'));
drop policy if exists member_registrations_admin_update on public.member_registrations;
create policy member_registrations_admin_update on public.member_registrations for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer')) with check ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'));
