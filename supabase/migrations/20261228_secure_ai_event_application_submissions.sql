drop policy if exists public_event_applications_insert on public.applications;
revoke insert on public.applications from anon, authenticated;
create unique index if not exists applications_email_unique
  on public.applications (lower(email));
