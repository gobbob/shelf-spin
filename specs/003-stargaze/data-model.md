# Data Model: Stargaze discover mode

**Feature**: 003-stargaze

## AppMode (new)

| Field | Type | Default | Storage |
|-------|------|---------|---------|
| `mode` | `"shelf-spin" \| "stargaze"` | `"shelf-spin"` | `localStorage` key `shelf-spin-mode` |

**Validation**: Unknown values fall back to `shelf-spin`.

## StargazeSettings (new)

Persisted at `shelf-spin-stargaze-settings` (separate from `AppSettings`).

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `tasteShelves` | `string[]` | `["read", "currently-reading"]` | Shelves used to infer taste |
| `manualConstellations` | `string[]` | `[]` | Open Library subject slugs when taste is thin |
| `dismissedBookIds` | `string[]` | `[]` | External book ids user faded |
| `dismissedAuthors` | `string[]` | `[]` | Normalized author names to penalize (Phase 3; optional v1) |

**Validation**:
- `tasteShelves` entries are non-empty trimmed strings.
- `manualConstellations` entries are lowercase OL-style slugs (e.g. `fantasy`, `science_fiction`).
- Dismiss lists capped at 500 entries (FIFO prune oldest).

## TasteProfile (derived, not persisted)

Built server-side per `/api/discover` request (may be cached as part of response metadata).

| Field | Type | Description |
|-------|------|-------------|
| `genres` | `Record<string, number>` | Normalized subject/genre → weight (sum to 1) |
| `authors` | `Record<string, number>` | Normalized author name → weight |
| `bookCount` | `number` | Taste-shelf books used |
| `topGenres` | `string[]` | Top 5 genre labels for UI summary |
| `topAuthors` | `string[]` | Top 5 authors for UI summary |

**Rules**:
- Weight genres by frequency across taste books (books with multiple genres contribute to each).
- Weight authors by count; author with 3+ books gets 1.5× multiplier.
- If `bookCount < 5`, merge in `manualConstellations` as synthetic genre weights (equal split).

## DiscoverBook (new)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | yes | Stable external id, e.g. `openlibrary:OL123456W` |
| `source` | `"openlibrary"` | yes | Catalog source |
| `title` | `string` | yes | Display title |
| `author` | `string` | yes | Primary author |
| `coverUrl` | `string` | no | Cover image URL |
| `subjects` | `string[]` | no | OL subjects for scoring/display |
| `isbn` | `string` | no | Preferred ISBN-13 when available |
| `score` | `number` | yes | 0–1 normalized relevance score |
| `reasons` | `string[]` | yes | 1–3 human-readable match lines |
| `goodreadsSearchUrl` | `string` | yes | Pre-built search link |

**Validation**: `reasons.length` between 1 and 3; `score` in [0, 1].

## DiscoverResponse (API)

| Field | Type | Description |
|-------|------|-------------|
| `recommendations` | `DiscoverBook[]` | Ranked, max 20 |
| `tasteSummary` | `{ topGenres, topAuthors, bookCount }` | For UI header |
| `excludedCount` | `number` | Shelf books checked against |
| `source` | `"openlibrary"` | Catalog used |
| `cacheHit` | `boolean` | Optional debug/meta |
| `error` | `string` | Only on partial failure |

## ExclusionSet (derived)

```text
exclusionSet = all books from #ALL# feed OR union(fetchShelf(t) for t in allDiscoveredShelves)
matchKey(book) = normalize(title) + "|" + normalize(author)
optional: isbn match when both sides have ISBN
```

A `DiscoverBook` is excluded if `matchKey` or `isbn` hits any shelf book.

## Scoring pipeline

```text
candidates = openLibrarySearch(queries from tasteProfile.topGenres + topAuthors)
candidates = dedupeEditions(candidates)
candidates = excludeOnShelf(candidates, exclusionSet)
candidates = excludeDismissed(candidates, dismissedBookIds)
scored = candidates.map(c => ({ ...c, score, reasons }))
return sortByScoreDesc(scored).slice(0, 20)
```

### Score function (v1)

```text
genreScore  = Σ taste.genres[g] for g in overlap(c.subjects, taste.genres)
authorScore = taste.authors[normalize(c.author)] ?? 0
raw         = 0.7 * genreScore + 0.3 * authorScore
score       = raw / maxRawAmongCandidates  // normalize to 0–1
```

Weighted reveal: `P(c) ∝ score^2 + 0.05` (epsilon for exploration).

## Theme tokens (Stargaze only)

Applied via `data-mode="stargaze"` on `<html>` or root layout wrapper:

| Token | Value (draft) | Shelf Spin (existing) |
|-------|---------------|------------------------|
| `--background` | `#0b1020` | `#faf7f2` |
| `--foreground` | `#e8eaf0` | `#2c2416` |
| `--accent` | `#e8c547` (star gold) | `#c45c26` |
| `--accent-hover` | `#f5d76e` | `#a34a1c` |
| `--card` | `#141b2d` | `#fffdf9` |
| `--muted` | `#8b95a8` | `#6b5d4d` |
| `--border` | `#243049` | `#e8dfd3` |

Optional: subtle CSS starfield background on `body` when `data-mode="stargaze"`.

## State transitions

| Event | Effect |
|-------|--------|
| User selects Stargaze mode | `mode = stargaze`; theme tokens swap; fetch `/api/discover` |
| User selects Shelf Spin | `mode = shelf-spin`; restore warm theme; existing shelf queries |
| User updates taste shelves | Invalidate discover query; refetch |
| User adds manual constellation | Merge into profile; refetch |
| User dismisses book | Add to `dismissedBookIds`; remove from UI; optional refetch |
| User clicks Wish on a star | Weighted pick from current `recommendations` pool |

## Migration

- Existing users: `mode` defaults to `shelf-spin`; no Stargaze settings until first visit.
- `AppSettings` unchanged; no fields added for Stargaze shelf/sequel behaviour.
