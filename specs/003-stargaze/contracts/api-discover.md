# Contract: GET /api/discover

**Feature**: 003-stargaze  
**Route**: `src/app/api/discover/route.ts` (new)

## Query parameters

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `userId` | string | env fallback | Goodreads user id |
| `tasteShelves` | string | `read,currently-reading` | Comma-separated shelf names for taste profile |
| `constellations` | string | — | Comma-separated OL subject slugs for cold start / override |
| `dismissed` | string | — | Comma-separated external book ids to exclude |
| `fresh` | boolean | `false` | Bypass Redis discover cache |
| `limit` | number | `20` | Max recommendations (cap 30) |

## Response `200`

```json
{
  "recommendations": [
    {
      "id": "openlibrary:OL27448W",
      "source": "openlibrary",
      "title": "The Way of Kings",
      "author": "Brandon Sanderson",
      "coverUrl": "https://covers.openlibrary.org/b/id/12345-M.jpg",
      "subjects": ["fantasy", "fiction"],
      "isbn": "9780765326355",
      "score": 0.92,
      "reasons": [
        "Matches Fantasy — 42% of your reading sky",
        "Same author as 3 books you've read"
      ],
      "goodreadsSearchUrl": "https://www.goodreads.com/search?q=The+Way+of+Kings+Brandon+Sanderson"
    }
  ],
  "tasteSummary": {
    "topGenres": ["Fantasy", "Science Fiction"],
    "topAuthors": ["Brandon Sanderson", "Ursula K. Le Guin"],
    "bookCount": 47
  },
  "excludedCount": 312,
  "source": "openlibrary",
  "cacheHit": false
}
```

## DiscoverBook object

| Field | Type | Notes |
|-------|------|-------|
| `id` | `string` | Prefixed external id |
| `source` | `"openlibrary"` | v1 constant |
| `title` | `string` | |
| `author` | `string` | |
| `coverUrl` | `string?` | |
| `subjects` | `string[]?` | |
| `isbn` | `string?` | ISBN-13 preferred |
| `score` | `number` | 0–1 |
| `reasons` | `string[]` | 1–3 strings |
| `goodreadsSearchUrl` | `string` | Always present |

## Error responses

| Status | Body | When |
|--------|------|------|
| `404` | `{ "error": "..." }` | Missing userId |
| `422` | `{ "error": "..." }` | Insufficient taste data and no constellations |
| `502` | `{ "error": "..." }` | Open Library or Goodreads aggregate failure |
| `504` | `{ "error": "..." }` | Server timeout (route `maxDuration`) |

## Behaviour notes

- Server builds taste profile from `tasteShelves` via light RSS fetch (genres from Redis cache when available).
- Exclusion set always includes all shelves from `#ALL#` or multi-shelf fallback.
- `dismissed` ids filtered before scoring.
- Partial OL query failure: return results from successful queries if ≥1 candidate remains; else `502`.
- `maxDuration`: 30s (match `/api/books`).

## Goodreads search URL

```text
https://www.goodreads.com/search?q={encodeURIComponent(title + " " + author)}
```

No Goodreads book id is assigned to external catalog entries in v1.
