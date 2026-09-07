---
description: "Task list for genre filter feature implementation"
---

# Tasks: Genre filter in settings

**Input**: Design documents from `/specs/002-genre-filter/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Unit tests for `src/lib/genres.ts` included per plan.md and constitution (useful behavior coverage). No TDD contract/integration tests.

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label (US1, US2, US3)

## Path Conventions

Single Next.js project: `src/` at repository root.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm feature context before code changes

- [x] T001 Verify `.specify/feature.json` points to `specs/002-genre-filter` and branch `002-genre-filter`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Data model, enrichment pipeline, and filter logic — MUST complete before user story UI work

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T002 Add optional `genres?: string[]` field to `Book` in `src/lib/types.ts`
- [x] T003 [P] Create `src/lib/genreEnrichment.ts` with bounded `enrichGenresFromBookPage` parsing `bookGenres` from Goodreads HTML (mirror `src/lib/seriesEnrichment.ts` concurrency/timeout caps)
- [x] T004 [P] Extend `AppSettings` with `filterGenres` (default `false`) and `selectedGenres` (default `[]`) in `src/lib/settings.ts` including `loadSettings`/`DEFAULT_SETTINGS` migration defaults
- [x] T005 Implement `shelfGenres`, `filterByGenre`, and `pruneSelectedGenres` in `src/lib/genres.ts` per `data-model.md` OR-match and intersection with sequel filter
- [x] T006 Wire `enrichGenres` through `fetchShelfFromRss` in `src/lib/goodreads.ts` calling genre enrichment after RSS parse (depends on T003)
- [x] T007 Add `enrichGenres` query param (default `true`) to `src/app/api/books/route.ts` per `contracts/api-books.md` (depends on T006)
- [x] T008 [P] Add unit tests for OR matching, empty-genre exclusion, and `pruneSelectedGenres` in `src/lib/genres.test.ts` (depends on T005)

**Checkpoint**: API returns books with `genres[]`; filter helpers tested; settings schema extended

---

## Phase 3: User Story 1 - Limit spins to chosen genres (Priority: P1) 🎯 MVP

**Goal**: User enables genre filter in Settings, selects genres, and spins only from matching books

**Independent Test**: Load mixed shelf → Settings → enable filter → select one genre → spin → result includes that genre; disabled filter has no genre effect

### Implementation for User Story 1

- [x] T009 [US1] Add genre filter section (master toggle + alphabetical multi-select checklist from `shelfGenres(books)`) in `src/components/SettingsPanel.tsx`
- [x] T010 [US1] Pass `enrichGenres=true` in `loadBooks` fetch params in `src/components/BookPicker.tsx`
- [x] T011 [US1] Compose sequel then genre filtering in `eligibleBooks` useMemo using `filterByGenre` in `src/components/BookPicker.tsx`
- [x] T012 [US1] Ensure `spin` and `runSpinAnimation` use genre-filtered `eligibleBooks` only in `src/components/BookPicker.tsx`

**Checkpoint**: Core genre filter works end-to-end for spin selection

---

## Phase 4: User Story 2 - See impact before spinning (Priority: P2)

**Goal**: Eligible count and empty-state messaging update immediately when genre selections change

**Independent Test**: Toggle genres on/off and change selections without spinning; observe count and disabled spin with explanation when pool is empty

### Implementation for User Story 2

- [x] T013 [US2] Update eligible count footer copy to mention genre filtering when active in `src/components/BookPicker.tsx`
- [x] T014 [US2] Disable spin when `filterGenres` is on but `selectedGenres` is empty (FR-008) in `src/components/BookPicker.tsx`
- [x] T015 [US2] Show clear message when zero books eligible due to genre or combined filters in `src/components/BookPicker.tsx`

**Checkpoint**: User sees filter impact before committing to a spin

---

## Phase 5: User Story 3 - Settings persist across visits (Priority: P3)

**Goal**: Genre preferences survive reload; stale selections pruned after shelf refresh

**Independent Test**: Set preferences → hard refresh → restored; refresh shelf with removed genres → invalid selections dropped

### Implementation for User Story 3

- [x] T016 [US3] Ensure `saveSettings`/`updateSettings` persist `filterGenres` and `selectedGenres` in `src/lib/settings.ts` and `src/components/BookPicker.tsx`
- [x] T017 [US3] Prune `selectedGenres` to `shelfGenres(books)` after successful shelf load and refresh in `src/components/BookPicker.tsx`
- [x] T018 [US3] Restore genre preferences on mount via existing `migrateLegacySettings` flow in `src/components/BookPicker.tsx`

**Checkpoint**: Preferences persist and stay valid across sessions and shelf reloads

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validation and deploy readiness

- [x] T019 Run manual validation scenarios from `specs/002-genre-filter/quickstart.md`
- [x] T020 Verify `npm test` and `npm run build` pass from repository root

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — **BLOCKS all user stories**
- **User Stories (Phases 3–5)**: Depend on Foundational; implement sequentially P1 → P2 → P3 (or P2/P3 in parallel after P1 if staffed)
- **Polish (Phase 6)**: Depends on desired user stories complete

### User Story Dependencies

- **US1 (P1)**: After Foundational — no dependency on US2/US3
- **US2 (P2)**: After US1 (extends same `BookPicker` eligibility UX)
- **US3 (P3)**: After US1 (needs settings fields and shelf load hook); can overlap with US2

### Within Foundational

```text
T002 → T003, T004 (parallel) → T005 → T006 → T007
T005 → T008
```

### Parallel Opportunities

- **Phase 2**: T003 and T004 in parallel after T002; T008 in parallel after T005
- **Phase 3+**: US2 and US3 both touch `BookPicker.tsx` — serialize or coordinate to avoid merge conflicts

---

## Parallel Example: Foundational

```bash
# After T002 completes, launch in parallel:
Task T003: "Create src/lib/genreEnrichment.ts ..."
Task T004: "Extend AppSettings in src/lib/settings.ts ..."

# After T005 completes:
Task T008: "Add unit tests in src/lib/genres.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Spin with one genre selected on mixed shelf
5. Deploy/demo if ready

### Incremental Delivery

1. Setup + Foundational → genre data on API, filter logic tested
2. US1 → core spin filtering (MVP)
3. US2 → count + empty-state UX
4. US3 → persistence + prune on refresh
5. Polish → quickstart + build

### Suggested MVP Scope

**Phases 1–3 only** (T001–T012): delivers P1 — limit spins to chosen genres.

---

## Notes

- Genre list in Settings derives from loaded books only (`FR-002`); show muted unavailable state when shelf has no genre metadata
- Books without genres are excluded when filter is on; included when off
- Combine with sequel filter via intersection (both must pass)
- Match existing UI patterns in `SettingsPanel.tsx` and `sequels.ts`
