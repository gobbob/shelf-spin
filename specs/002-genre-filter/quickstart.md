# Quickstart: Genre filter validation

**Feature**: 002-genre-filter

## Prerequisites

- Dev server: `npm run dev:clean` (or `npm run dev`)
- Public Goodreads user ID with a mixed shelf (e.g. fiction + romance + nonfiction)
- `npm test` passes

## 1. Genre enrichment loads

```bash
curl -s "http://localhost:3000/api/books?userId=YOUR_ID&shelf=to-read&enrichGenres=true" \
  | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); const g=d.books.filter(b=>b.genres?.length); console.log('with genres', g.length, '/', d.count); console.log('sample', g[0]?.title, g[0]?.genres?.slice(0,3));"
```

**Expected**: Majority of books have non-empty `genres` arrays; names match Goodreads (e.g. "Romance").

## 2. Settings UI

1. Open app → load shelf → **Settings**
2. Enable **Limit spin to selected genres** (genres load from Goodreads on first enable)
3. Confirm genre checklist appears after metadata loads
4. Select one genre → **Done**
5. Eligible count on main screen should drop

**Expected**: Count updates without page reload (SC-003).

## 3. Spin respects filter

1. With one genre selected, spin 5+ times
2. Each result's genres (shown on card or via Goodreads) should include the selected genre

**Expected**: 100% match selected genre when metadata present (SC-002).

## 4. Combined with sequel filter

1. Enable skip sequels + genre filter (e.g. only "Fantasy")
2. Confirm eligible count ≤ either filter alone
3. Spin — result passes both filters

## 5. Empty pool

1. Enable genre filter
2. Deselect all genres (or select a genre with zero matching books after sequel filter)

**Expected**: Spin disabled; message mentions filtering (FR-007, FR-008).

## 6. Persistence

1. Set genre filter on with selections
2. Hard refresh browser

**Expected**: Settings restored; eligible count same as before refresh (SC-004).

## 7. Unit tests

```bash
npm test
```

**Expected**: New `genres.test.ts` cases pass (OR matching, prune selections, empty pool).

## References

- [data-model.md](./data-model.md) — field definitions
- [contracts/api-books.md](./contracts/api-books.md) — API shape
- [contracts/settings-schema.md](./contracts/settings-schema.md) — localStorage schema
