import {
  type AppSettings,
  SHELF_OPTIONS,
  type ShelfId,
  shelfLabel,
} from "@/lib/settings";
import { shelfGenres } from "@/lib/genres";
import { countFilteredSequels } from "@/lib/sequels";
import { formatSeriesGap, type SeriesGap } from "@/lib/seriesGaps";
import type { ShelfAggregateSource } from "@/lib/shelfAggregate";
import type { Book } from "@/lib/types";

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
  books: Book[];
  genresLoading: boolean;
  seriesGaps: SeriesGap[];
  seriesGapsSource?: ShelfAggregateSource;
  discoveredShelves: string[];
  customShelf: string;
  onCustomShelfChange: (value: string) => void;
}

export default function SettingsPanel({
  open,
  onClose,
  settings,
  onChange,
  books,
  genresLoading,
  seriesGaps,
  seriesGapsSource,
  discoveredShelves,
  customShelf,
  onCustomShelfChange,
}: SettingsPanelProps) {
  if (!open) return null;

  const hiddenSequels = settings.skipSequels ? countFilteredSequels(books) : 0;
  const isCustomShelf = !SHELF_OPTIONS.some((o) => o.value === settings.shelf);
  const genres = shelfGenres(books);

  const toggleGenre = (genre: string) => {
    const selected = settings.selectedGenres.includes(genre)
      ? settings.selectedGenres.filter((g) => g !== genre)
      : [...settings.selectedGenres, genre];
    onChange({ ...settings, selectedGenres: selected });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-muted hover:text-foreground"
          >
            Done
          </button>
        </div>

        <div className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium">Shelf</span>
            <select
              value={isCustomShelf ? "custom" : settings.shelf}
              onChange={(e) => {
                const value = e.target.value as ShelfId | "custom";
                if (value === "custom") {
                  onChange({
                    ...settings,
                    shelf: customShelf.trim() || "to-read",
                  });
                } else {
                  onChange({ ...settings, shelf: value });
                }
              }}
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent"
            >
              {SHELF_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
              <option value="custom">Custom shelf…</option>
            </select>
          </label>

          {(isCustomShelf ||
            !SHELF_OPTIONS.some((o) => o.value === settings.shelf)) && (
            <label className="block">
              <span className="mb-2 block text-sm font-medium">
                Custom shelf name
              </span>
              <input
                type="text"
                value={customShelf}
                onChange={(e) => onCustomShelfChange(e.target.value)}
                onBlur={() => {
                  if (customShelf.trim()) {
                    onChange({ ...settings, shelf: customShelf.trim() });
                  }
                }}
                placeholder="e.g. favorites, audiobooks"
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent"
              />
              <p className="mt-1 text-xs text-muted">
                Use the exact shelf name from Goodreads (lowercase, hyphens).
              </p>
            </label>
          )}

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border px-4 py-3 text-sm">
            <input
              type="checkbox"
              checked={settings.skipSequels}
              onChange={(e) =>
                onChange({ ...settings, skipSequels: e.target.checked })
              }
              className="mt-0.5 size-4 accent-accent"
            />
            <span>
              <span className="font-medium">Skip sequels on this shelf</span>
              <span className="mt-1 block text-muted">
                Hides later books in a series when an earlier volume is also
                listed. Uses Goodreads series metadata.
                {settings.skipSequels && hiddenSequels > 0 && (
                  <> ({hiddenSequels} hidden right now)</>
                )}
              </span>
            </span>
          </label>

          {settings.skipSequels && (
            <div className="space-y-3 rounded-xl border border-border px-4 py-3 text-sm">
              <label className="block">
                <span className="mb-2 block font-medium">
                  Shelves that count as read
                </span>
                <input
                  type="text"
                  value={settings.consumedShelves.join(", ")}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      consumedShelves: e.target.value
                        .split(",")
                        .map((shelf) => shelf.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="read, currently-reading"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
                />
                <span className="mt-1 block text-xs text-muted">
                  Comma-separated Goodreads shelf names used to detect missing
                  volumes before your spin shelf.
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={settings.useAllShelfFeed}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      useAllShelfFeed: e.target.checked,
                    })
                  }
                  className="mt-0.5 size-4 accent-accent"
                />
                <span>
                  <span className="font-medium">Try Goodreads #ALL# feed</span>
                  <span className="mt-1 block text-muted">
                    Fetches every shelf in one RSS pass when Goodreads allows
                    it; falls back to per-shelf feeds.
                  </span>
                </span>
              </label>

              {discoveredShelves.length > 0 && (
                <p className="text-xs text-muted">
                  Shelves seen
                  {seriesGapsSource === "all-feed" ? " (#ALL#)" : ""}:{" "}
                  {discoveredShelves.slice(0, 8).join(", ")}
                  {discoveredShelves.length > 8 ? "…" : ""}
                </p>
              )}

              {seriesGaps.length > 0 && (
                <ul className="space-y-1 border-t border-border pt-3 text-xs text-muted">
                  {seriesGaps.map((gap) => (
                    <li key={`${gap.seriesName}-${gap.nextSpinPosition}`}>
                      {formatSeriesGap(gap)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="rounded-xl border border-border px-4 py-3 text-sm">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={settings.filterGenres}
                onChange={(e) =>
                  onChange({
                    ...settings,
                    filterGenres: e.target.checked,
                  })
                }
                className="mt-0.5 size-4 accent-accent"
                disabled={genresLoading}
              />
              <span>
                <span className="font-medium">Limit spin to selected genres</span>
                <span className="mt-1 block text-muted">
                  Only books tagged with at least one chosen genre can be picked.
                  Fetches genre tags from Goodreads when enabled.
                </span>
              </span>
            </label>

            {settings.filterGenres && genresLoading ? (
              <p className="mt-3 text-xs text-muted">Loading genre metadata…</p>
            ) : settings.filterGenres && genres.length === 0 ? (
              <p className="mt-3 text-xs text-muted">
                Could not load genre metadata. Try refreshing the shelf.
              </p>
            ) : settings.filterGenres ? (
              <div className="mt-3 max-h-40 space-y-2 overflow-y-auto border-t border-border pt-3">
                {genres.map((genre) => (
                  <label
                    key={genre}
                    className="flex cursor-pointer items-center gap-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={settings.selectedGenres.includes(genre)}
                      onChange={() => toggleGenre(genre)}
                      className="size-4 accent-accent"
                    />
                    {genre}
                  </label>
                ))}
              </div>
            ) : null}
          </div>

          <p className="rounded-xl bg-background px-4 py-3 text-xs text-muted">
            Currently loading: <strong>{shelfLabel(settings.shelf)}</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
