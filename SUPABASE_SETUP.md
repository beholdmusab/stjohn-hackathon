# Supabase setup

The public site uses Supabase for:

- published hackathons, projects, and announcements (public read)
- student registrations (public insert only, no student accounts)
- the private organizer portal at `/admin` (Supabase Auth + `app_metadata.role`)

The publishable/anon key is safe in browser code because Row Level Security (RLS) controls access. Never put a `service_role` key in the frontend or in `.env.local`.

## 1. Environment variables

Local development uses `.env.local` (gitignored). Add the same variables in your hosting provider:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

`NEXT_PUBLIC_SUPABASE_ANON_KEY` is accepted as a fallback. `.env.example` lists the variables.

## 2. Database

For a fresh project, run `supabase/schema.sql` in the Supabase SQL Editor.

For an existing project, apply the migrations in order:

1. `supabase/migrations/20261220_create_member_registrations.sql`
2. `supabase/migrations/20261220_restrict_registration_status_updates.sql`
3. `supabase/migrations/20261220_scope_organizer_access_to_registrations.sql`
4. `supabase/migrations/20261221_fix_organizer_profile_trigger.sql`

The last migration fixes the error **“Choose a username with 3 to 24 letters, numbers, or underscores.”** when adding an organizer account in the dashboard. The trigger now derives a username (`user_…`) and display name from the email when member metadata is missing, so organizer creation succeeds and every account still has a profile row. It also backfills profiles for any existing auth users that were missing one.

## 3. Create an organizer account

1. Open **Authentication → Users → Add user** in the Supabase dashboard.
2. Enter an email and password, and enable **Auto Confirm User**.
3. Open the new user, find **App Metadata** (raw JSON), and set:

```json
{ "role": "organizer" }
```

Use `"admin"` instead of `"organizer"` if the account should also manage the broader schema (projects, hackathons, announcements).

You can also set the role from the SQL Editor:

```sql
update auth.users
set raw_app_meta_data =
      coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"organizer"}'::jsonb,
    updated_at = now()
where email = 'organizer@example.com';
```

`app_metadata` is **not** `user_metadata`. Only the service role/dashboard can change it, which is what keeps organizer access private. After changing the role, sign out and back in so the new JWT includes it.

## 4. Add public content (optional)

The homepage shows empty states until published rows exist. Insert rows into:

- `hackathons` with `status = 'published'`
- `projects` with `status = 'published'` and `visibility = 'public'`
- `announcements` with `status = 'published'`

Projects/hackathons/announcements need a `created_by` value that references `public.profiles(id)`. Organizer accounts now get a profile automatically, so you can use its `id` from the SQL Editor. Example:

```sql
insert into public.hackathons (created_by, title, description, status)
select id, 'First club hackathon', 'Details coming soon.', 'published'
from public.profiles
order by created_at
limit 1;
```

## 5. Verify

- Submit the public form at `/register`; a row should appear in `member_registrations`.
- Sign in at `/admin` with the organizer account and update a registration status.
- Confirm the anon key cannot select registrations (RLS blocks it).
- Confirm `hackathons`, `projects`, and `announcements` are readable when published.

## Security model

- RLS is enabled on every table.
- Students can insert a registration with `status = 'new'` only. They cannot read or update records.
- Only authenticated users whose JWT `app_metadata.role` is `organizer` or `admin` can read registrations and update their status.
- Public tables expose published rows only.
- No student Supabase Auth accounts are created by the registration form.

## Troubleshooting

- **“Choose a username…” when adding an organizer** — run migration 4 above.
- **“This account does not have organizer access.”** — the account is missing `app_metadata.role`, or the role was changed after sign-in. Sign out and back in.
- **Registration form says unavailable** — check the two env vars and that `member_registrations` exists with its grants/policies.
- **Homepage is empty** — no published rows yet; this is expected on a fresh project.
