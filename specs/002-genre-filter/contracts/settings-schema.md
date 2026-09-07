# Contract: App settings schema

**Feature**: 002-genre-filter  
**Storage key**: `shelf-spin-settings` (`localStorage`)

## JSON shape

```json
{
  "shelf": "to-read",
  "skipSequels": true,
  "filterGenres": false,
  "selectedGenres": ["Fantasy", "Science Fiction"]
}
```

## Fields

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `shelf` | `string` | `"to-read"` | Active Goodreads shelf |
| `skipSequels` | `boolean` | `true` | Sequel dedup enabled |
| `filterGenres` | `boolean` | `false` | Genre filter enabled |
| `selectedGenres` | `string[]` | `[]` | Selected genre names (OR match) |

## Client invariants

1. Persist on every `onChange` from Settings panel (existing pattern).
2. Prune `selectedGenres` after shelf load to genres present on loaded books.
3. When `filterGenres` is true and `selectedGenres` is empty, main spin button disabled.
4. Changing shelf triggers reload; genre list in Settings rebuilds from new books.

## UI contract (Settings panel)

New section **Genre filter**:
- Master checkbox: "Limit spin to selected genres"
- When checked: scrollable checklist of genres from current shelf (alphabetical)
- Helper text: count of books per genre optional (nice-to-have, not required v1)
- When shelf has zero genres across all books: show muted note that genre filter is unavailable
