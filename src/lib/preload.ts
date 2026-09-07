import type { Book } from "./types";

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
