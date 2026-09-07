# Contract: GET /api/books

**Feature**: 002-genre-filter  
**Base**: Existing route `src/app/api/books/route.ts`

## Query parameters

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `userId` | string | env fallback | Goodreads user id |
| `shelf` | string | `to-read` | Shelf name |
| `enrichSeries` | boolean | `true` | Existing series metadata enrichment |
| `fresh` | boolean | `false` | Bypass RSS cache |
| `enrichGenres` | boolean | `true` | **New.** Fetch genres from book pages (bounded) |

## Response `200`

```json
{
  "count": 150,
  "shelf": "to-read",
  "books": [
    {
      "id": "84943172",
      "title": "The Right Move",
      "author": "Liz Tomforde",
      "coverUrl": "https://...",
      "goodreadsUrl": "https://...",
      "genres": ["Romance", "Sports Romance", "Sports", "Fake Dating"]
    }
  ]
}
```

## Book object changes

| Field | Type | Notes |
|-------|------|-------|
| `genres` | `string[]` | Optional; may be `[]` if enrichment skipped or failed |

## Error responses

Unchanged from baseline (`404` missing userId, `502` Goodreads failure).

## Behaviour notes

- When `enrichGenres=false`, `genres` may be omitted or empty arrays; client must handle missing metadata.
- Enrichment is best-effort; partial genre data is valid.
- Response shape otherwise unchanged for backward compatibility.
