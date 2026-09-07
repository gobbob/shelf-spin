export const SHELF_OPTIONS = [
  { value: "to-read", label: "Want to Read" },
  { value: "currently-reading", label: "Currently Reading" },
  { value: "read", label: "Read" },
] as const;

export type ShelfId = (typeof SHELF_OPTIONS)[number]["value"] | string;

export const DEFAULT_CONSUMED_SHELVES = ["read", "currently-reading"] as const;

export interface AppSettings {
  shelf: ShelfId;
  skipSequels: boolean;
  filterGenres: boolean;
  selectedGenres: string[];
  /** Shelves treated as already read when checking for series gaps. */
  consumedShelves: string[];
  /** Try Goodreads `#ALL#` RSS before fetching shelves individually. */
  useAllShelfFeed: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  shelf: "to-read",
  skipSequels: true,
  filterGenres: false,
  selectedGenres: [],
  consumedShelves: [...DEFAULT_CONSUMED_SHELVES],
  useAllShelfFeed: true,
};

export const SETTINGS_STORAGE_KEY = "shelf-spin-settings";

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      shelf: parsed.shelf ?? DEFAULT_SETTINGS.shelf,
      skipSequels: parsed.skipSequels ?? DEFAULT_SETTINGS.skipSequels,
      filterGenres: parsed.filterGenres ?? DEFAULT_SETTINGS.filterGenres,
      selectedGenres: Array.isArray(parsed.selectedGenres)
        ? parsed.selectedGenres.filter((g): g is string => typeof g === "string")
        : DEFAULT_SETTINGS.selectedGenres,
      consumedShelves: Array.isArray(parsed.consumedShelves)
        ? parsed.consumedShelves.filter((s): s is string => typeof s === "string")
        : DEFAULT_SETTINGS.consumedShelves,
      useAllShelfFeed: parsed.useAllShelfFeed ?? DEFAULT_SETTINGS.useAllShelfFeed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

/** Migrate legacy sequel-filter key into settings. */
export function migrateLegacySettings(): AppSettings {
  const settings = loadSettings();
  const legacy = localStorage.getItem("shelf-spin-filter-sequels");
  if (legacy !== null && !localStorage.getItem(SETTINGS_STORAGE_KEY)) {
    settings.skipSequels = legacy === "true";
    saveSettings(settings);
  }
  return settings;
}

export function shelfLabel(shelf: ShelfId): string {
  const known = SHELF_OPTIONS.find((o) => o.value === shelf);
  return known?.label ?? shelf;
}
