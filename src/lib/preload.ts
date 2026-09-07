import type { Book } from "./types";

export interface CoverSize {
  width: number;
  height: number;
}

export const DEFAULT_COVER_BOX: CoverSize = { width: 160, height: 224 };
export const COVER_MAX_WIDTH = 240;
export const COVER_MAX_HEIGHT = 360;

export function aggregateCoverSpace(sizes: CoverSize[]): CoverSize | null {
  if (sizes.length === 0) return null;

  let width = 0;
  let height = 0;
  for (const size of sizes) {
    width = Math.max(width, size.width);
    height = Math.max(height, size.height);
  }

  return { width, height };
}

export function constrainCoverSpace(
  space: CoverSize,
  maxWidth = COVER_MAX_WIDTH,
  maxHeight = COVER_MAX_HEIGHT
): CoverSize {
  const scale = Math.min(1, maxWidth / space.width, maxHeight / space.height);
  return {
    width: Math.round(space.width * scale),
    height: Math.round(space.height * scale),
  };
}

function loadCoverImage(url: string): Promise<CoverSize | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function measureBooksCoverSpace(
  books: Book[],
  maxWidth = COVER_MAX_WIDTH,
  maxHeight = COVER_MAX_HEIGHT
): Promise<CoverSize | null> {
  const sizes: CoverSize[] = [];

  await Promise.all(
    books.map(async (book) => {
      if (!book.coverUrl) return;
      const size = await loadCoverImage(book.coverUrl);
      if (size) sizes.push(size);
    })
  );

  const aggregated = aggregateCoverSpace(sizes);
  if (!aggregated) return null;
  return constrainCoverSpace(aggregated, maxWidth, maxHeight);
}

export function preloadCoverImages(books: Book[]): Promise<void> {
  const urls = books
    .map((book) => book.coverUrl)
    .filter((url): url is string => Boolean(url));

  if (urls.length === 0) return Promise.resolve();

  return Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = url;
        })
    )
  ).then(() => undefined);
}
