export function extractUserId(input: string): string | null {
  const trimmed = input.trim();

  const profileMatch = trimmed.match(/goodreads\.com\/user\/show\/(\d+)/i);
  if (profileMatch) return profileMatch[1];

  if (/^\d+$/.test(trimmed)) return trimmed;

  return null;
}

export const USER_ID_STORAGE_KEY = "shelf-spin-user-id";
export const FILTER_SEQUELS_STORAGE_KEY = "shelf-spin-filter-sequels";
