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

const MINOR_TITLE_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "but",
  "in",
  "on",
  "at",
  "to",
  "for",
  "of",
  "by",
]);

export function isYearShelf(shelf: string): boolean {
  return /^\d{4}$/.test(shelf.trim());
}

function titleCaseShelfWord(word: string, index: number): string {
  if (/^\d{4}$/.test(word)) return word;
  const lower = word.toLowerCase();
  if (index > 0 && MINOR_TITLE_WORDS.has(lower)) return lower;
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** Turn Goodreads shelf slugs into readable labels. */
export function formatShelfSlug(slug: string): string {
  const trimmed = slug.trim();
  if (!trimmed) return trimmed;
  return trimmed
    .split(/[-_]+/)
    .filter(Boolean)
    .map(titleCaseShelfWord)
    .join(" ");
}

export function shelfLabel(shelf: ShelfId): string {
  const known = SHELF_OPTIONS.find((o) => o.value === shelf);
  return known?.label ?? formatShelfSlug(shelf);
}

export const STANDARD_SHELVES = SHELF_OPTIONS.map((o) => o.value);

/** Standard + selected shelves first; year/custom shelves behind "show more". */
export function partitionShelfChoices(
  shelves: string[],
  selected: string[] = []
): { primary: string[]; extra: string[] } {
  const selectedSet = new Set(selected.map((s) => s.trim()).filter(Boolean));
  const standardSet = new Set(STANDARD_SHELVES);
  const primary: string[] = [];
  const extra: string[] = [];

  for (const shelf of shelves) {
    const trimmed = shelf.trim();
    if (!trimmed) continue;
    if (standardSet.has(trimmed) || selectedSet.has(trimmed)) {
      primary.push(trimmed);
    } else {
      extra.push(trimmed);
    }
  }

  const byLabel = (a: string, b: string) =>
    shelfLabel(a).localeCompare(shelfLabel(b));

  return {
    primary: primary.sort(byLabel),
    extra: extra.sort(byLabel),
  };
}

/** Shelf names for multiselect: defaults + discovered + any saved selections. */
export function mergeShelfChoices(
  discovered: string[],
  selected: string[] = []
): string[] {
  const names = new Set<string>();
  for (const { value } of SHELF_OPTIONS) names.add(value);
  for (const shelf of discovered) {
    if (shelf.trim()) names.add(shelf.trim());
  }
  for (const shelf of selected) {
    if (shelf.trim()) names.add(shelf.trim());
  }
  return Array.from(names).sort((a, b) =>
    shelfLabel(a).localeCompare(shelfLabel(b))
  );
}
