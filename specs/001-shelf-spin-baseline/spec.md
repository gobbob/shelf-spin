# Feature Specification: Shelf Spin baseline (brownfield)

**Feature Branch**: `001-shelf-spin-baseline`

**Created**: 2026-09-07

**Status**: Accepted (describes shipped product)

**Input**: Retrofit documentation for the existing Shelf Spin app at https://shelf-spin.vercel.app

## User Scenarios & Testing

### User Story 1 - Connect and spin (Priority: P1)

A reader with a public Goodreads profile opens Shelf Spin, enters their user ID once, loads their Want to Read shelf, and gets a random book with a cover shuffle animation.

**Why this priority**: Core product value.

**Independent Test**: Enter a public user ID, confirm books load, press Spin, see a book card with cover and Goodreads link.

**Acceptance Scenarios**:

1. **Given** no stored user ID, **When** the user submits a valid ID or profile URL, **Then** the shelf loads and the ID persists in `localStorage`.
2. **Given** a loaded shelf, **When** the user taps Spin the Shelf, **Then** a random eligible book is shown after the animation.
3. **Given** a picked book, **When** the user spins again, **Then** a new pick is shown.

---

### User Story 2 - Settings and sequel filter (Priority: P2)

The user switches shelves, toggles sequel filtering, and refreshes from Goodreads.

**Why this priority**: Keeps spins useful for series-heavy shelves.

**Independent Test**: Open Settings, change shelf or sequel toggle, refresh shelf; eligible count updates.

**Acceptance Scenarios**:

1. **Given** multiple volumes of a series on the shelf, **When** skip sequels is on, **Then** only the lowest volume per series is eligible.
2. **Given** settings change, **When** the user taps Refresh shelf, **Then** data is fetched with `fresh=true` (no stale RSS cache).
3. **Given** Want to Read / Currently Reading / Read / custom shelf, **When** selected, **Then** the API loads that shelf name.

---

### User Story 3 - Loading and errors (Priority: P3)

The user sees clear feedback while the shelf loads or when Goodreads is unreachable.

**Acceptance Scenarios**:

1. **Given** a shelf fetch in progress, **When** waiting, **Then** the centered ShelfLoader is shown (not plain left-aligned text).
2. **Given** a private profile or bad shelf name, **When** load fails, **Then** an error message explains next steps.

## Requirements

### Functional Requirements

- **FR-001**: System MUST fetch books from Goodreads RSS with pagination (100 per page).
- **FR-002**: System MUST store Goodreads user ID and settings in browser `localStorage`.
- **FR-003**: System MUST filter sequels when enabled (one book per series — lowest volume on shelf).
- **FR-004**: System MUST optionally enrich series metadata from Goodreads book pages (bounded concurrency).
- **FR-005**: System MUST support manual shelf refresh bypassing server-side RSS cache.

### Key Entities

- **Book**: id, title, author, coverUrl, goodreadsUrl, optional series fields (`seriesName`, `seriesPosition`, `seriesId`, `rssTitle`).
- **AppSettings**: shelf, skipSequels (default true).

## Success Criteria

- **SC-001**: Spin completes in under 5 seconds on a typical shelf.
- **SC-002**: Sequel filter matches unit tests (e.g. Windy City volumes 3–5 → only #3 eligible).
- **SC-003**: Production deploy succeeds on Vercel without Roku npm registry.

## Assumptions

- Goodreads profile is public.
- RSS book count may lag the Goodreads website by hours.
- No Goodreads write actions (e.g. moving shelves) in v1.
