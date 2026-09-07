# Shelf Spin

Pick a random book from a public Goodreads shelf — with optional sequel and genre filters.

**Live app**: [shelf-spin.vercel.app](https://shelf-spin.vercel.app)

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

If the dev server acts up after a production build:

```bash
npm run dev:clean   # clears .next-dev and restarts
```

Dev uses `.next-dev` for output so `npm run build` cannot corrupt a running dev server.

## Setup

1. Make the Goodreads profile **public** (Account Settings → Privacy).
2. Enter your user ID or profile URL on first visit — it is saved in the browser (with optional display name from Goodreads).
3. Find the ID from the profile URL:  
   `https://www.goodreads.com/user/show/12345678-name` → `12345678`

### Environment variables

Copy `.env.example` to `.env.local` (or pull from Vercel):

```bash
npx vercel env pull .env.development.local
```

| Variable | Required | Purpose |
|----------|----------|---------|
| `GOODREADS_USER_ID` | No | Server-side default user ID (browser entry wins) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | No | Cache book metadata (genres, series) between requests |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | No | Same as above when using Vercel’s Upstash integration |

Without Redis, enrichment still works but Goodreads book pages are fetched more often.

## Features

- **Spin** — shuffle animation picks a random eligible book.
- **Stargaze** — discover mode with a night-sky theme; suggests new books from Open Library based on your reading taste.
- **Shelves** — Want to Read, Currently Reading, Read, or a custom shelf name.
- **Saved profiles** — switch between Goodreads accounts in the browser.
- **Skip sequels** — hide later volumes when an earlier book in the same series is on the shelf.
- **Genre filter** — limit spins to selected Goodreads genres (fetched from book pages when enabled).
- **Caching** — TanStack Query on the client; optional Upstash Redis for server-side metadata cache.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server (Turbopack, `.next-dev`) |
| `npm run dev:clean` | Wipe `.next-dev` and start dev |
| `npm run build` | Production build (`.next`) |
| `npm test` | Unit tests (`src/lib/**/*.test.ts`) |
| `npm run test:e2e` | Playwright browser tests (`e2e/`) |
| `npm run test:e2e -- e2e/stargaze.spec.ts` | Stargaze mode e2e tests |
| `npm run clean` | Remove `.next` and `.next-dev` |

## Deploy to Vercel

```bash
npx vercel
```

Connect the [Upstash Redis](https://vercel.com/marketplace/upstash) integration (or set `UPSTASH_*` env vars) for faster repeat loads. Users still enter their Goodreads ID in the app — no OAuth.

## How it works

1. **Shelf list** — Goodreads RSS (`review/list_rss`) with pagination (100 books per page).
2. **Enrichment** — Optional fetches to Goodreads book pages for series position and genres (rate-limited; results cached in Redis when configured).
3. **Spin** — Client-side random pick from the filtered pool with cover preloading and a fixed-size cover frame.

## Spec Kit (brownfield)

This repo uses [GitHub Spec Kit](https://github.com/github/spec-kit) for spec-driven changes.

**Installed**: `.specify/`, `.cursor/skills/speckit-*`, specs under `specs/`.

**Workflow** (in Cursor Agent):

1. `/speckit-constitution` — project principles (`.specify/memory/constitution.md`)
2. `/speckit-specify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`

Ideas not yet specced live in `BACKLOG.md`.
