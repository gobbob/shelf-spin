import { pickCoverUrl } from "./xml";

const GOODREADS_COVER_SIZE = /^(https?:\/\/(?:[\w-]+\.)?gr-assets\.com\/[^?#]*)\._S([XY])(\d+)_(?=\.[a-z0-9]+(?:[?#]|$))/i;

/** Upgrade Goodreads thumbnails to a bounded rendition for cover preloading. */
export function bestCoverUrl(url: string): string {
  return url.replace(GOODREADS_COVER_SIZE, (match, path, axis, size) => {
    const minimumDisplaySize = axis.toUpperCase() === "X" ? 300 : 475;
    return Number(size) < minimumDisplaySize ? `${path}._SY475_` : match;
  });
}

export function resolveCoverUrl(
  large?: unknown,
  medium?: unknown,
  small?: unknown
): string | undefined {
  const picked = pickCoverUrl(large, medium, small);
  return picked ? bestCoverUrl(picked) : undefined;
}
