import { fetchShelfFromWidget } from "./goodreadsWidget";
import { detectSeriesGaps, type SeriesGap } from "./seriesGaps";
import { STANDARD_SHELVES } from "./settings";
import { applyFeedRecencyFallback } from "./tasteProfile";
import type { Book } from "./types";

interface ShelfAggregateResult {
  spinBooks: Book[];
  consumedBooks: Book[];
  discoveredShelves: string[];
}

function normalizeShelfName(shelf: string): string {
  return shelf.trim().toLowerCase();
}

async function fetchShelfAggregateForGaps(
  userId: string,
  spinShelf: string,
  consumedShelves: string[],
  fresh: boolean,
  fetchShelf: typeof fetchShelfFromWidget
): Promise<ShelfAggregateResult> {
  const shelvesToFetch = [
    spinShelf,
    ...consumedShelves.filter(
      (shelf) => normalizeShelfName(shelf) !== normalizeShelfName(spinShelf)
    ),
  ];

  const [spinBooks, ...consumedShelfBooks] = await Promise.all(
    shelvesToFetch.map((shelf) => fetchShelf(userId, shelf, fresh))
  );

  return {
    spinBooks,
    consumedBooks: consumedShelfBooks.flat(),
    discoveredShelves: shelvesToFetch,
  };
}

export interface SeriesGapAnalysis {
  gaps: SeriesGap[];
  source: "multi-shelf";
  discoveredShelves: string[];
  spinSeriesCount: number;
  consumedSeriesCount: number;
}

export async function analyzeSeriesGaps(
  userId: string,
  spinShelf: string,
  consumedShelves: string[],
  fresh = false,
  fetchShelf = fetchShelfFromWidget
): Promise<SeriesGapAnalysis> {
  const aggregate = await fetchShelfAggregateForGaps(
    userId,
    spinShelf,
    consumedShelves,
    fresh,
    fetchShelf
  );

  const gaps = detectSeriesGaps(aggregate.spinBooks, aggregate.consumedBooks);

  return {
    gaps,
    source: "multi-shelf",
    discoveredShelves: aggregate.discoveredShelves,
    spinSeriesCount: aggregate.spinBooks.length,
    consumedSeriesCount: aggregate.consumedBooks.length,
  };
}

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

export async function fetchStandardShelfBooks(
  userId: string,
  fresh = false,
  fetchShelf = fetchShelfFromWidget
): Promise<Book[]> {
  const fetched = await Promise.all(
    STANDARD_SHELVES.map((shelf) => fetchShelf(userId, shelf, fresh))
  );
  const byId = new Map<string, Book>();
  for (const shelfBooks of fetched) {
    for (const book of shelfBooks) {
      byId.set(book.id, book);
    }
  }
  return Array.from(byId.values());
}

export async function fetchTasteShelfBooks(
  userId: string,
  tasteShelves: string[],
  fresh = false,
  fetchShelf = fetchShelfFromWidget
): Promise<Book[]> {
  const uniqueShelves = [
    ...new Set(tasteShelves.map((s) => s.trim()).filter(Boolean)),
  ];
  if (uniqueShelves.length === 0) return [];

  const fetched = await Promise.all(
    uniqueShelves.map(async (shelf) => ({
      shelf,
      books: await fetchShelf(userId, shelf, fresh),
    }))
  );

  const byId = new Map<string, Book>();
  for (const { shelf, books } of fetched) {
    const withRecency = applyFeedRecencyFallback(books, shelf);
    for (const book of withRecency) {
      const existing = byId.get(book.id);
      byId.set(book.id, {
        ...(existing ?? book),
        ...book,
        readAtMs: book.readAtMs ?? existing?.readAtMs,
        genres: book.genres ?? existing?.genres,
        shelves: book.shelves ?? existing?.shelves,
      });
    }
  }
  return Array.from(byId.values());
}
