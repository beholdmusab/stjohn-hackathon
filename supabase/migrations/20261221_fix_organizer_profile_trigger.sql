-- Organizer accounts are created from the Supabase dashboard (Authentication →
-- Users) or the Admin API. Those inserts have no `username` or `full_name`
-- metadata, so the previous trigger raised
-- "Choose a username with 3 to 24 letters..." and blocked organizer creation.
--
-- Derive defaults instead: every auth user still gets a profile row (so it can
-- be referenced by created_by/owner_id), while supplied member metadata is
-- validated exactly as before. Existing auth users without a profile are
-- backfilled at the end.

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

revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;

-- Backfill profiles for auth users that were created while the trigger was
-- blocking (or before it existed). Safe to re-run.
insert into public.profiles (id, username, full_name)
select
  u.id,
  'user_' || left(replace(u.id::text, '-', ''), 16),
  case
    when char_length(coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), '')) between 2 and 100
      then trim(u.raw_user_meta_data ->> 'full_name')
    when char_length(split_part(coalesce(u.email, ''), '@', 1)) between 2 and 100
      then split_part(u.email, '@', 1)
    else 'Club Member'
  end
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict do nothing;
