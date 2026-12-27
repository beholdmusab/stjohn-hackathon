create table if not exists public.student_projects (
  id uuid primary key default gen_random_uuid(),
  project_name text not null check (char_length(btrim(project_name)) between 2 and 100),
  student_name text not null check (char_length(btrim(student_name)) between 2 and 100),
  description text not null check (char_length(btrim(description)) between 1 and 250),
  cover_image_path text not null,
  cover_image_url text not null,
  live_url text not null check (live_url ~ '^https?://'),
  github_url text check (github_url is null or github_url ~ '^https?://'),
  readme_url text check (readme_url is null or readme_url ~ '^https?://'),
  readme_file_path text,
  documentation_url text check (documentation_url is null or documentation_url ~ '^https?://'),
  documentation_path text,
  technologies text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  constraint student_projects_technologies_count check (cardinality(technologies) <= 12)
);

create index if not exists student_projects_status_approved_at_idx
  on public.student_projects (status, approved_at desc);
create index if not exists student_projects_created_at_idx
  on public.student_projects (created_at desc);

create or replace function public.enforce_student_project_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'pending';
    new.approved_at := null;
  elsif new.status = 'approved' and old.status is distinct from 'approved' then
    new.approved_at := now();
  elsif new.status <> 'approved' then
    new.approved_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists student_projects_enforce_status on public.student_projects;
create trigger student_projects_enforce_status
before insert or update of status on public.student_projects
for each row execute function public.enforce_student_project_status();

alter table public.student_projects enable row level security;
revoke all on public.student_projects from anon, authenticated;
grant select on public.student_projects to anon, authenticated;
grant update, delete on public.student_projects to authenticated;
grant all on public.student_projects to service_role;

drop policy if exists student_projects_public_approved_read on public.student_projects;
create policy student_projects_public_approved_read
on public.student_projects for select to anon
using (status = 'approved');

drop policy if exists student_projects_authenticated_read on public.student_projects;
create policy student_projects_authenticated_read
on public.student_projects for select to authenticated
using (
  status = 'approved'
  or ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'))
);

drop policy if exists student_projects_moderator_update on public.student_projects;
create policy student_projects_moderator_update
on public.student_projects for update to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'))
with check ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'));

drop policy if exists student_projects_moderator_delete on public.student_projects;
create policy student_projects_moderator_delete
on public.student_projects for delete to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-project-covers','student-project-covers',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-project-documents','student-project-documents',false,10485760,array['application/pdf','text/plain','text/markdown'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists student_project_covers_public_read on storage.objects;
create policy student_project_covers_public_read on storage.objects for select to anon, authenticated
using (bucket_id = 'student-project-covers');

drop policy if exists student_project_covers_moderator_delete on storage.objects;
create policy student_project_covers_moderator_delete on storage.objects for delete to authenticated
using (bucket_id = 'student-project-covers' and (auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'));

drop policy if exists student_project_documents_moderator_read on storage.objects;
create policy student_project_documents_moderator_read on storage.objects for select to authenticated
using (bucket_id = 'student-project-documents' and (auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'));

drop policy if exists student_project_documents_moderator_delete on storage.objects;
create policy student_project_documents_moderator_delete on storage.objects for delete to authenticated
using (bucket_id = 'student-project-documents' and (auth.jwt() -> 'app_metadata' ->> 'role') in ('admin','organizer'));

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'student_projects'
  ) then
    execute 'alter publication supabase_realtime add table public.student_projects';
  end if;
end
$$;
