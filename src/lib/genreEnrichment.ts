const FETCH_TIMEOUT_MS = 2500;
const MAX_ENRICH_PER_REQUEST = 15;
const ENRICH_CONCURRENCY = 5;

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  let index = 0;

  async function worker() {
    while (index < items.length) {
      const current = index++;
      results[current] = await fn(items[current]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => worker())
  );
  return results;
}

export async function enrichGenresFromBookPage(
  bookId: string
): Promise<string[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(
      `https://www.goodreads.com/book/show/${bookId}`,
      {
        headers: {
          "User-Agent": "ShelfSpin/1.0 (personal book picker)",
        },
        signal: controller.signal,
        next: { revalidate: 86400 },
      }
    );

    if (!response.ok) return [];

    const html = await response.text();
    return parseGenresFromEmbeddedJson(html);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

function parseGenresFromEmbeddedJson(html: string): string[] {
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

  const toEnrich = needsEnrichment.slice(0, MAX_ENRICH_PER_REQUEST);
  const enriched = new Map<string, string[]>();

  await mapWithConcurrency(toEnrich, ENRICH_CONCURRENCY, async (book) => {
    const genres = await enrichGenresFromBookPage(book.id);
    if (genres.length > 0) enriched.set(book.id, genres);
  });

  return books.map((book) => {
    const genres = enriched.get(book.id);
    if (!genres) return book;
    return { ...book, genres };
  });
}
