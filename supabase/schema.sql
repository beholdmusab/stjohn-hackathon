create extension if not exists pgcrypto;

create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  full_name text not null,
  bio text not null default '',
  avatar_url text,
  interests text[] not null default '{}',
  onboarding_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[A-Za-z0-9_]{3,24}$'),
  constraint profiles_full_name_length check (char_length(full_name) between 2 and 100),
  constraint profiles_bio_length check (char_length(bio) <= 240),
  constraint profiles_interests_count check (cardinality(interests) <= 8)
);

create unique index if not exists profiles_username_ci_unique
  on public.profiles (lower(username));

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followee_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  constraint follows_not_self check (follower_id <> followee_id)
);

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint friend_requests_not_self check (sender_id <> recipient_id),
  constraint friend_requests_pair_unique unique (sender_id, recipient_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  type text not null,
  body text not null,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '' check (char_length(description) <= 1200),
  preview_url text,
  technologies text[] not null default '{}',
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_technologies_count check (cardinality(technologies) <= 10)
);

create table if not exists public.project_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_requests_member_unique unique (project_id, member_id)
);

create table if not exists public.hackathons (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id),
  title text not null check (char_length(title) between 2 and 120),
  theme text not null default '' check (char_length(theme) <= 180),
  description text not null check (char_length(description) <= 1200),
  starts_at timestamptz,
  ends_at timestamptz,
  eligibility text not null default '' check (char_length(eligibility) <= 500),
  rules text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hackathon_dates_order check (ends_at is null or starts_at is null or ends_at >= starts_at)
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id),
  title text not null check (char_length(title) between 2 and 120),
  body text not null check (char_length(body) between 1 and 2000),
  published_at timestamptz not null default now(),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
drop trigger if exists friend_requests_set_updated_at on public.friend_requests;
create trigger friend_requests_set_updated_at before update on public.friend_requests
  for each row execute function public.set_updated_at();
drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();
drop trigger if exists project_requests_set_updated_at on public.project_requests;
create trigger project_requests_set_updated_at before update on public.project_requests
  for each row execute function public.set_updated_at();
drop trigger if exists hackathons_set_updated_at on public.hackathons;
create trigger hackathons_set_updated_at before update on public.hackathons
  for each row execute function public.set_updated_at();
drop trigger if exists announcements_set_updated_at on public.announcements;
create trigger announcements_set_updated_at before update on public.announcements
  for each row execute function public.set_updated_at();

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text;
  requested_name text;
begin
  requested_username := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  requested_name := trim(coalesce(new.raw_user_meta_data ->> 'full_name', ''));

  -- Organizer/admin accounts are created from the Supabase dashboard and have
  -- no member metadata. Derive defaults so auth user creation never fails and
  -- every account still has a profile row for created_by/owner_id references.
  if requested_username = '' then
    requested_username := 'user_' || left(replace(new.id::text, '-', ''), 16);
  end if;
  if requested_name = '' then
    requested_name := coalesce(nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'Club Member');
    requested_name := left(requested_name, 100);
    if char_length(requested_name) < 2 then
      requested_name := 'Club Member';
    end if;
  end if;

  if requested_username !~ '^[a-z0-9_]{3,24}$' then
    raise exception 'Choose a username with 3 to 24 letters, numbers, or underscores.';
  end if;
  if char_length(requested_name) < 2 or char_length(requested_name) > 100 then
    raise exception 'Enter a full name between 2 and 100 characters.';
  end if;
  insert into public.profiles (id, username, full_name)
  values (new.id, requested_username, requested_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

create or replace function public.notify_friend_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, actor_id, type, body, entity_id)
  values (new.recipient_id, new.sender_id, 'friend_request', 'You received a friend request.', new.id);
  return new;
end;
$$;

drop trigger if exists friend_request_notification on public.friend_requests;
create trigger friend_request_notification after insert on public.friend_requests
  for each row execute function public.notify_friend_request();

create or replace function public.notify_project_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  project_owner uuid;
begin
  select owner_id into project_owner from public.projects where id = new.project_id;
  if project_owner is not null and project_owner <> new.member_id then
    insert into public.notifications (user_id, actor_id, type, body, entity_id)
    values (project_owner, new.member_id, 'project_request', 'A member requested to collaborate on your project.', new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists project_request_notification on public.project_requests;
create trigger project_request_notification after insert on public.project_requests
  for each row execute function public.notify_project_request();

create or replace function public.notify_friend_request_response()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status is distinct from new.status and new.status in ('accepted', 'declined') then
    insert into public.notifications (user_id, actor_id, type, body, entity_id)
    values (
      new.sender_id,
      new.recipient_id,
      'friend_request_response',
      case when new.status = 'accepted' then 'Your friend request was accepted.' else 'Your friend request was declined.' end,
      new.id
    );
  end if;
  return new;
end;
$$;

drop trigger if exists friend_request_response_notification on public.friend_requests;
create trigger friend_request_response_notification after update on public.friend_requests
  for each row execute function public.notify_friend_request_response();

create or replace function public.notify_project_request_response()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status is distinct from new.status and new.status in ('accepted', 'declined') then
    insert into public.notifications (user_id, actor_id, type, body, entity_id)
    values (
      new.member_id,
      auth.uid(),
      'project_request_response',
      case when new.status = 'accepted' then 'Your project collaboration request was accepted.' else 'Your project collaboration request was declined.' end,
      new.id
    );
  end if;
  return new;
end;
$$;

drop trigger if exists project_request_response_notification on public.project_requests;
create trigger project_request_response_notification after update on public.project_requests
  for each row execute function public.notify_project_request_response();

alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.friend_requests enable row level security;
alter table public.notifications enable row level security;
alter table public.projects enable row level security;
alter table public.project_requests enable row level security;
alter table public.hackathons enable row level security;
alter table public.announcements enable row level security;

drop policy if exists profiles_select_authenticated on public.profiles;
create policy profiles_select_authenticated on public.profiles
  for select to authenticated using (true);
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists follows_select_participant on public.follows;
create policy follows_select_participant on public.follows
  for select to authenticated using (follower_id = auth.uid() or followee_id = auth.uid());
drop policy if exists follows_insert_self on public.follows;
create policy follows_insert_self on public.follows
  for insert to authenticated with check (follower_id = auth.uid() and followee_id <> auth.uid());
drop policy if exists follows_delete_self on public.follows;
create policy follows_delete_self on public.follows
  for delete to authenticated using (follower_id = auth.uid());

drop policy if exists friend_requests_select_participant on public.friend_requests;
create policy friend_requests_select_participant on public.friend_requests
  for select to authenticated using (sender_id = auth.uid() or recipient_id = auth.uid());
drop policy if exists friend_requests_insert_sender on public.friend_requests;
create policy friend_requests_insert_sender on public.friend_requests
  for insert to authenticated with check (sender_id = auth.uid() and status = 'pending');
drop policy if exists friend_requests_update_recipient on public.friend_requests;
create policy friend_requests_update_recipient on public.friend_requests
  for update to authenticated using (recipient_id = auth.uid() and status = 'pending')
  with check (recipient_id = auth.uid() and status in ('accepted', 'declined'));
drop policy if exists friend_requests_delete_sender on public.friend_requests;
create policy friend_requests_delete_sender on public.friend_requests
  for delete to authenticated using (sender_id = auth.uid() and status = 'pending');

drop policy if exists notifications_select_self on public.notifications;
create policy notifications_select_self on public.notifications
  for select to authenticated using (user_id = auth.uid());
drop policy if exists notifications_update_self on public.notifications;
create policy notifications_update_self on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists projects_select_published_public on public.projects;
create policy projects_select_published_public on public.projects
  for select to anon, authenticated using (status = 'published' and visibility = 'public');
drop policy if exists projects_select_owner on public.projects;
create policy projects_select_owner on public.projects
  for select to authenticated using (owner_id = auth.uid() or public.is_admin());
drop policy if exists projects_insert_owner_draft on public.projects;
create policy projects_insert_owner_draft on public.projects
  for insert to authenticated with check (owner_id = auth.uid() and status = 'draft');
drop policy if exists projects_admin_manage on public.projects;
create policy projects_admin_manage on public.projects
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists project_requests_select_participant on public.project_requests;
create policy project_requests_select_participant on public.project_requests
  for select to authenticated using (
    member_id = auth.uid() or exists (
      select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()
    ) or public.is_admin()
  );
drop policy if exists project_requests_insert_self on public.project_requests;
create policy project_requests_insert_self on public.project_requests
  for insert to authenticated with check (
    member_id = auth.uid() and status = 'pending' and exists (
      select 1 from public.projects p where p.id = project_id and p.status = 'published' and p.visibility = 'public'
    )
  );
drop policy if exists project_requests_owner_update on public.project_requests;
create policy project_requests_owner_update on public.project_requests
  for update to authenticated using (
    status = 'pending' and (
      exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()) or public.is_admin()
    )
  ) with check (
    status in ('accepted', 'declined') and (
      exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()) or public.is_admin()
    )
  );

drop policy if exists hackathons_select_published on public.hackathons;
create policy hackathons_select_published on public.hackathons
  for select to anon, authenticated using (status = 'published');
drop policy if exists hackathons_admin_manage on public.hackathons;
create policy hackathons_admin_manage on public.hackathons
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists announcements_select_published on public.announcements;
create policy announcements_select_published on public.announcements
  for select to anon, authenticated using (status = 'published');
drop policy if exists announcements_admin_manage on public.announcements;
create policy announcements_admin_manage on public.announcements
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.profiles, public.follows, public.friend_requests, public.notifications,
  public.projects, public.project_requests, public.hackathons, public.announcements from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.profiles to authenticated;
grant update (username, full_name, bio, avatar_url, interests, onboarding_complete) on public.profiles to authenticated;
grant select, insert, delete on public.follows to authenticated;
grant select, insert, update (status), delete on public.friend_requests to authenticated;
grant select, update (read_at) on public.notifications to authenticated;
grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;
grant select, insert, update (status), delete on public.project_requests to authenticated;
grant select on public.hackathons to anon, authenticated;
grant insert, update, delete on public.hackathons to authenticated;
grant select on public.announcements to anon, authenticated;
grant insert, update, delete on public.announcements to authenticated;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;
revoke all on function public.notify_friend_request() from public, anon, authenticated;
revoke all on function public.notify_project_request() from public, anon, authenticated;
revoke all on function public.notify_friend_request_response() from public, anon, authenticated;
revoke all on function public.notify_project_request_response() from public, anon, authenticated;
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
create policy member_registrations_admin_select on public.member_registrations for select to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'organizer'));
drop policy if exists member_registrations_admin_update on public.member_registrations;
create policy member_registrations_admin_update on public.member_registrations for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'organizer')) with check ((auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'organizer'));
