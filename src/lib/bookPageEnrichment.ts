import {
  BOOK_FETCH_BATCH_DELAY_MS,
  BOOK_FETCH_CONCURRENCY,
  fetchGoodreadsUrl,
  MAX_BOOK_ENRICH_PER_REQUEST,
  mapInRateLimitedBatches,
} from "./goodreadsFetch";
import {
  cacheEntrySatisfies,
  fromCacheEntry,
  getCachedBookMetadata,
  setCachedBookMetadata,
} from "./bookCache";
import { parseGenresFromBookPageHtml } from "./genreEnrichment";
import { getSeriesInfo, parseSeriesFromTitle, type SeriesInfo } from "./sequels";
import { parseSeriesFromBookPageHtml } from "./seriesEnrichment";

export interface BookPageMetadata {
  series: SeriesInfo | null;
  genres: string[];
}

async function fetchBookPageHtml(bookId: string): Promise<string | null> {
  const response = await fetchGoodreadsUrl(
    `https://www.goodreads.com/book/show/${bookId}`,
    { next: { revalidate: 86400 } }
  );

  if (!response.ok) return null;
  return response.text();
}

function parseBookPageMetadata(html: string): BookPageMetadata {
  const structured = parseSeriesFromBookPageHtml(html);
  if (structured) {
    return { series: structured, genres: parseGenresFromBookPageHtml(html) };
  }

  const ogTitle = html.match(
    /<meta\s+property="og:title"\s+content="([^"]+)"/i
  )?.[1];
  const series = ogTitle ? parseSeriesFromTitle(ogTitle) : null;

  return {
    series,
    genres: parseGenresFromBookPageHtml(html),
  };
}

function booksNeedingEnrichment<
  T extends {
    id: string;
    genres?: string[];
    title: string;
    rssTitle?: string;
    seriesName?: string;
    seriesPosition?: number;
  },
>(books: T[], enrichSeries: boolean, enrichGenres: boolean): T[] {
  return books.filter((book) => {
    const needsSeries = enrichSeries && !getSeriesInfo(book);
    const needsGenres =
      enrichGenres && (!book.genres || book.genres.length === 0);
    return needsSeries || needsGenres;
  });
}

function applyMetadata<
  T extends {
    id: string;
    genres?: string[];
    title: string;
    rssTitle?: string;
    seriesName?: string;
    seriesPosition?: number;
    seriesId?: string;
  },
>(book: T, metadata: BookPageMetadata, enrichSeries: boolean, enrichGenres: boolean): T {
  let next = book;

  if (enrichSeries && metadata.series && !getSeriesInfo(book)) {
    next = {
      ...next,
      seriesName: metadata.series.seriesName,
      seriesPosition: metadata.series.seriesPosition,
      seriesId: metadata.series.seriesId,
    };
  }

  if (
    enrichGenres &&
    metadata.genres.length > 0 &&
    (!book.genres || book.genres.length === 0)
  ) {
    next = { ...next, genres: metadata.genres };
  }

  return next;
}

export async function enrichBooksFromPages<
  T extends {
    id: string;
    genres?: string[];
    title: string;
    rssTitle?: string;
    seriesName?: string;
    seriesPosition?: number;
    seriesId?: string;
  },
>(books: T[], enrichSeries: boolean, enrichGenres: boolean): Promise<T[]> {
  if (!enrichSeries && !enrichGenres) return books;

  const candidates = booksNeedingEnrichment(books, enrichSeries, enrichGenres);
  if (candidates.length === 0) return books;

  const cachedById = await getCachedBookMetadata(candidates.map((book) => book.id));
  const metadataById = new Map<string, BookPageMetadata>();

  for (const book of candidates) {
    const cached = cachedById.get(book.id);
    if (cached) metadataById.set(book.id, fromCacheEntry(cached));
  }

  const toFetch = candidates
    .filter(
      (book) =>
        !cacheEntrySatisfies(
          cachedById.get(book.id),
          enrichSeries,
          enrichGenres
        )
    )
    .slice(0, MAX_BOOK_ENRICH_PER_REQUEST);

  await mapInRateLimitedBatches(
    toFetch,
    BOOK_FETCH_CONCURRENCY,
    BOOK_FETCH_BATCH_DELAY_MS,
    async (book) => {
      const html = await fetchBookPageHtml(book.id);
      if (!html) return;
      const metadata = parseBookPageMetadata(html);
      metadataById.set(book.id, metadata);
      await setCachedBookMetadata(book.id, metadata);
    }
  );

  return books.map((book) => {
    const metadata = metadataById.get(book.id);
    if (!metadata) return book;
    return applyMetadata(book, metadata, enrichSeries, enrichGenres);
  });
}
