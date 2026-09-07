# Shelf Spin Constitution

## Core Principles

### I. Small, focused changes
Ship the smallest correct diff. Do not refactor unrelated code. Match existing patterns in components and `src/lib/`.

### II. Public Goodreads only
No OAuth or private API access. Data comes from public RSS (`review/list_rss`) with pagination. User ID is stored in `localStorage` on the client.

### III. Logic lives in `src/lib/`
Business rules (sequels, spin, settings, Goodreads parsing) belong in library modules with unit tests. UI components stay thin.

### IV. Useful tests only
Add tests for real behavior (e.g. sequel filtering, title parsing). Avoid tests that only assert the obvious.

### V. Deployable by default
`npm run build` must pass. Vercel installs from public npm (`vercel.json`). Do not commit secrets, `.npmrc`, or `package-lock.json` (Roku lockfile breaks CI).

## Technical constraints

- **Stack**: Next.js App Router, React 19, Tailwind CSS 4, TypeScript.
- **API**: `/api/books` fetches shelf; support `fresh=true` for cache-bypass refresh.
- **Settings**: `localStorage` key `shelf-spin-settings` — shelf, `skipSequels`, migrations from legacy keys.
- **Covers**: `next/image` with `referrerPolicy="no-referrer"`; remote patterns in `next.config.ts`.

## Workflow

- **Backlog**: `BACKLOG.md` for ideas; use Spec Kit (`specs/`) for planned features.
- **Brownfield**: New work gets a spec under `specs/NNN-feature-name/` via `/speckit-specify`, then plan → tasks → implement.
- **Commits**: Only when the user asks.

## Governance

This constitution guides Spec Kit artifacts and agent work. Amend when principles change; bump the version below.

**Version**: 1.0.0 | **Ratified**: 2026-09-07 | **Last Amended**: 2026-09-07
