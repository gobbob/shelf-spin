import { pickCoverUrl } from "./xml";

/**
 * Prefer a larger Goodreads cover when only a thumbnail URL is available.
 * Uses _SY475_ when present in RSS large URLs; otherwise strips tiny suffixes.
 */
export function bestCoverUrl(url: string): string {
  if (url.includes("_SY475_") || url.includes("_SX300_")) return url;

  const withoutTiny = url
    .replace(/\._S[XY]\d+_/gi, ".")
    .replace(/\._SX\d+_/gi, ".")
    .replace(/\._SY\d+_/gi, ".");

  return withoutTiny;
}

export function resolveCoverUrl(
  large?: unknown,
  medium?: unknown,
  small?: unknown
): string | undefined {
  const picked = pickCoverUrl(large, medium, small);
  return picked ? bestCoverUrl(picked) : undefined;
}
