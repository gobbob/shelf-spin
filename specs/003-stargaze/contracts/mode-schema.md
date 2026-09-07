# Contract: App mode & Stargaze settings (localStorage)

**Feature**: 003-stargaze

## `shelf-spin-mode`

| Value | UI label | Theme |
|-------|----------|-------|
| `shelf-spin` | Shelf Spin | Warm shelf (default `:root` tokens) |
| `stargaze` | Stargaze | Night sky (`data-mode="stargaze"` tokens) |

**Default**: `shelf-spin`  
**Write**: On mode switcher change  
**Read**: App layout boot (before paint if possible to avoid theme flash)

## `shelf-spin-stargaze-settings`

JSON object:

```json
{
  "tasteShelves": ["read", "currently-reading"],
  "manualConstellations": ["fantasy", "space_opera"],
  "dismissedBookIds": ["openlibrary:OL123W"],
  "dismissedAuthors": []
}
```

### Field rules

| Field | Migration default |
|-------|-------------------|
| `tasteShelves` | `["read", "currently-reading"]` |
| `manualConstellations` | `[]` |
| `dismissedBookIds` | `[]` |
| `dismissedAuthors` | `[]` |

Invalid JSON → full defaults. Unknown fields ignored.

## `shelf-spin-settings` (unchanged)

Shelf Spin `AppSettings` is **not** modified by Stargaze mode:

- `shelf`, `skipSequels`, `filterGenres`, `selectedGenres`, `consumedShelves`, `useAllShelfFeed` remain Shelf Spin only.

## Mode switcher UI contract

- Placement: app header, visible when user is connected (has `userId`).
- Control: segmented control or two tabs — **Shelf Spin** | **Stargaze**.
- Keyboard: arrow keys switch segment; `aria-pressed` on active mode.
- Mobile: full-width segmented control below title.

## Stargaze settings panel (separate from Shelf Spin settings)

Shown only in Stargaze mode (slide-over or collapsible panel, same pattern as `SettingsPanel`):

| Control | Maps to |
|---------|---------|
| Taste shelves (comma-separated) | `tasteShelves` |
| Your constellations (genre chips) | `manualConstellations` |
| Faded stars (count + clear all) | `dismissedBookIds` |
| Refresh reading sky | `fresh=true` discover refetch |

No shelf picker, no sequel toggle, no genre filter for spin pool.

## Copy deck (Stargaze)

| Shelf Spin | Stargaze |
|------------|----------|
| Spin the Shelf | Wish on a star |
| Press the button to spin! | Point the telescope at your reading sky |
| books on Want to Read | stars in your constellation |
| Refresh shelf | Refresh reading sky |
| Settings | Chart settings |
| (loader) ShelfLoader | StarfieldLoader |
