# Implementation Plan: Genre filter in settings

**Branch**: `002-genre-filter` | **Date**: 2026-09-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-genre-filter/spec.md`

## Summary

Add optional genre filtering to Settings so spins only draw from books matching selected genres. Goodreads RSS does not expose genres; enrich books from Goodreads book pages (embedded `bookGenres` JSON), extend `AppSettings` and `Book`, filter eligible pool client-side alongside sequel filtering, and surface genre controls in `SettingsPanel`.

## Technical Context

**Language/Version**: TypeScript 5.8, Node 22+  
**Primary Dependencies**: Next.js 15 App Router, React 19, fast-xml-parser, Tailwind CSS 4  
**Storage**: Browser `localStorage` (`shelf-spin-settings`); no server DB  
**Testing**: Node test runner via `tsx --test` (`src/lib/*.test.ts`)  
**Target Platform**: Web (Vercel production, local dev)  
**Project Type**: Single Next.js web app (client UI + `/api/books` route)  
**Performance Goals**: Shelf load remains under ~10s for ~150 books with bounded enrichment; genre UI updates instantly  
**Constraints**: Public Goodreads only (RSS + book page fetch); no OAuth; match existing series enrichment caps (concurrency, timeout, max books)  
**Scale/Scope**: Typical shelf 50–300 books; genre list derived from loaded shelf only

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Small, focused changes | ✅ Pass | Extend existing settings/filter patterns; no unrelated refactors |
| II. Public Goodreads only | ✅ Pass | Genres from public book pages, same as series enrichment |
| III. Logic in `src/lib/` | ✅ Pass | `genres.ts` (filter + shelf genre index), enrichment module, settings types |
| IV. Useful tests only | ✅ Pass | Unit tests for genre filter OR-matching, pruning, empty pool |
| V. Deployable by default | ✅ Pass | No new secrets; Vercel build unchanged |

**Post-design re-check**: ✅ No violations. Complexity Tracking not required.

## Project Structure

### Documentation (this feature)

```text
specs/002-genre-filter/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api-books.md
│   └── settings-schema.md
└── tasks.md             # Created by /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── app/api/books/route.ts      # Optional enrichGenres query param
├── components/
│   ├── BookPicker.tsx          # Compose sequel + genre filters; empty-state copy
│   └── SettingsPanel.tsx       # Genre toggle + multi-select checkboxes
└── lib/
    ├── types.ts                # Book.genres?: string[]
    ├── settings.ts             # filterGenres, selectedGenres; migration
    ├── genres.ts               # filterByGenre, shelfGenres, pruneSelections (NEW)
    ├── genres.test.ts          # Unit tests (NEW)
    ├── genreEnrichment.ts      # Fetch genres from book pages (NEW)
    └── goodreads.ts            # Parse/enrich genres on shelf fetch
```

**Structure Decision**: Single Next.js app; new `genres.ts` mirrors `sequels.ts` separation. Genre enrichment mirrors `seriesEnrichment.ts` (can share fetch utilities later if needed, but keep separate for minimal scope).

## Complexity Tracking

> No constitution violations requiring justification.
