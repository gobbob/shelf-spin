import {
  ALL_SHELF_FEED,
  fetchAllShelfFeed,
  fetchShelfFromRssLight,
} from "./goodreads";
import { detectSeriesGaps, type SeriesGap } from "./seriesGaps";
import type { Book } from "./types";

export type ShelfAggregateSource = "all-feed" | "multi-shelf";

export interface GoodreadsShelfFetchers {
  fetchAllShelfFeed: (userId: string, fresh?: boolean) => Promise<Book[]>;
  fetchShelfFromRssLight: (
    userId: string,
    shelf: string,
    fresh?: boolean,
    maxPages?: number
  ) => Promise<Book[]>;
}

const defaultFetchers: GoodreadsShelfFetchers = {
  fetchAllShelfFeed,
  fetchShelfFromRssLight,
};

export interface ShelfAggregateResult {
  spinBooks: Book[];
  consumedBooks: Book[];
  source: ShelfAggregateSource;
  discoveredShelves: string[];
}

function normalizeShelfName(shelf: string): string {
  return shelf.trim().toLowerCase();
}

function bookOnShelf(book: Book, shelf: string): boolean {
  if (!book.shelves?.length) return false;
  const target = normalizeShelfName(shelf);
  return book.shelves.some((name) => normalizeShelfName(name) === target);
}

function partitionAllFeedBooks(
  books: Book[],
  spinShelf: string,
  consumedShelves: string[]
): ShelfAggregateResult {
  const consumedSet = new Set(consumedShelves.map(normalizeShelfName));
  const discovered = new Set<string>();

  const spinBooks: Book[] = [];
  const consumedBooks: Book[] = [];

  for (const book of books) {
    for (const shelf of book.shelves ?? []) {
      discovered.add(shelf);
    }

    const onSpin = bookOnShelf(book, spinShelf);
    const onConsumed = (book.shelves ?? []).some((shelf) =>
      consumedSet.has(normalizeShelfName(shelf))
    );

    if (onSpin) spinBooks.push(book);
    if (onConsumed) consumedBooks.push(book);
  }

  return {
    spinBooks,
    consumedBooks,
    source: "all-feed",
    discoveredShelves: Array.from(discovered).sort((a, b) => a.localeCompare(b)),
  };
}

async function fetchMultiShelfAggregate(
  userId: string,
  spinShelf: string,
  consumedShelves: string[],
  fresh: boolean,
  fetchers: GoodreadsShelfFetchers
): Promise<ShelfAggregateResult> {
  const shelvesToFetch = [
    spinShelf,
    ...consumedShelves.filter(
      (shelf) => normalizeShelfName(shelf) !== normalizeShelfName(spinShelf)
    ),
  ];

  const fetched = await Promise.all(
    shelvesToFetch.map(async (shelf) => ({
      shelf,
      books: await fetchers.fetchShelfFromRssLight(userId, shelf, fresh),
    }))
  );

  const spinBooks =
    fetched.find((entry) => entry.shelf === spinShelf)?.books ?? [];
  const consumedBooks = fetched
    .filter((entry) => entry.shelf !== spinShelf)
    .flatMap((entry) => entry.books);

  return {
    spinBooks,
    consumedBooks,
    source: "multi-shelf",
    discoveredShelves: shelvesToFetch,
  };
}

export async function fetchShelfAggregateForGaps(
  userId: string,
  spinShelf: string,
  consumedShelves: string[],
  useAllShelfFeed: boolean,
  fresh = false,
  fetchers: GoodreadsShelfFetchers = defaultFetchers
): Promise<ShelfAggregateResult> {
  if (useAllShelfFeed) {
    try {
      const allBooks = await fetchers.fetchAllShelfFeed(userId, fresh);
      const hasShelfMetadata = allBooks.some((book) => book.shelves?.length);
      if (allBooks.length > 0 && hasShelfMetadata) {
        return partitionAllFeedBooks(allBooks, spinShelf, consumedShelves);
      }
    } catch {
      // Fall through to per-shelf fetch.
    }
  }

  return fetchMultiShelfAggregate(
    userId,
    spinShelf,
    consumedShelves,
    fresh,
    fetchers
  );
}

export interface SeriesGapAnalysis {
  gaps: SeriesGap[];
  source: ShelfAggregateSource;
  discoveredShelves: string[];
  spinSeriesCount: number;
  consumedSeriesCount: number;
}

export async function analyzeSeriesGaps(
  userId: string,
  spinShelf: string,
  consumedShelves: string[],
  useAllShelfFeed: boolean,
  fresh = false,
  fetchers: GoodreadsShelfFetchers = defaultFetchers
): Promise<SeriesGapAnalysis> {
  const aggregate = await fetchShelfAggregateForGaps(
    userId,
    spinShelf,
    consumedShelves,
    useAllShelfFeed,
    fresh,
    fetchers
  );

  const gaps = detectSeriesGaps(aggregate.spinBooks, aggregate.consumedBooks);

  return {
    gaps,
    source: aggregate.source,
    discoveredShelves: aggregate.discoveredShelves,
    spinSeriesCount: aggregate.spinBooks.length,
    consumedSeriesCount: aggregate.consumedBooks.length,
  };
}

export { ALL_SHELF_FEED, partitionAllFeedBooks };

export function extractDiscoveredShelves(books: Book[]): string[] {
  const names = new Set<string>();
  for (const book of books) {
    for (const shelf of book.shelves ?? []) {
      const trimmed = shelf.trim();
      if (trimmed) names.add(trimmed);
    }
  }
  return Array.from(names).sort((a, b) => a.localeCompare(b));
}

export async function fetchAllShelfBooksForExclusion(
  userId: string,
  useAllShelfFeed = true,
  fresh = false,
  fetchers: GoodreadsShelfFetchers = defaultFetchers
): Promise<{ books: Book[]; source: ShelfAggregateSource }> {
  if (useAllShelfFeed) {
    try {
      const allBooks = await fetchers.fetchAllShelfFeed(userId, fresh);
      const hasShelfMetadata = allBooks.some((book) => book.shelves?.length);
      if (allBooks.length > 0 && hasShelfMetadata) {
        return { books: allBooks, source: "all-feed" };
      }
    } catch {
      // fall through
    }
  }

  const shelves = ["to-read", "read", "currently-reading"];
  const fetched = await Promise.all(
    shelves.map((shelf) => fetchers.fetchShelfFromRssLight(userId, shelf, fresh))
  );
  const byId = new Map<string, Book>();
  for (const shelfBooks of fetched) {
    for (const book of shelfBooks) {
      byId.set(book.id, book);
    }
  }
  return { books: Array.from(byId.values()), source: "multi-shelf" };
}

export async function fetchTasteShelfBooks(
  userId: string,
  tasteShelves: string[],
  fresh = false,
  fetchers: GoodreadsShelfFetchers = defaultFetchers
): Promise<Book[]> {
  const uniqueShelves = [
    ...new Set(tasteShelves.map((s) => s.trim()).filter(Boolean)),
  ];
  if (uniqueShelves.length === 0) return [];

  const fetched = await Promise.all(
    uniqueShelves.map((shelf) =>
      fetchers.fetchShelfFromRssLight(userId, shelf, fresh)
    )
  );

  const byId = new Map<string, Book>();
  for (const shelfBooks of fetched) {
    for (const book of shelfBooks) {
      byId.set(book.id, book);
    }
  }
  return Array.from(byId.values());
}
