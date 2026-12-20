create or replace function public.is_admin()
returns boolean language sql stable security invoker set search_path = ''
as $$ select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'),false); $$;

create table if not exists public.member_registrations (
 id uuid primary key default gen_random_uuid(),
 full_name text not null check (char_length(trim(full_name)) between 2 and 100),
 email text not null check (char_length(email) between 5 and 254 and position('@' in email)>1),
 grade text not null check (grade in ('9','10','11','12')),
 interests text not null default '' check (char_length(interests)<=500),
 status text not null default 'new' check (status in ('new','reviewed','accepted','declined')),
 created_at timestamptz not null default now()
);
create unique index if not exists member_registrations_email_ci_unique on public.member_registrations(lower(email));
create index if not exists member_registrations_created_at_idx on public.member_registrations(created_at desc);
alter table public.member_registrations enable row level security;
revoke all on public.member_registrations from anon, authenticated;
grant insert on public.member_registrations to anon;
grant select on public.member_registrations to authenticated;
grant update (status) on public.member_registrations to authenticated;
drop policy if exists member_registrations_public_insert on public.member_registrations;
create policy member_registrations_public_insert on public.member_registrations for insert to anon with check(status='new');
drop policy if exists member_registrations_admin_select on public.member_registrations;
create policy member_registrations_admin_select on public.member_registrations for select to authenticated using((select public.is_admin()));
drop policy if exists member_registrations_admin_update on public.member_registrations;
create policy member_registrations_admin_update on public.member_registrations for update to authenticated using((select public.is_admin())) with check((select public.is_admin()));
