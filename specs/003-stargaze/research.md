# Research: Stargaze discover mode

**Feature**: 003-stargaze | **Date**: 2026-09-07

## External catalog: Open Library

**Decision**: Use Open Library Search API as the v1 discovery catalog.

**Rationale**:
- No API key; suitable for Vercel serverless.
- Subject and author search maps naturally to taste-profile queries.
- Covers via `https://covers.openlibrary.org/b/id/{cover_id}-M.jpg`.
- Permissive use for non-commercial / attribution-friendly projects.

**Alternatives considered**:

| Option | Rejected because |
|--------|------------------|
| More Goodreads scraping | Does not expand beyond user's shelves; rate limits; ToS risk |
| Google Books API | Requires API key management; quota; defer as Phase 2 fallback |
| ISBNdb / Hardcover | Paid or limited access |
| OpenAI / LLM recommendations | Cost, latency, non-deterministic; no stable ids |

**Key endpoints** (v1):

```text
GET https://openlibrary.org/search.json?subject=fantasy&limit=25
GET https://openlibrary.org/search.json?author=Brandon+Sanderson&limit=25
GET https://openlibrary.org/search.json?q=...&limit=25
```

**Response fields used**: `docs[].key`, `title`, `author_name[]`, `cover_i`, `subject[]`, `isbn[]`.

## Genre mapping: Goodreads → Open Library subjects

Goodreads genres (from book page enrichment) do not match OL subject slugs 1:1.

**Decision**: Static mapping table in `src/lib/genreSubjectMap.ts` (~30 common genres).

Examples:

| Goodreads genre | OL subject query |
|-----------------|------------------|
| Fantasy | `fantasy` |
| Science Fiction | `science_fiction` |
| Romance | `romance` |
| Mystery | `detective_stories` |
| Historical Fiction | `historical_fiction` |
| Nonfiction | `nonfiction` |

Unmapped genres: pass lowercase, underscore-separated heuristic; drop if search returns &lt;3 results.

## Shelf exclusion

**Decision**: Reuse `shelfAggregate` / `#ALL#` feed pattern from series gaps.

**Rationale**: Already implemented; one RSS pass for all shelves when available.

**Dedup strategy**:
1. Primary: `normalize(title)|normalize(author)` against exclusion set.
2. Secondary: ISBN-13 match when shelf book enrichment later adds ISBN (Phase 2).
3. Conservative: if uncertain, exclude (avoid recommending books they already own).

## Taste signal without ratings

**Decision**: Implicit taste from shelf placement only.

| Shelf | Signal |
|-------|--------|
| `read` | Strong positive |
| `currently-reading` | Positive |
| `to-read` | Neutral (not used for taste in v1) |
| `dnf` / custom | Out of scope v1 |

Star ratings unavailable from RSS reliably; shelf membership is the best public signal.

## Mode vs setting

**Decision**: Top-level `AppMode` switch, separate `StargazeSettings`.

**Rationale**: User requested whole new mode; discovery UX and theme are distinct products sharing infrastructure. Avoids cluttering Shelf Spin settings and prevents accidental mode confusion.

## Stargazing theme

**Decision**: CSS variable swap on `data-mode="stargaze"`; reuse components.

**Rationale**:
- `BookCard`, `SpinPromptCard` (renamed copy), cover frame, and button shapes stay the same.
- New: `StarfieldLoader`, mode switcher in header, constellation list layout.
- Copy deck: "Wish on a star", "Your reading sky", "Constellation", "Fade this star", "Chart your taste".

**Accessibility**: Maintain contrast ratios on dark bg (gold accent on navy ≥ WCAG AA for large text); do not rely on color alone for dismiss actions.

## Caching

**Decision**: Redis cache for `/api/discover` when Upstash configured.

Key: `shelf-spin:discover:{userId}:{hash(tasteShelves|manualConstellations|exclusionBookCount)}`  
TTL: 24 hours  
Invalidate: client `fresh=true` param (manual refresh control in Stargaze settings panel).

## Query generation strategy

From taste profile, build up to 5 parallel OL queries:

1. Top 3 genre/subject weights → `subject=` searches.
2. Top author with ≥2 books → `author=` search.
3. If &lt;5 taste books, use `manualConstellations` only.

Cap: 25 results per query, ~125 raw docs before dedupe/score.
