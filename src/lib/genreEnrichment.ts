import {
  BOOK_FETCH_BATCH_DELAY_MS,
  BOOK_FETCH_CONCURRENCY,
  fetchGoodreadsUrl,
  MAX_BOOK_ENRICH_PER_REQUEST,
  mapInRateLimitedBatches,
} from "./goodreadsFetch";

export async function enrichGenresFromBookPage(
  bookId: string
): Promise<string[]> {
  const response = await fetchGoodreadsUrl(
    `https://www.goodreads.com/book/show/${bookId}`,
    { next: { revalidate: 86400 } }
  );

  if (!response.ok) return [];

  const html = await response.text();
  return parseGenresFromBookPageHtml(html);
}

export function parseGenresFromBookPageHtml(html: string): string[] {
  const block = html.match(/"bookGenres":\[[\s\S]*?\]/)?.[0];
  if (!block) return [];

  const genres: string[] = [];
  const namePattern =
    /"genre":\{"__typename":"Genre","name":"([^"]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = namePattern.exec(block)) !== null) {
    genres.push(match[1]);
  }

  return genres;
}

export async function enrichBooksWithGenres<
  T extends { id: string; genres?: string[] },
>(books: T[]): Promise<T[]> {
  const needsEnrichment = books.filter(
    (book) => !book.genres || book.genres.length === 0
  );

  const toEnrich = needsEnrichment.slice(0, MAX_BOOK_ENRICH_PER_REQUEST);
  const enriched = new Map<string, string[]>();

  await mapInRateLimitedBatches(
    toEnrich,
    BOOK_FETCH_CONCURRENCY,
    BOOK_FETCH_BATCH_DELAY_MS,
    async (book) => {
      const genres = await enrichGenresFromBookPage(book.id);
      if (genres.length > 0) enriched.set(book.id, genres);
    }
  );

  return books.map((book) => {
    const genres = enriched.get(book.id);
    if (!genres) return book;
    return { ...book, genres };
  });
}
