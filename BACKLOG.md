# Shelf Spin — Backlog

Track ideas, bugs, and improvements here. Move items to **Done** when shipped.

---

## Bugs & reliability

| # | Item | Notes |
|---|------|-------|
| B1 | Same book can be picked twice in a row | No exclusion of last pick |
| B3 | Goodreads RSS can be slow or flaky | Retries on 429/503 for book pages; RSS still single-attempt |
| B4 | Empty shelf shows spin button disabled with no clear message | UX gap when shelf is empty |
| B5 | `npm audit` reports vulnerabilities | Review after next dependency bump |

---

## UX & polish

| # | Item | Notes |
|---|------|-------|
| U3 | “How to find your ID” helper on setup screen | Link to Goodreads privacy settings |
| U5 | Haptic / sound on spin finish (mobile) | Optional, fun |
| U6 | Share result (“I’m reading X next!”) | Copy link or native share API |
| U7 | Dark mode | Match system preference |
| U8 | PWA / Add to Home Screen | Feels more app-like on phone |
| U9 | Genre enrichment for full shelf in one visit | Currently ~20 book pages per API request |

---

## Features

| # | Item | Notes |
|---|------|-------|
| F1 | **Exclude last N picks** | Avoid immediate repeats |
| F10 | **Recommendations engine** | Suggest books not on shortlist |
| F3 | **Weighted random** | Prefer shorter books, older additions, etc. |
| F4 | **“Commit to this book”** | Mark as Currently Reading on Goodreads (needs auth — blocked) |
| F5 | **Reading streak / history** | Log past spins locally |
| F7 | **Hardcover.app support** | Real API; alternative to Goodreads |
| F8 | **CSV import fallback** | For private profiles |

---

## Infrastructure & deploy

| # | Item | Notes |
|---|------|-------|
| I4 | CI: lint + build on push | GitHub Actions or Vercel checks |
| I5 | Custom domain | Optional vanity URL |
| I6 | Error monitoring | Sentry or Vercel analytics |
| I7 | Persist TanStack Query cache | Faster reload without refetch flash |

---

## Technical debt

| # | Item | Notes |
|---|------|-------|
| T2 | Split `BookPicker` into smaller components | Setup form, result card, spin button |
| T4 | Document Goodreads public-profile requirement in-app | Not just README |
| T5 | Remove unused `GOODREADS_USER_ID` env fallback | Or document when to use it |

---

## Done

| # | Item | Shipped |
|---|------|---------|
| — | Public profile RSS fetch + pagination | ✓ |
| — | First-visit ID entry + saved profiles | ✓ |
| — | Spin animation + stable cover layout | ✓ |
| — | Production deploy (shelf-spin.vercel.app) | ✓ |
| — | Settings panel (shelf, skip sequels) | ✓ |
| — | Genre filter (`002-genre-filter`) | ✓ |
| — | Goodreads rate limiting + book page enrichment | ✓ |
| — | Upstash Redis metadata cache | ✓ |
| — | TanStack Query client cache | ✓ |
| — | ShelfLoader + cached shelf (no flash on refetch) | ✓ |
| — | Cover placeholders + broken-image fallback | ✓ |
| — | Series badge overlay on covers | ✓ |
| B2 | RSS shelf pagination | ✓ |
| B6 | Blank covers during spin | ✓ |
| F2 | Multiple / custom shelves | ✓ |
| F6 | Filter by genre | ✓ |
| F9 | Skip sequels on shelf | ✓ |
| U1 | `next/image` for covers | ✓ |
| U2 | Profile display name | ✓ |
| U4 | Loading state (ShelfLoader) | ✓ |
| T1 | Unit tests for lib modules | ✓ (ongoing) |
| T3 | Client-side query cache | ✓ |

---

## Priority suggestions (next up)

1. **F1** — Don’t pick the same book twice in a row
2. **U3** — Help text on setup (onboarding)
3. **B4** — Clear empty-shelf message
4. **U9** — Background genre backfill for large shelves

_Add new rows anytime._
