# Research: Genre filter

**Feature**: 002-genre-filter  
**Date**: 2026-09-07

## R1: Where do genres come from on Goodreads?

**Decision**: Fetch genres from each book's public Goodreads show page, parsing embedded `bookGenres` JSON (GraphQL-style payload in HTML).

**Rationale**: Shelf RSS (`review/list_rss`) includes title, author, cover, series hints in title, and page count — but **no genre fields**. Sample RSS for user 12457979 confirmed absence of genre tags. Book page for `84943172` includes:

```json
"bookGenres":[{"genre":{"name":"Romance"}},{"genre":{"name":"Sports Romance"}}, ...]
```

**Alternatives considered**:
- **RSS only** — Rejected; genres not available.
- **Goodreads API** — Rejected; requires API key/OAuth, violates constitution.
- **Manual user tags** — Rejected; out of spec scope.

## R2: When to enrich genres?

**Decision**: Enrich genres server-side during `/api/books` when `enrichGenres=true` (default on). Reuse the same bounded-fetch pattern as series enrichment: concurrency limit, per-request cap, timeout, graceful fallback to empty `genres[]`.

**Rationale**: Keeps client thin; one payload for UI; settings panel can build genre list from loaded books. Series enrichment already established the pattern and Vercel timeout constraints.

**Alternatives considered**:
- **Client-side fetch per book** — Rejected; CORS, rate limits, slower UX.
- **Enrich only when filter enabled** — Deferred; simpler to always enrich with cap; can optimize later if load is too slow.

## R3: Filter semantics

**Decision**:
- Toggle `filterGenres` (default `false`).
- When on: multi-select genres with **OR** logic (book matches if any genre overlaps selected set).
- Books with empty/missing genres: **excluded** when filter is on.
- When on but zero genres selected: spin disabled; show prompt in settings + main UI.
- Combine with sequel filter via **intersection** (book must pass both).

**Rationale**: Matches spec assumptions and sequel filter UX patterns.

**Alternatives considered**:
- **AND logic** — Rejected; too restrictive for multi-genre books.
- **Exclude mode** — Out of scope per spec.

## R4: Settings persistence & shelf refresh

**Decision**: Store `filterGenres: boolean` and `selectedGenres: string[]` in `AppSettings`. On shelf load/refresh, prune `selectedGenres` to genres still present on shelf; if none remain and filter is on, disable spin with message.

**Rationale**: Spec FR-005, FR-008, edge case for stale selections.

**Alternatives considered**:
- **Remember genres across shelves** — Rejected; spec says list refreshes from current shelf.

## R5: Genre display names

**Decision**: Use Goodreads genre `name` strings as-is (e.g. "Sports Romance"). Deduplicate case-sensitively as Goodreads provides them. Sort alphabetically in Settings UI.

**Rationale**: Users recognize Goodreads labels; no mapping table needed for v1.
