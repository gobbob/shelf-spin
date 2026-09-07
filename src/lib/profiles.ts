export interface SavedProfile {
  userId: string;
  name: string;
  lastUsed: number;
}

export const PROFILES_STORAGE_KEY = "shelf-spin-profiles";

export function loadProfiles(): SavedProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (entry): entry is SavedProfile =>
          typeof entry === "object" &&
          entry !== null &&
          typeof (entry as SavedProfile).userId === "string" &&
          typeof (entry as SavedProfile).name === "string" &&
          typeof (entry as SavedProfile).lastUsed === "number"
      )
      .sort((a, b) => b.lastUsed - a.lastUsed);
  } catch {
    return [];
  }
}

export function saveProfile(userId: string, name: string): SavedProfile[] {
  const rest = loadProfiles().filter((profile) => profile.userId !== userId);
  const updated: SavedProfile[] = [
    { userId, name, lastUsed: Date.now() },
    ...rest,
  ];
  localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function clearProfiles(): void {
  localStorage.removeItem(PROFILES_STORAGE_KEY);
}

export function profileName(
  profiles: SavedProfile[],
  userId: string
): string | null {
  return profiles.find((profile) => profile.userId === userId)?.name ?? null;
}
