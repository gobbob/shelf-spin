export function formatSlugAsName(slug?: string): string | null {
  if (!slug) return null;
  return slug
    .split("-")
    .filter(Boolean)
    .map(
      (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join(" ");
}

export function parseProfileInput(
  input: string
): { userId: string; name: string } | null {
  const trimmed = input.trim();

  const profileMatch = trimmed.match(
    /goodreads\.com\/user\/show\/(\d+)(?:-([^/?#\s]+))?/i
  );
  if (profileMatch) {
    const userId = profileMatch[1];
    const name = formatSlugAsName(profileMatch[2]) ?? `User ${userId}`;
    return { userId, name };
  }

  if (/^\d+$/.test(trimmed)) {
    return { userId: trimmed, name: `User ${trimmed}` };
  }

  return null;
}

export function extractUserId(input: string): string | null {
  return parseProfileInput(input)?.userId ?? null;
}

export const USER_ID_STORAGE_KEY = "shelf-spin-user-id";
export const FILTER_SEQUELS_STORAGE_KEY = "shelf-spin-filter-sequels";
