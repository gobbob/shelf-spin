# Data Model: Genre filter

**Feature**: 002-genre-filter

## Book (extended)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | yes | Goodreads book id |
| `title` | `string` | yes | Display title |
| `author` | `string` | yes | Author name |
| `genres` | `string[]` | no | Genre names from Goodreads; empty or omitted if unknown |

**Validation**: `genres` entries are non-empty strings; array may be empty.

## AppSettings (extended)

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `shelf` | `ShelfId` | `"to-read"` | (existing) |
| `skipSequels` | `boolean` | `true` | (existing) |
| `filterGenres` | `boolean` | `false` | When true, genre filter applies at spin time |
| `selectedGenres` | `string[]` | `[]` | Genre names included in spin pool when filter on |

**Validation rules**:
- `selectedGenres` only meaningful when `filterGenres === true`.
- When `filterGenres` is true, `selectedGenres.length` must be ≥ 1 before spin is allowed.
- On load/refresh: `selectedGenres := selectedGenres ∩ shelfGenres(books)`.

## Derived: Shelf genre index

Not persisted. Computed from loaded `books`:

```text
shelfGenres(books) = unique sorted union of all book.genres
```

## Eligible book pipeline

```text
eligibleBooks =
  filterByGenre(
    filterSequels(books),   // if skipSequels
    settings
  )
```

When `filterGenres` is false, `filterByGenre` is a no-op.

When `filterGenres` is true:
- Include book iff `book.genres` intersects `selectedGenres` (non-empty intersection).
- Exclude books with no genres.

## State transitions

| Event | Settings change | UI effect |
|-------|-----------------|-----------|
| User enables genre filter | `filterGenres = true` | Show genre checklist; require ≥1 selection to spin |
| User selects/deselects genre | `selectedGenres` updated | Eligible count recalculates immediately |
| User disables genre filter | `filterGenres = false` | All books (post-sequel) eligible for genre |
| Shelf refreshed | Prune `selectedGenres` | Drop genres not on new shelf |
| Settings saved | `localStorage` write | Restored on next visit |

## Migration

Existing users without new fields:
- `filterGenres` → `false`
- `selectedGenres` → `[]`

No separate legacy key required; handled in `loadSettings()` defaults.
