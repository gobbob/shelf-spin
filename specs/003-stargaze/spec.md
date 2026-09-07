# Feature Specification: Stargaze — discover mode

**Feature Branch**: `003-stargaze`

**Created**: 2026-09-07

**Status**: Draft

**Input**: User description: "Recommendations engine as a whole new mode with a stargazing theme; external catalog for books not already on the user's shelves."

## Overview

**Stargaze** is a second app mode alongside **Shelf Spin**. Where Shelf Spin picks randomly from a Goodreads shelf the user already curated, Stargaze infers reading taste from finished/in-progress shelves and surfaces **new** book ideas from an external catalog (Open Library), excluding anything already on the user's Goodreads shelves.

Both modes share the same Goodreads profile connection, book card, cover frame, spin animation, and settings patterns — but Stargaze uses a **night-sky visual theme** and discovery-specific copy and controls.

Mode selection is a **top-level switch** (not buried in settings). Entering Stargaze does not change Shelf Spin preferences.

## User Scenarios & Testing

### User Story 1 — Switch to Stargaze and get a recommendation (Priority: P1)

A reader connected to Goodreads wants book ideas they have not already shelved. They switch to Stargaze, tap the primary action, and receive one weighted-random recommendation with a short explanation.

**Why this priority**: Core value of the new mode — discovery without curating a want-to-read list first.

**Independent Test**: Connect a profile with ≥10 books on `read`, switch to Stargaze, trigger a reveal, confirm the result is not on any shelf in the user's `#ALL#` feed (or per-shelf aggregate) and shows at least one "why" reason.

**Acceptance Scenarios**:

1. **Given** a connected Goodreads profile, **When** the user selects **Stargaze** in the mode switcher, **Then** the UI switches to the night-sky theme and discovery layout (no shelf spin controls).
2. **Given** Stargaze mode and sufficient taste data, **When** the user taps **Wish on a star** (primary CTA), **Then** a single recommendation is revealed with cover, title, author, reasons, and a link to search on Goodreads.
3. **Given** a revealed recommendation, **When** the user wishes again, **Then** a new pick is shown (weighted by score, not uniform).
4. **Given** a recommendation, **When** the user views it, **Then** the book is not present on any shelf returned by the exclusion set (deduped).

---

### User Story 2 — Browse a constellation of picks (Priority: P2)

The reader wants to scan several ideas before committing to a reveal animation.

**Why this priority**: Supports comparison and builds trust before the "spin" moment.

**Independent Test**: Load Stargaze, confirm a ranked list (constellation) of up to 20 recommendations appears below or beside the reveal area without requiring a wish action.

**Acceptance Scenarios**:

1. **Given** Stargaze mode with loaded recommendations, **When** the user scrolls the constellation list, **Then** they see ranked cards with title, author, cover thumbnail, and top reason.
2. **Given** the constellation list, **When** the user selects a card, **Then** that book becomes the featured reveal (same card component as post-wish state).
3. **Given** recommendations are loading, **When** the user waits, **Then** a stargazing-themed loader is shown (not the shelf spine loader).

---

### User Story 3 — Thin taste profile and cold start (Priority: P2)

A new or lightly-read profile still gets a usable experience.

**Why this priority**: Many users will not have dozens of "read" books.

**Independent Test**: Connect a profile with &lt;5 taste-shelf books; Stargaze shows onboarding prompt and optional manual genre constellation picker.

**Acceptance Scenarios**:

1. **Given** fewer than 5 books on taste shelves, **When** the user opens Stargaze, **Then** a friendly message explains that more "read" books improve accuracy and offers **Pick your constellations** (genre/subject multi-select).
2. **Given** manual constellation selection, **When** the user saves choices, **Then** recommendations are generated from those subjects even if taste shelves are sparse.
3. **Given** zero taste data and no manual selection, **When** the user tries to wish, **Then** the action is disabled with clear guidance.

---

### User Story 4 — Dismiss and don't show again (Priority: P3)

The reader can reject suggestions they are not interested in.

**Why this priority**: Improves repeat visits without accounts or server state.

**Independent Test**: Dismiss a book from constellation or reveal view; reload page; dismissed book does not reappear in recommendations.

**Acceptance Scenarios**:

1. **Given** a recommendation, **When** the user taps **Fade this star**, **Then** the book is stored in browser dismiss list and removed from the current constellation.
2. **Given** dismissed books, **When** new recommendations are fetched, **Then** dismissed IDs are excluded server-side or client-side before display.
3. **Given** a dismissed author (optional v1.1), **When** scoring runs, **Then** books by that author are penalized — defer to Phase 3 if scope tight.

---

### User Story 5 — Mode persists; themes don't leak (Priority: P3)

Returning users land in their last mode; Shelf Spin stays unchanged.

**Acceptance Scenarios**:

1. **Given** the user last used Stargaze, **When** they return, **Then** Stargaze mode and night theme restore.
2. **Given** the user switches to Shelf Spin, **When** the main view loads, **Then** warm shelf theme and spin-shelf behaviour are unchanged from today.
3. **Given** mode switch, **When** toggling, **Then** no Shelf Spin settings (shelf name, sequel filter) are modified.

---

### Edge Cases

- User has no `#ALL#` feed support: fall back to multi-shelf aggregate for exclusion (same as series gaps).
- Open Library returns duplicate editions: dedupe by normalized title+author; prefer entry with ISBN and cover.
- Recommendation matches a shelf book by title but different edition: treat as on-shelf (exclude).
- External API timeout: show retry; do not block Shelf Spin mode.
- Taste shelves overlap spin shelf: only consumed/taste shelves inform profile; exclusion uses all shelves.
- User has only want-to-read books: taste profile empty — prompt manual constellations or "move some books to Read".
- Very large library (1000+ books): cap exclusion set checks; cache aggregate in Redis when configured.

## Requirements

### Functional Requirements

- **FR-001**: System MUST expose a top-level **mode switcher** with exactly two modes: **Shelf Spin** and **Stargaze**.
- **FR-002**: System MUST persist the active mode in browser `localStorage` separately from `AppSettings`.
- **FR-003**: Stargaze MUST apply a **night-sky theme** (dark background, star accents, discovery copy) without breaking shared components in Shelf Spin mode.
- **FR-004**: System MUST build a **taste profile** from books on configurable taste shelves (default: `read`, `currently-reading`).
- **FR-005**: System MUST fetch candidate books from **Open Library** (no API key required for v1).
- **FR-006**: System MUST **exclude** any book already on the user's Goodreads shelves (via `#ALL#` feed or multi-shelf fallback).
- **FR-007**: System MUST **score and rank** candidates using genre/subject and author overlap with the taste profile.
- **FR-008**: System MUST expose `GET /api/discover` returning ranked recommendations with `reasons[]` per book.
- **FR-009**: Stargaze MUST support **weighted random reveal** (primary CTA) and a **constellation list** (ranked browse).
- **FR-010**: Each recommendation MUST include a **Search on Goodreads** link (no Goodreads write/OAuth).
- **FR-011**: Users MUST be able to **dismiss** recommendations; dismissals persist in browser storage.
- **FR-012**: Cold start MUST offer **manual constellation** (subject/genre) selection when taste shelves are insufficient.
- **FR-013**: Stargaze settings MUST be scoped to discovery (taste shelves, manual constellations, dismiss list) — not shelf spin shelf or sequel toggles.
- **FR-014**: System SHOULD cache discover responses in Redis when configured (keyed by user + profile hash, TTL 24h).

### Non-Functional Requirements

- **NFR-001**: Discover cold load target &lt;15s; cached load &lt;5s (p95 on typical profile).
- **NFR-002**: Open Library fetches MUST be bounded (parallel query cap, result cap ~100 candidates before scoring).
- **NFR-003**: Stargaze MUST degrade gracefully if Open Library is unavailable (error state, retry).
- **NFR-004**: Unit tests for taste profile, dedup, scoring; Playwright tests with mocked `/api/discover`.

### Key Entities

- **AppMode**: `shelf-spin` | `stargaze` — top-level UX mode.
- **TasteProfile**: Weighted maps of genres/subjects and authors derived from taste-shelf books.
- **DiscoverBook**: External catalog book with `source`, `score`, `reasons[]`, optional `isbn`.
- **ConstellationPreference**: Manual subject/genre picks for cold start (persisted in Stargaze settings).
- **DismissedStar**: Book id + optional author key in local dismiss store.
- **ExclusionSet**: All books across user's Goodreads shelves used for dedup.

## Success Criteria

### Measurable Outcomes

- **SC-001**: In acceptance testing, 100% of top-20 recommendations are absent from the user's aggregated shelf set.
- **SC-002**: ≥80% of top-5 recommendations share at least one taste subject/genre with the profile (manual QA on 3 test accounts).
- **SC-003**: Mode switch completes in &lt;300ms with no flash of wrong theme on reload.
- **SC-004**: Dismissed books do not reappear in the same browser session or after reload.
- **SC-005**: User can reach a Goodreads search for a recommendation in one tap.

## Assumptions

- Goodreads profile remains public; `#ALL#` feed works for most users (fallback exists).
- Open Library subject taxonomy is "good enough" with a static Goodreads-genre → OL-subject mapping table.
- No user accounts; all Stargaze preferences live in `localStorage` (+ optional Redis for server cache).
- v1 does not add books to Goodreads shelves programmatically.
- Collaborative filtering across users is out of scope.
- Google Books API is a documented fallback for Phase 2 only.

## Out of Scope (v1)

- Server-side user accounts or cross-device sync of dismissals
- Star ratings as taste signal (RSS unreliable)
- Price, library availability, audiobook format filters
- LLM-generated explanations
- In-app Goodreads OAuth or shelf mutations
