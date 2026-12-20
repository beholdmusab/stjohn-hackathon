# Supabase Setup

The public homepage works without an account. Authentication and the private workspace require a Supabase project; no project credentials are present in this repository yet.

## Configure the project

1. Create a Supabase project and open its SQL Editor.
2. Run `supabase/schema.sql` to create the tables, signup profile trigger, notification triggers, grants, and row-level security policies for profiles, follows, friend requests, projects, hackathons, and public announcements.
3. In `supabase-config.js`, set `url` to the project URL and `anonKey` to the project's publishable/anon key. This key is intended for browser use. **Never put a `service_role` key in this file.**
4. In Supabase Auth, enable email/password sign-in and email confirmation. Configure SMTP for reliable delivery.
5. Add the deployed origin and these callback URLs to Auth URL Configuration:
   - `https://YOUR-DOMAIN/profile-setup.html`
   - `https://YOUR-DOMAIN/reset-password.html`
6. For local testing, also allow `http://localhost:8000/**` and use the same local origin as the Site URL.

The signup flow creates a profile row through a database trigger. Users must verify their email before finishing profile setup. Login and recovery use Supabase Auth; the browser never creates a local-only authenticated session.

## Administrator access

Admin controls require the trusted JWT `app_metadata.role` claim to equal `admin`. The dashboard reads that claim only to decide whether to show the admin view; the SQL `is_admin()` function and RLS policies enforce every privileged read/write. Grant the claim using a trusted Supabase admin mechanism (Dashboard or server-side Admin API), then have the user sign out and back in so a new JWT is issued. Do not write roles from the browser or store them in `profiles`.

## Local preview

On Windows where local script execution is allowed, run the dependency-free preview from the repository root so same-origin carousel JSON requests work over HTTP:

```powershell
.\serve.ps1
```

Open `http://127.0.0.1:8000/`. Without Supabase configuration, public pages remain usable and account pages explain that member access is not connected. Supabase Auth and RLS cannot be end-to-end tested until a project is configured.

If the machine's PowerShell execution policy blocks `serve.ps1`, use an approved static file server already available in your environment. The current development session uses an in-session localhost listener; no machine-wide policy was changed.
