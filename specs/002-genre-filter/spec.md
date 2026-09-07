# Feature Specification: Genre filter in settings

**Feature Branch**: `002-genre-filter`

**Created**: 2026-09-07

**Status**: Draft

**Input**: User description: "Add a genre filter to settings"

## User Scenarios & Testing

### User Story 1 - Limit spins to chosen genres (Priority: P1)

A reader wants tonight's random pick to come only from certain kinds of books (e.g. only Fantasy or only Mystery) without manually curating a separate shelf on Goodreads.

**Why this priority**: Delivers the core value of genre filtering at spin time.

**Independent Test**: Load a shelf with mixed genres, enable the genre filter, select one genre, spin, and confirm the result belongs to that genre. Eligible count reflects the narrower pool.

**Acceptance Scenarios**:

1. **Given** a loaded shelf with books in multiple genres, **When** the user opens Settings, **Then** they see a genre filter control listing genres present on that shelf.
2. **Given** genre filtering is enabled and one or more genres are selected, **When** the user spins, **Then** only books tagged with at least one selected genre can be chosen.
3. **Given** genre filtering is disabled, **When** the user spins, **Then** genre has no effect on eligibility (existing sequel rules still apply).

---

### User Story 2 - See impact before spinning (Priority: P2)

The reader wants confidence that the filter is doing something before they commit to a spin.

**Why this priority**: Reduces confusion when a narrow filter leaves few or zero books.

**Independent Test**: Toggle genres on and off and observe the eligible book count and any empty-state messaging update without spinning.

**Acceptance Scenarios**:

1. **Given** genre filtering is enabled, **When** the user changes selected genres, **Then** the eligible book count on the main screen updates immediately.
2. **Given** no books match the current genre selection (after other filters), **When** the user views the app, **Then** the spin action is unavailable and a clear message explains why.

---

### User Story 3 - Settings persist across visits (Priority: P3)

The reader should not reconfigure genre preferences every session.

**Why this priority**: Matches how shelf and sequel preferences already behave.

**Independent Test**: Set genre filter preferences, reload the app, confirm choices are restored and still applied to eligibility.

**Acceptance Scenarios**:

1. **Given** the user has enabled genre filtering and selected genres, **When** they return later in the same browser, **Then** those preferences are restored.
2. **Given** saved genre selections include genres no longer present after a shelf refresh, **When** the shelf reloads, **Then** invalid selections are dropped and the user is not left with a broken empty pool silently.

### Edge Cases

- Shelf contains books with no genre information: those books are excluded when genre filtering is on; they remain eligible when filtering is off.
- Only one genre exists on the shelf: filter still works; selecting it includes all genre-tagged books on the shelf.
- Genre filter combined with sequel filter: a book must pass both filters to be eligible.
- User enables genre filter but selects no genres: treat as filter off (all genre-tagged and untagged books follow normal rules) OR show validation — default: require at least one selected genre when the filter is enabled; if none selected, disable spin and prompt to select genres.

## Requirements

### Functional Requirements

- **FR-001**: System MUST expose genre filtering in the existing Settings panel alongside shelf and sequel options.
- **FR-002**: System MUST derive the list of selectable genres from genres associated with books on the currently loaded shelf.
- **FR-003**: Users MUST be able to turn genre filtering on or off.
- **FR-004**: When genre filtering is on, users MUST be able to select one or more genres; only books matching at least one selected genre are eligible for spin.
- **FR-005**: System MUST persist genre filter enabled state and selected genres with other app settings in the browser.
- **FR-006**: System MUST update eligible book count to reflect genre filtering together with any existing filters.
- **FR-007**: System MUST prevent spinning when zero books are eligible and explain that genre (or combined) filtering may be the cause.
- **FR-008**: When genre filtering is enabled, at least one genre MUST be selected before spinning is allowed.

### Key Entities

- **Genre**: A label describing a book's category (e.g. Fantasy, Nonfiction), as provided by Goodreads metadata for shelf books.
- **Genre filter preference**: Whether filtering is enabled, and which genres are included in the spin pool.
- **Eligible book**: A shelf book that passes all active filters (sequel, genre, etc.).

## Success Criteria

### Measurable Outcomes

- **SC-001**: Users can configure genre filtering in under 30 seconds after opening Settings.
- **SC-002**: When a genre filter is active, 100% of spin results match at least one selected genre in acceptance testing across a mixed test shelf.
- **SC-003**: Eligible count updates within one interaction after changing genre selection (no page reload required).
- **SC-004**: Saved genre preferences are restored correctly on return visits in at least 95% of test sessions (same browser, cleared only when user changes settings).

## Assumptions

- Genre information is available from Goodreads for most books on a typical shelf; some books may lack genres.
- Genre labels use Goodreads' naming (users see the same genre names they would on Goodreads).
- Multi-select uses inclusive OR logic (match any selected genre).
- Genre filter applies to the spin pool only; it does not modify the Goodreads shelf itself.
- Initial release does not include exclude-mode ("never pick Fantasy"), custom genre entry, or cross-shelf genre memory beyond persisted selections.
- Genre list refreshes when the shelf is reloaded; selections are pruned to genres still present on the shelf.
