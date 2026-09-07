# Requirements Checklist: Stargaze

**Feature**: 003-stargaze | **Spec**: [spec.md](../spec.md)

Use before implementation sign-off.

## Mode & theme

- [ ] Top-level mode switcher (Shelf Spin | Stargaze) visible when connected
- [ ] Mode persists in `shelf-spin-mode` localStorage
- [ ] Stargaze applies night-sky CSS tokens via `data-mode="stargaze"`
- [ ] Shelf Spin theme and behaviour unchanged when switching back
- [ ] No theme flash on reload (or acceptable inline script mitigation)

## Discovery core

- [ ] `GET /api/discover` implemented per contract
- [ ] Taste profile built from configurable taste shelves (default read + currently-reading)
- [ ] Open Library search for subjects and authors
- [ ] Exclusion of all books on user's Goodreads shelves (#ALL# or fallback)
- [ ] Scoring with human-readable `reasons[]`
- [ ] Goodreads search URL on every recommendation

## Stargaze UI

- [ ] Starfield / stargazing loader (distinct from ShelfLoader)
- [ ] Constellation list (ranked browse, up to 20)
- [ ] Wish on a star weighted reveal reusing BookCard / cover frame
- [ ] Stargaze settings panel (taste shelves, manual constellations, refresh)
- [ ] Cold start flow when taste books &lt; 5

## Persistence & dismiss

- [ ] `shelf-spin-stargaze-settings` separate from AppSettings
- [ ] Fade this star dismisses and persists across reload
- [ ] Dismissed ids excluded from recommendations

## Quality

- [ ] Unit tests: tasteProfile, discoverScore, discoverDedup, pickWeightedBook
- [ ] Playwright: mode switch, mocked discover, wish flow, cold start prompt
- [ ] README updated with Stargaze mode description and `test:e2e` note if new specs added
- [ ] Discover cold &lt;15s / cached &lt;5s on typical profile (manual QA)

## Out of scope verification

- [ ] No Goodreads OAuth or shelf write actions added
- [ ] No collaborative / multi-user recommendation logic
- [ ] Shelf Spin settings do not include Stargaze-only controls
