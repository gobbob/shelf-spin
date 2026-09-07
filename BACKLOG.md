# Shelf Spin — Backlog

Track ideas, bugs, and improvements here. Move items to **Done** when shipped.

---

## Bugs & reliability

| # | Item | Notes |
|---|------|-------|
| B1 | Same book can be picked twice in a row | No exclusion of last pick |
| B6 | Blank cover boxes during spin animation | ✓ Fixed — placeholder while spinning, preload on load |
| B2 | RSS feed may truncate large shelves | ✓ Fixed — paginates with `&page=N` until <100 results |
| B3 | Goodreads RSS can be slow or flaky | No retry/backoff on fetch failure |
| B4 | Empty shelf shows spin button disabled with no clear message | UX gap when `to-read` is empty |
| B5 | `npm audit` reports 2 vulnerabilities | Review after next dependency bump |

---

## UX & polish

| # | Item | Notes |
|---|------|-------|
| U1 | Use `next/image` for book covers | Fixes ESLint warning; better LCP |
| U2 | Show profile name/avatar after ID entry | Confirm they connected the right account |
| U3 | “How to find your ID” helper on setup screen | Link to Goodreads privacy settings |
| U4 | Loading skeleton instead of plain text | While shelf loads |
| U5 | Haptic / sound on spin finish (mobile) | Optional, fun |
| U6 | Share result (“I’m reading X next!”) | Copy link or native share API |
| U7 | Dark mode | Match system preference |
| U8 | PWA / Add to Home Screen | Feels more app-like on phone |

---

## Features

| # | Item | Notes |
|---|------|-------|
| F1 | **Exclude last N picks** | Avoid immediate repeats |
| F9 | **Skip sequels on shelf** | ✓ Shipped — settings panel, Goodreads series metadata |
| F10 | **Recommendations engine** | Suggest books not on shortlist — plan after core UX |
| F2 | **Pick from multiple shelves** | Currently Reading, Read, custom shelves |
| F3 | **Weighted random** | Prefer shorter books, older additions, etc. |
| F4 | **“Commit to this book”** | Mark as Currently Reading on Goodreads (needs auth — blocked) |
| F5 | **Reading streak / history** | Log past spins locally |
| F6 | **Filter by genre or page count** | If metadata available from RSS |
| F7 | **Hardcover.app support** | Real API; alternative to Goodreads |
| F8 | **CSV import fallback** | For private profiles (removed earlier; revisit if needed) |

---

## Infrastructure & deploy

| # | Item | Notes |
|---|------|-------|
| I1 | Claim Vercel deployment → permanent URL | Temporary deploy expires |
| I2 | `vercel login` + prod deploy under your account | Replace anonymous deployment |
| I3 | Add `.vercel` to `.gitignore` | Build artifacts currently in tree |
| I4 | CI: lint + build on push | GitHub Actions or Vercel checks |
| I5 | Custom domain | e.g. `shelfspin.example.com` |
| I6 | Error monitoring | Sentry or Vercel analytics |

---

## Technical debt

| # | Item | Notes |
|---|------|-------|
| T1 | Add tests for `extractUserId` and RSS parsing | Unit tests with fixture XML |
| T2 | Split `BookPicker` into smaller components | Setup form, result card, spin button |
| T3 | Cache RSS response client-side | Reduce API calls on refresh |
| T4 | Document Goodreads public-profile requirement in-app | Not just README |
| T5 | Remove unused `GOODREADS_USER_ID` env fallback | Or document when to use it |

---

## Done

| # | Item | Shipped |
|---|------|---------|
| — | Public profile RSS fetch | ✓ |
| — | First-visit ID entry + localStorage | ✓ |
| — | Spin animation | ✓ |
| — | Temporary Vercel deploy | ✓ |

---

## Priority suggestions (next up)

1. **I1 / I2** — Claim or redeploy to a permanent Vercel URL
2. **U3** — Help text on setup (wife-friendly onboarding)
3. **F1** — Don’t pick the same book twice in a row
4. **B2** — Investigate RSS shelf size limits

_Add new rows anytime. Renumber or use GitHub Issues if this outgrows a markdown file._
