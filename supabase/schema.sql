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
-- Intentionally no anon/authenticated policies. Vercel server-side functions use the service-role key.
-- After creating your organizer user in Supabase Auth, replace the placeholder email and run:
-- update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || '{"role":"organizer"}'::jsonb where email='YOUR_ORGANIZER_LOGIN_EMAIL';
