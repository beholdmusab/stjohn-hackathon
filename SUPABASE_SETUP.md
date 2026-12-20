# Supabase setup

Public registration inserts student applications into public.member_registrations. It does not create Supabase Auth accounts for students.

Private organizer portal: /admin.html (not linked from the public website). Sign in with an existing Supabase Auth account whose app_metadata.role is organizer or admin. The existing organizer account remains the intended admin login. Never expose a service-role key in browser code.

Database security: anon can insert new registrations only; students cannot read or update records; organizer/admin users can read records and update their status. The public form uses only the publishable key in supabase-config.js.
