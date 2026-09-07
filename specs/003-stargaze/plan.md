# Implementation Plan: Stargaze discover mode

**Branch**: `003-stargaze` | **Date**: 2026-09-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-stargaze/spec.md`

## Summary

Add **Stargaze** as a second top-level app mode with a night-sky theme. Infer taste from read/currently-reading shelves, search Open Library for new books, exclude anything already on the user's Goodreads shelves, score/rank results, and present them as a **constellation list** plus **Wish on a star** weighted reveal. Reuse `BookCard`, cover frame, and spin animation patterns; add mode switcher, Stargaze settings, and `/api/discover`.

## Technical Context

**Language/Version**: TypeScript 5.8, Node 22+  
**Primary Dependencies**: Next.js 15 App Router, React 19, TanStack Query, Tailwind CSS 4  
**Storage**: Browser `localStorage` (mode + Stargaze settings); optional Upstash Redis (discover cache + existing book metadata)  
**Testing**: `tsx --test` for lib; Playwright for Stargaze UI with mocked `/api/discover`  
**Target Platform**: Web (Vercel)  
**Project Type**: Single Next.js app  
**Performance Goals**: Discover &lt;15s cold, &lt;5s cached; mode theme swap without layout shift  
**Constraints**: No Goodreads OAuth; Open Library only for v1 external catalog; bounded parallel fetches  
**Scale/Scope**: Typical user 50–500 shelf books; 20 recommendations per response

## Constitution Check

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Small, focused changes | ✅ Pass | New mode is isolated; Shelf Spin path untouched |
| II. Public Goodreads only | ✅ Pass | Taste/exclusion from public RSS; OL for discovery |
| III. Logic in `src/lib/` | ✅ Pass | tasteProfile, openLibrary, discoverScore, dedup |
| IV. Useful tests only | ✅ Pass | Scoring/dedup unit tests; e2e for mode + reveal |
| V. Deployable by default | ✅ Pass | No new secrets required (OL is keyless) |

## Project Structure

### Documentation (this feature)

```text
specs/003-stargaze/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api-discover.md
│   └── mode-schema.md
├── checklists/
│   └── requirements.md
└── tasks.md             # Created by /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── globals.css                 # Stargaze theme tokens + starfield
│   ├── layout.tsx                  # data-mode attribute on html/body
│   └── api/discover/route.ts       # NEW
├── components/
│   ├── BookPicker.tsx              # Shelf Spin only (or rename split)
│   ├── StargazeView.tsx            # NEW main Stargaze screen
│   ├── ModeSwitcher.tsx            # NEW header control
│   ├── ConstellationList.tsx       # NEW ranked browse
│   ├── StargazeSettingsPanel.tsx   # NEW discovery settings
│   ├── StarfieldLoader.tsx         # NEW loader variant
│   ├── BookCard.tsx                # Reuse; optional theme prop
│   └── SpinPromptCard.tsx          # Reuse with Stargaze copy slots
└── lib/
    ├── mode.ts                     # AppMode load/save (NEW)
    ├── stargazeSettings.ts         # StargazeSettings (NEW)
    ├── tasteProfile.ts             # buildTasteProfile (NEW)
    ├── openLibrary.ts              # search + normalize (NEW)
    ├── genreSubjectMap.ts          # GR → OL mapping (NEW)
    ├── discoverDedup.ts            # exclude on-shelf (NEW)
    ├── discoverScore.ts            # score + reasons (NEW)
    ├── pickWeightedBook.ts         # weighted reveal (NEW)
    ├── queries.ts                  # discoverQueryKey, fetchDiscover
    └── shelfAggregate.ts           # Reuse for exclusion set

e2e/
└── stargaze.spec.ts                # NEW Playwright tests
```

**Structure Decision**: Extract `StargazeView` rather than bloating `BookPicker`. Shared shell in `page.tsx` or layout chooses view by `mode`. Theme via `data-mode` CSS variables — no duplicate component trees.

## Phased implementation

### Phase 1 — Mode shell + API (P1 stories)

1. `mode.ts`, `ModeSwitcher`, theme tokens in `globals.css`
2. `tasteProfile.ts`, `openLibrary.ts`, `discoverDedup.ts`, `discoverScore.ts`
3. `/api/discover` route
4. `StargazeView` with loader, error, empty cold-start
5. Wish on a star + `BookCard` reveal
6. Unit tests + mocked Playwright

### Phase 2 — Constellation browse + settings (P2 stories)

1. `ConstellationList` ranked cards
2. `StargazeSettingsPanel` (taste shelves, manual constellations)
3. Taste summary header ("Your reading sky: Fantasy, …")
4. Redis discover cache
5. Refresh reading sky control

### Phase 3 — Polish (P3 stories)

1. Dismiss / fade star + persistence
2. `StarfieldLoader` animation
3. Subtle starfield CSS background
4. Google Books fallback (if OL thin results) — optional

## Complexity Tracking

No constitution violations requiring justification.

## Risks

| Risk | Mitigation |
|------|------------|
| Theme flash on load | Read `shelf-spin-mode` in layout script or inline before hydration |
| OL search quality | Mapping table + author queries; manual constellations |
| Slow cold discover | Parallel queries, Redis cache, progressive UI (show taste summary first) |
| False dedup negatives | Conservative exclude; show Goodreads search not direct add |
