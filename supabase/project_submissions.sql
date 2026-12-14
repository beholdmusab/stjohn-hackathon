create table if not exists public.project_submissions (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 submitter_name text not null,
 email text not null,
 team_name text,
 project_title text not null,
 problem text not null,
 solution text not null,
 demo_url text,
 repository_url text,
 ai_tools text not null,
 team_reflection text not null
);
alter table public.project_submissions enable row level security;
-- No public RLS policies. The Vercel API uses the service-role key for inserts and organizer-only reads.
revoke all privileges on table public.project_submissions from anon, authenticated, public;
revoke all privileges on table public.project_submissions from service_role;
grant usage on schema public to service_role;
grant select, insert on table public.project_submissions to service_role;
