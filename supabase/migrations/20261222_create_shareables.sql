CREATE TABLE IF NOT EXISTS public.shareables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT,
  vercel_url TEXT,
  github_url TEXT,
  category TEXT,
  tags TEXT[] DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER shareables_set_updated_at
  BEFORE UPDATE ON public.shareables
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Allow anyone to insert a new submission
DROP POLICY IF EXISTS shareables_insert_public ON public.shareables;
CREATE POLICY shareables_insert_public ON public.shareables FOR INSERT TO anon WITH CHECK (true);

/* Authenticated users (admin/organizer) can read and update */
DROP POLICY IF EXISTS shareables_admin_select ON public.shareables;
CREATE POLICY shareables_admin_select ON public.shareables FOR SELECT TO authenticated USING ((auth.jwt() ->> 'role') IN ('admin', 'organizer'));

DROP POLICY IF EXISTS shareables_admin_update ON public.shareables;
CREATE POLICY shareables_admin_update ON public.shareables FOR UPDATE TO authenticated USING ((auth.jwt() ->> 'role') IN ('admin', 'organizer')) WITH CHECK ((auth.jwt() ->> 'role') IN ('admin', 'organizer'));