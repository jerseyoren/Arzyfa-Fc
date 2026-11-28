# Arzyfa FC Management System

Community management platform for Arzyfa FC: member registration, matches, attendance, and annual player ranking.

**Stack:** Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · Supabase (Phase 4) · Vercel

## Running locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Environment variables

Copy `.env.example` to `.env.local` and fill it in. `.env.local` is never committed.

## Folder structure

```
src/
  app/                 Pages (App Router): /, /tentang, /ranking, /daftar
  components/
    ui/                Reusable components: Button, Badge, Avatar, SectionHeading
    layout/            Header, footer, logo
    home/              Homepage sections
    matches/           Match card
  lib/
    site-config.ts     Site name, navigation, env access
    utils.ts           Helpers: member ID format, ranking with ties, date formatting
    labels.ts          Indonesian labels for statuses and positions
    demo-data.ts       ⚠️ Fictional demo data, removed in Phase 4
  types/domain.ts      Data types that mirror the database tables
```

## Design system

Base is the Jerseyoren system, with the Arzyfa logo orange as the accent. Tokens live in `src/app/globals.css`:

- `brand` #FF6600: Arzyfa orange (from the logo). Text on orange uses `night`, not white.
- `brand-text` #C24E00: small orange text on a light background.
- `night` #0B0C0E / `night-2` / `night-line`: dark sections. `paper` #FAFAF7: light background.
- Fonts: Anton (headings, `font-display`), Archivo (body).
- Style: square corners, thin divider lines, large photos. Avoid rounded cards and gradients (except photo scrims).

## Assets

- Logo: `src/assets/brand/` (cropped from the official logo, transparent outside the circle).
- Photos: `src/assets/photos/` (WebP). Credits appear in the footer.
- Sponsors: `src/lib/sponsors.ts`. Drop logo files into `src/assets/sponsors/`.

## Running on Windows

If PowerShell refuses `npm` ("running scripts is disabled"), use `npm.cmd run dev`.
## Development status

- [x] Phase 1: Foundation, design system, homepage prototype
- [ ] Phase 2: Public pages (registration, ranking, player profile, about)
- [ ] Phase 3: Admin dashboard
- [ ] Phase 4: Supabase (database, auth, RLS, storage)
- [ ] Phase 5: Functional testing
