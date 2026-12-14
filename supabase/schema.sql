create extension if not exists pgcrypto;
create table if not exists public.applications (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 full_name text not null,email text not null,
 grade text not null check (grade in ('Grade 9','Grade 10','Grade 11','Grade 12')),
 class_section text not null,phone text,
 participation text not null check (participation in ('solo','team')),
 team_name text,team_members text,project_name text,project_idea text,ai_tools text,
 status text not null default 'new' check (status in ('new','reviewing','accepted','rejected')),
 constraint team_name_required check (participation <> 'team' or nullif(trim(team_name),'') is not null)
);
create unique index if not exists applications_email_lower_unique on public.applications (lower(email));
alter table public.applications enable row level security;

create table if not exists public.admin_access_requests (
 id uuid primary key default gen_random_uuid(),
 full_name text not null check (char_length(full_name) between 2 and 120),
 email text not null check (char_length(email) <= 254),
 reason text not null check (char_length(reason) between 10 and 1000),
 status text not null default 'pending' check (status in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
create index if not exists admin_access_requests_created_at_idx on public.admin_access_requests (created_at desc);
create unique index if not exists admin_access_requests_one_pending_per_email on public.admin_access_requests (lower(email)) where status = 'pending';
alter table public.admin_access_requests enable row level security;

-- These tables are accessed only by the Vercel API using the service-role key.
-- Browser roles receive no table privileges and there are intentionally no RLS policies.
revoke all privileges on table public.applications, public.admin_access_requests from anon, authenticated, public;
revoke all privileges on table public.applications from service_role;
grant select, insert, update, delete on table public.applications to service_role;
revoke all privileges on table public.admin_access_requests from service_role;
grant select, insert, update on table public.admin_access_requests to service_role;
-- Intentionally no anon/authenticated policies. Vercel server-side functions use the service-role key.
-- After creating your organizer user in Supabase Auth, replace the placeholder email and run:
-- update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || '{"role":"organizer"}'::jsonb where email='YOUR_ORGANIZER_LOGIN_EMAIL';
