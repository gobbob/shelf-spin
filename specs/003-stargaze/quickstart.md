# Quickstart: Stargaze discover mode

**Feature**: 003-stargaze

## Prerequisites

- Shelf Spin dev environment running (`npm install`, `npm run dev`)
- Public Goodreads profile with books on **Read** (taste signal) and mixed shelves (exclusion test)
- Optional: Upstash Redis for discover cache

## Manual test flow

### 1. Mode switch

1. Open app connected to your Goodreads ID.
2. Confirm header shows **Shelf Spin** | **Stargaze** switcher.
3. Tap **Stargaze** — background goes dark, copy changes to stargazing theme.
4. Switch back to **Shelf Spin** — warm theme returns; shelf spin unchanged.
5. Reload — last mode persists.

### 2. Discover recommendations

1. In Stargaze, wait for constellation / recommendations to load.
2. Confirm taste summary shows your top genres/authors from Read shelf.
3. Scan list — none of the titles should appear on your Goodreads shelves.
4. Tap **Wish on a star** — one book reveals with animation.
5. Tap **Search on Goodreads** — opens search for that title/author.

### 3. Cold start

1. Use a test profile with &lt;5 read books (or mock in Playwright).
2. Confirm prompt to **Pick your constellations**.
3. Select Fantasy + Science Fiction chips.
4. Confirm recommendations load based on manual selection.

### 4. Dismiss

1. On any recommendation, tap **Fade this star**.
2. Book disappears from list.
3. Reload — book stays dismissed.

### 5. API smoke (curl)

```bash
curl "http://localhost:3000/api/discover?userId=YOUR_ID&tasteShelves=read,currently-reading&limit=5"
```

Expect JSON with `recommendations[]`, `tasteSummary`, `excludedCount`.

## Automated tests

```bash
npm test                                    # tasteProfile, discoverScore, dedup
npm run test:e2e -- e2e/stargaze.spec.ts    # mode switch, mocked discover, wish flow
```

## Playwright mock pattern

Route `**/api/discover*` with fixture containing 3 `DiscoverBook` entries; assert none overlap mock shelf titles from `mockShelfApis`.

## Theme check

With Stargaze active, inspect `<html data-mode="stargaze">` and verify:

- `--background` is dark navy
- `--accent` is star gold
- Primary button reads "Wish on a star"

## Deploy notes

- No new env vars required for Open Library.
- Existing `UPSTASH_*` vars enable discover response caching.
- Consider `maxDuration` on `/api/discover` in `vercel.json` if cold starts exceed 10s.
