---
description: "Task list for Stargaze discover mode implementation"
---

# Tasks: Stargaze — discover mode

**Input**: Design documents from `/specs/003-stargaze/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Included — spec NFR-004 requires unit tests (taste profile, dedup, scoring) and Playwright tests with mocked `/api/discover`.

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label (US1–US5)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Shared types and module scaffolding for Stargaze

- [x] T001 Add `DiscoverBook`, `DiscoverResponse`, and `TasteSummary` types in `src/lib/types.ts` per `specs/003-stargaze/data-model.md`
- [x] T002 [P] Create `AppMode` load/save helpers in `src/lib/mode.ts` (`shelf-spin-mode` localStorage key)
- [x] T003 [P] Create `StargazeSettings` types, defaults, and persistence in `src/lib/stargazeSettings.ts`
- [x] T004 [P] Create Goodreads-genre → Open Library subject mapping in `src/lib/genreSubjectMap.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Theme infrastructure and discovery library core — MUST complete before user stories

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T005 Add Stargaze night-sky CSS variable overrides and `data-mode="stargaze"` selectors in `src/app/globals.css`
- [x] T006 Add inline mode bootstrap in `src/app/layout.tsx` to set `data-mode` on `<html>` before paint (prevent theme flash)
- [x] T007 [P] Implement `buildTasteProfile()` in `src/lib/tasteProfile.ts` from taste-shelf books
- [x] T008 [P] Implement Open Library search and `DiscoverBook` normalization in `src/lib/openLibrary.ts`
- [x] T009 [P] Implement `dedupeEditions()` and `excludeOnShelf()` in `src/lib/discoverDedup.ts` reusing `src/lib/shelfAggregate.ts` for exclusion set
- [x] T010 [P] Implement scoring and `reasons[]` generation in `src/lib/discoverScore.ts`
- [x] T011 [P] Implement weighted random pick in `src/lib/pickWeightedBook.ts` (`score^2 + epsilon`)
- [x] T012 Add `discoverQueryKey()` and `fetchDiscover()` to `src/lib/queries.ts` per `specs/003-stargaze/contracts/api-discover.md`

**Checkpoint**: Discovery pipeline testable in isolation; mode/theme primitives ready

---

## Phase 3: User Story 1 — Switch to Stargaze and get a recommendation (Priority: P1) 🎯 MVP

**Goal**: User switches to Stargaze mode, sees night theme, taps **Wish on a star**, and gets a weighted recommendation with reasons and Goodreads search link — not on any of their shelves.

**Independent Test**: Connect profile with ≥10 read books → switch to Stargaze → wish → result shows cover, title, author, ≥1 reason, Goodreads link; book absent from `#ALL#` shelf set.

### Tests for User Story 1

- [x] T013 [P] [US1] Add unit tests for `buildTasteProfile()` in `src/lib/tasteProfile.test.ts`
- [x] T014 [P] [US1] Add unit tests for dedup and on-shelf exclusion in `src/lib/discoverDedup.test.ts`
- [x] T015 [P] [US1] Add unit tests for scoring and reasons in `src/lib/discoverScore.test.ts`
- [x] T016 [P] [US1] Add unit tests for weighted pick distribution in `src/lib/pickWeightedBook.test.ts`

### Implementation for User Story 1

- [x] T017 [US1] Implement `GET /api/discover` in `src/app/api/discover/route.ts` (taste → OL search → dedup → score → rank; `maxDuration` 30)
- [x] T018 [P] [US1] Create segmented mode switcher in `src/components/ModeSwitcher.tsx` per `specs/003-stargaze/contracts/mode-schema.md`
- [x] T019 [US1] Create `src/components/StargazeView.tsx` with TanStack Query discover fetch, error/retry, and basic loading state
- [x] T020 [US1] Wire mode-based view routing in `src/app/page.tsx` (Shelf Spin → `BookPicker`, Stargaze → `StargazeView`; show `ModeSwitcher` when connected)
- [x] T021 [US1] Implement **Wish on a star** CTA and weighted reveal in `src/components/StargazeView.tsx` reusing `src/components/BookCard.tsx` and cover frame
- [x] T022 [US1] Display recommendation `reasons[]` and `goodreadsSearchUrl` in `src/components/StargazeView.tsx`
- [x] T023 [P] [US1] Add `mockDiscoverApi()` fixture helpers in `e2e/helpers.ts`
- [x] T024 [US1] Create `e2e/stargaze.spec.ts` — mode switch to night theme, mocked discover, wish flow, reasons visible

**Checkpoint**: MVP — Stargaze mode delivers one recommendation with explanation; Shelf Spin still works

---

## Phase 4: User Story 2 — Browse a constellation of picks (Priority: P2)

**Goal**: User sees ranked list of up to 20 recommendations and can select a card to feature it without wishing first.

**Independent Test**: Load Stargaze with mocked discover → constellation list shows title, author, thumbnail, top reason → tap card → featured reveal updates.

### Implementation for User Story 2

- [x] T025 [P] [US2] Create stargazing-themed loader in `src/components/StarfieldLoader.tsx` (replace generic loading in Stargaze path)
- [x] T026 [P] [US2] Create ranked browse list in `src/components/ConstellationList.tsx` (cover thumbnail, title, author, top reason, score order)
- [x] T027 [US2] Integrate `ConstellationList` into `src/components/StargazeView.tsx` with card-click → featured reveal
- [x] T028 [US2] Add taste summary header ("Your reading sky: …") in `src/components/StargazeView.tsx` from `tasteSummary` response
- [x] T029 [P] [US2] Extend `e2e/stargaze.spec.ts` — constellation list visible without wish; card selection updates featured book; `StarfieldLoader` during fetch

**Checkpoint**: Browse + wish both work; loader is Stargaze-specific

---

## Phase 5: User Story 3 — Thin taste profile and cold start (Priority: P2)

**Goal**: Users with &lt;5 taste-shelf books get onboarding, manual constellation picker, and recommendations from selected subjects.

**Independent Test**: Profile with &lt;5 read books → cold-start prompt → pick Fantasy + Sci-Fi → recommendations load; wish disabled until constellations or taste data exists.

### Tests for User Story 3

- [x] T030 [P] [US3] Add cold-start `manualConstellations` merge tests in `src/lib/tasteProfile.test.ts`

### Implementation for User Story 3

- [x] T031 [P] [US3] Create manual subject/genre chip picker in `src/components/ConstellationPicker.tsx`
- [x] T032 [US3] Add cold-start empty state and **Pick your constellations** flow in `src/components/StargazeView.tsx` when `tasteSummary.bookCount < 5`
- [x] T033 [US3] Create `src/components/StargazeSettingsPanel.tsx` with taste shelves input and constellation chips per `specs/003-stargaze/contracts/mode-schema.md`
- [x] T034 [US3] Wire settings panel open/close and persistence through `src/lib/stargazeSettings.ts` in `src/components/StargazeView.tsx`
- [x] T035 [US3] Update `src/lib/tasteProfile.ts` and `src/app/api/discover/route.ts` to accept `constellations` query param and merge when `bookCount < 5`
- [x] T036 [US3] Disable **Wish on a star** with guidance when zero taste data and no manual constellations in `src/components/StargazeView.tsx`
- [x] T037 [P] [US3] Extend `e2e/stargaze.spec.ts` — cold-start prompt, manual constellation save, recommendations load

**Checkpoint**: New/light readers can use Stargaze without a large Read shelf

---

## Phase 6: User Story 4 — Dismiss and don't show again (Priority: P3)

**Goal**: User can fade unwanted recommendations; dismissed books stay gone after reload.

**Independent Test**: Fade a star → disappears from list → reload → same book not in constellation or wish pool.

### Implementation for User Story 4

- [x] T038 [US4] Add **Fade this star** action to featured reveal in `src/components/StargazeView.tsx` and list rows in `src/components/ConstellationList.tsx`
- [x] T039 [US4] Implement `dismissedBookIds` append and FIFO cap (500) in `src/lib/stargazeSettings.ts`
- [x] T040 [US4] Pass `dismissed` ids from client in `src/lib/queries.ts` and filter in `src/app/api/discover/route.ts` (or client-side pre-display filter)
- [x] T041 [P] [US4] Extend `e2e/stargaze.spec.ts` — dismiss book, reload, confirm absent from recommendations

**Checkpoint**: Dismissals persist locally and affect future picks

---

## Phase 7: User Story 5 — Mode persists; themes don't leak (Priority: P3)

**Goal**: Last-used mode and theme restore on return; Shelf Spin settings and behaviour untouched by Stargaze.

**Independent Test**: Use Stargaze → reload → still Stargaze + dark theme → switch to Shelf Spin → warm theme, same shelf/sequel settings as before.

### Implementation for User Story 5

- [x] T042 [US5] Ensure `src/components/BookPicker.tsx` mounts only in `shelf-spin` mode with no Stargaze settings leakage
- [x] T043 [US5] Persist mode on switch in `src/components/ModeSwitcher.tsx` via `src/lib/mode.ts` and restore on app boot in `src/app/page.tsx`
- [x] T044 [P] [US5] Extend `e2e/stargaze.spec.ts` — mode persistence across reload; Shelf Spin settings unchanged after mode round-trip

**Checkpoint**: Two modes coexist without cross-contamination

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Performance, cache, docs, and visual polish

- [x] T045 [P] Implement Redis discover response cache in `src/lib/discoverCache.ts` and wire in `src/app/api/discover/route.ts` (24h TTL, `fresh=true` bypass)
- [x] T046 [P] Add subtle CSS starfield background animation for `data-mode="stargaze"` in `src/app/globals.css`
- [x] T047 [P] Add **Refresh reading sky** control in `src/components/StargazeSettingsPanel.tsx` (`fresh=true` discover refetch)
- [x] T048 Update `README.md` with Stargaze mode description, theme overview, and `npm run test:e2e -- e2e/stargaze.spec.ts`
- [x] T049 Run manual validation per `specs/003-stargaze/quickstart.md` and tick `specs/003-stargaze/checklists/requirements.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 — **blocks all user stories**
- **US1 (Phase 3)**: Depends on Phase 2 — **MVP**
- **US2 (Phase 4)**: Depends on US1 (`StargazeView` shell exists)
- **US3 (Phase 5)**: Depends on US1 (discover API); can parallel with US2 after US1
- **US4 (Phase 6)**: Depends on US2 (`ConstellationList` rows) or US1 minimum
- **US5 (Phase 7)**: Partially in Phase 1–3; explicit validation after US1
- **Polish (Phase 8)**: After desired user stories complete

### User Story Dependencies

| Story | Depends on | Can start after |
|-------|------------|-----------------|
| US1 (P1) | Foundational | Phase 2 complete |
| US2 (P2) | US1 shell | T019–T020 |
| US3 (P2) | US1 API | T017; parallel with US2 |
| US4 (P3) | US1 + list UI | T026–T027 or T021 |
| US5 (P3) | US1 mode wiring | T018–T020 |

### Parallel Opportunities

**Phase 1** (all [P]): T002, T003, T004 in parallel after T001

**Phase 2** (all [P] after T005–T006): T007–T011 in parallel, then T012

**US1 tests** (all [P]): T013–T016 in parallel before or alongside T017

**US1 UI** (partial [P]): T018 parallel with T017; T023 parallel with T024

**US2**: T025, T026 parallel; then T027–T028

**US3**: T031 parallel with T030; T037 parallel-ready after T032–T036

**Polish** (all [P]): T045, T046, T047 in parallel

### Parallel Example: User Story 1

```bash
# Library tests in parallel:
npm test -- src/lib/tasteProfile.test.ts src/lib/discoverDedup.test.ts src/lib/discoverScore.test.ts src/lib/pickWeightedBook.test.ts

# After T017 API lands, in parallel:
# - T018 ModeSwitcher.tsx
# - T023 e2e/helpers.ts discover mocks
```

### Parallel Example: User Stories 2 + 3

After US1 checkpoint, two developers can split:
- Dev A: US2 (T025–T029) — constellation list + loader
- Dev B: US3 (T030–T037) — cold start + settings panel

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001–T004)
2. Complete Phase 2: Foundational (T005–T012)
3. Complete Phase 3: User Story 1 (T013–T024)
4. **STOP and VALIDATE**: `npm test` + `npm run test:e2e -- e2e/stargaze.spec.ts`
5. Deploy/demo Stargaze MVP

### Incremental Delivery

1. Setup + Foundational → discovery pipeline ready
2. US1 → weighted wish reveal → **MVP deploy**
3. US2 → constellation browse + starfield loader
4. US3 → cold start for light profiles
5. US4 → dismiss / fade star
6. US5 → persistence hardening (if not already satisfied)
7. Polish → Redis cache, starfield CSS, README

### Suggested MVP Scope

**Phases 1–3 only** (24 tasks: T001–T024) — mode switch, night theme, `/api/discover`, wish on a star with reasons. Constellation list and cold start ship in the next increment.

---

## Notes

- Reuse `BookCard`, `SpinPromptCard` (Stargaze copy props), and cover frame — do not fork shelf spin components
- `BookPicker.tsx` stays Shelf Spin only; no Stargaze controls in `src/lib/settings.ts`
- Open Library requires no API key; bound parallel queries per `specs/003-stargaze/research.md`
- Constitution: logic in `src/lib/`, thin components, useful tests only
- Commit only when user requests

---

## Task Summary

| Phase | Tasks | IDs |
|-------|-------|-----|
| Setup | 4 | T001–T004 |
| Foundational | 8 | T005–T012 |
| US1 (P1) MVP | 12 | T013–T024 |
| US2 (P2) | 5 | T025–T029 |
| US3 (P2) | 8 | T030–T037 |
| US4 (P3) | 4 | T038–T041 |
| US5 (P3) | 3 | T042–T044 |
| Polish | 5 | T045–T049 |
| **Total** | **49** | |

| User Story | Task count | Task IDs |
|------------|------------|----------|
| US1 | 12 | T013–T024 |
| US2 | 5 | T025–T029 |
| US3 | 8 | T030–T037 |
| US4 | 4 | T038–T041 |
| US5 | 3 | T042–T044 |

**Format validation**: All 49 tasks use `- [ ]`, sequential ID, file paths, and [Story] labels on user-story phases.
