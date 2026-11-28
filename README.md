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
- [x] Phase 2: Public pages (registration + WhatsApp confirmation, ranking per year, player profile, club page). The form doesn't save data yet (Phase 4).
- [ ] Phase 3: Admin dashboard
- [ ] Phase 4: Supabase (database, auth, RLS, storage)
- [ ] Phase 5: Functional testing

## Public pages

| URL | Contents |
| --- | --- |
| `/` | Homepage |
| `/daftar` | Registration form (validated in the browser and again on the server) |
| `/daftar/berhasil` | Confirmation + WhatsApp button to the admin (message includes the applicant's name) |
| `/ranking`, `/ranking/[tahun]` | Arzyfa Player Ranking per year, computed from attendance |
| `/pemain/[slug]` | Player profile (public data only) |
| `/tentang` | Club page |

Real data: match results in `src/lib/match-results.ts`. Demo data (fictional): `src/lib/demo-data.ts`.
Ranking logic: `src/lib/leaderboard.ts`. Form rules: `src/lib/registration.ts`.

## Deploy (Vercel)

1. Create an empty **private** GitHub repository named `arzyfa-fc` (no README, .gitignore, or license).
2. Push this project: `git remote add origin <repo-url>` then `git push -u origin master`.
   Git Credential Manager will open a browser window to sign in to GitHub.
3. On vercel.com: sign up with GitHub → **Add New… → Project** → import `arzyfa-fc`.
4. In **Environment Variables**, add:
   - `NEXT_PUBLIC_ADMIN_WHATSAPP_NUMBER` = the admin number (format `628…`)
   - `SITE_PUBLIC` = leave empty during preview (hidden from Google); set `true` at launch
5. Click **Deploy**. Every later `git push` redeploys automatically.

`.env.local` is never uploaded, so environment variables must be entered on Vercel manually.
