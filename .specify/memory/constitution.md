# Shelf Spin Constitution

## Core Principles

### I. Small, focused changes
Ship the smallest correct diff. Do not refactor unrelated code. Match existing patterns in components and `src/lib/`.

### II. Public Goodreads only
No OAuth or private API access. Data comes from public RSS (`review/list_rss`) with pagination. User ID and settings are stored in `localStorage` on the client.

### III. Logic lives in `src/lib/`
Business rules (sequels, genres, spin, settings, Goodreads parsing, cache) belong in library modules with unit tests. UI components stay thin.

### IV. Useful tests only
Add tests for real behavior (e.g. sequel filtering, genre matching, cover sizing). Avoid tests that only assert the obvious.

### V. Deployable by default
`npm run build` must pass. Vercel installs from public npm (`vercel.json`). Do not commit secrets or `.env*.local`. `package-lock.json` is gitignored.

## Technical constraints

- **Stack**: Next.js App Router, React 19, Tailwind CSS 4, TypeScript, TanStack Query.
- **API**: `/api/books` fetches shelf; query params `enrichSeries`, `enrichGenres`, `fresh`. `/api/profile` resolves display name.
- **Settings**: `localStorage` key `shelf-spin-settings` — shelf, `skipSequels`, `filterGenres`, `selectedGenres`.
- **Cache**: Optional Upstash Redis for book metadata (`src/lib/bookCache.ts`). Client cache via React Query (`staleTime` 1h for books).
- **Dev**: `NEXT_DIST_DIR=.next-dev` in `npm run dev` so production builds use `.next` without clobbering dev output.
- **Covers**: `next/image` with `referrerPolicy="no-referrer"`; remote patterns in `next.config.ts`. Client fallbacks for missing/broken covers.
- **Goodreads etiquette**: Bounded concurrency and delays in `goodreadsFetch.ts`; max ~20 book page enrichments per request.

## Workflow

- **Backlog**: `BACKLOG.md` for ideas; use Spec Kit (`specs/`) for planned features.
- **Brownfield**: New work gets a spec under `specs/NNN-feature-name/` via `/speckit-specify`, then plan → tasks → implement.
- **Commits**: Only when the user asks.

## Governance

This constitution guides Spec Kit artifacts and agent work. Amend when principles change; bump the version below.

**Version**: 1.1.0 | **Ratified**: 2026-09-07 | **Last Amended**: 2026-09-07
