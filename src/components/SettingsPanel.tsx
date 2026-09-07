import {
  type AppSettings,
  SHELF_OPTIONS,
  type ShelfId,
  shelfLabel,
} from "@/lib/settings";
import { countFilteredSequels } from "@/lib/sequels";
import type { Book } from "@/lib/types";

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
  books: Book[];
  customShelf: string;
  onCustomShelfChange: (value: string) => void;
}

export default function SettingsPanel({
  open,
  onClose,
  settings,
  onChange,
  books,
  customShelf,
  onCustomShelfChange,
}: SettingsPanelProps) {
  if (!open) return null;

  const hiddenSequels = settings.skipSequels ? countFilteredSequels(books) : 0;
  const isCustomShelf = !SHELF_OPTIONS.some((o) => o.value === settings.shelf);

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

          <p className="rounded-xl bg-background px-4 py-3 text-xs text-muted">
            Currently loading: <strong>{shelfLabel(settings.shelf)}</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
