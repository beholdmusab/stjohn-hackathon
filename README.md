# St. John Hackathon Club

Static website with Vercel serverless API and Supabase application storage.

## Stack
- HTML/CSS/JavaScript frontend
- Vercel Functions (Node.js)
- Supabase Postgres
- Supabase Auth for organizer sign-in

## Deploy to Vercel
1. Import this GitHub repository into Vercel.
2. Keep the project root at the repository root. Vercel serves index.html and functions in api/.
3. Add these Environment Variables in Vercel Project Settings: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
4. Redeploy after adding variables.

## Configure Supabase
1. Create a Supabase project and run supabase/schema.sql and supabase/project_submissions.sql in SQL Editor. The schema script creates the applications and admin-access-request tables; both scripts enable RLS and restrict table privileges.
2. Copy Project URL, anon/public key, and service_role key from Project Settings → API.
3. Add them to Vercel. The service-role key must only exist in server-side environment variables, never in browser code or Git.
4. In Authentication → URL Configuration, set Site URL to your deployed Vercel URL.
5. Enable Email/password sign-in. Create your organizer user in Authentication → Users, then disable public sign-ups.
6. Run the organizer-role SQL comment at the bottom of supabase/schema.sql, replacing the placeholder with your exact login email.
7. Open /portal-7c4e9b.html and sign in.

## Applications
- Students submit individually. Teammates use the same team name.
- Duplicate email registrations are rejected.
- Student browsers cannot read or write any admin data directly through Supabase. All three public tables have RLS enabled, no public policies, and no table privileges for anon/authenticated.
- Only users with the organizer role can access application and project-submission dashboard APIs; only the club owner can manage organizer access or delete applications. Authorization is checked server-side using Supabase app_metadata.
- Dashboard supports status updates and CSV export.

## Before launch
Test solo/team submissions, duplicate rejection, and unauthorized dashboard access using test data. Consider adding CAPTCHA/abuse protection. Share a privacy notice with the school, collect only necessary details, keep organizer credentials private, and set a retention period for student applications. Do not accept real applications until Supabase and Vercel configuration is complete.
