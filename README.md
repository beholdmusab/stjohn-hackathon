# St. John's Hackathon Club

Official website for the St. John Hackathon Club, built with Next.js (JavaScript only).

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Routes

- `/` — public homepage (intro, club, hackathons, projects, community, join, contact)
- `/register` — student registration form
- `/admin` — organizer portal (private; Supabase auth + `organizer_accounts`)
- `/item?kind=project|hackathon&id=...` — public detail page (kept from the old site for compatibility)

## Supabase

Public anon config is in `src/lib/supabase.js` with safe env overrides:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

`NEXT_PUBLIC_SUPABASE_ANON_KEY` is still accepted as a fallback. The browser and middleware helpers live in `src/utils/supabase/`; middleware refreshes auth cookies on every request.

Copy `.env.example` to `.env.local` for local overrides. See `SUPABASE_SETUP.md` and `supabase/` for schema/migrations. If Supabase is unavailable, the homepage falls back to `public/data/*.json` (currently empty) and empty-state UI remains.

## Design + assets

- Design system ported from the original `site.css`; fonts loaded via Google Fonts.
- The `STJ+` logo is a custom SVG shared by the navbar and favicon (`src/components/BrandMark.js`, `src/app/icon.svg`, `src/app/apple-icon.svg`).
- Animations: scroll reveals, page fade, card/button micro-interactions, carousel motion, copy-email toast, back-to-top, registration success pop. All respect `prefers-reduced-motion`.

## Build

```bash
npm run build
npm start
```
