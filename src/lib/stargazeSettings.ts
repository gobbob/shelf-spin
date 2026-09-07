export const STARGAZE_SETTINGS_KEY = "shelf-spin-stargaze-settings";

export const DEFAULT_TASTE_SHELVES = ["read", "currently-reading"] as const;

const DISMISS_CAP = 500;

export interface StargazeSettings {
  tasteShelves: string[];
  manualConstellations: string[];
  dismissedBookIds: string[];
  dismissedAuthors: string[];
}

export const DEFAULT_STARGAZE_SETTINGS: StargazeSettings = {
  tasteShelves: [...DEFAULT_TASTE_SHELVES],
  manualConstellations: [],
  dismissedBookIds: [],
  dismissedAuthors: [],
};

export function loadStargazeSettings(): StargazeSettings {
  if (typeof window === "undefined") return DEFAULT_STARGAZE_SETTINGS;
  try {
    const raw = localStorage.getItem(STARGAZE_SETTINGS_KEY);
    if (!raw) return DEFAULT_STARGAZE_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<StargazeSettings>;
    return {
      tasteShelves: Array.isArray(parsed.tasteShelves)
        ? parsed.tasteShelves.filter((s): s is string => typeof s === "string")
        : DEFAULT_STARGAZE_SETTINGS.tasteShelves,
      manualConstellations: Array.isArray(parsed.manualConstellations)
        ? parsed.manualConstellations.filter(
            (s): s is string => typeof s === "string"
          )
        : DEFAULT_STARGAZE_SETTINGS.manualConstellations,
      dismissedBookIds: Array.isArray(parsed.dismissedBookIds)
        ? parsed.dismissedBookIds.filter((s): s is string => typeof s === "string")
        : DEFAULT_STARGAZE_SETTINGS.dismissedBookIds,
      dismissedAuthors: Array.isArray(parsed.dismissedAuthors)
        ? parsed.dismissedAuthors.filter(
            (s): s is string => typeof s === "string"
          )
        : DEFAULT_STARGAZE_SETTINGS.dismissedAuthors,
    };
  } catch {
    return DEFAULT_STARGAZE_SETTINGS;
  }
}

export function saveStargazeSettings(settings: StargazeSettings): void {
  try {
    localStorage.setItem(STARGAZE_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function dismissBook(
  settings: StargazeSettings,
  bookId: string
): StargazeSettings {
  if (settings.dismissedBookIds.includes(bookId)) return settings;
  const dismissedBookIds = [...settings.dismissedBookIds, bookId];
  while (dismissedBookIds.length > DISMISS_CAP) {
    dismissedBookIds.shift();
  }
  return { ...settings, dismissedBookIds };
}
