export interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl?: string;
  goodreadsUrl?: string;
  rssTitle?: string;
  seriesName?: string;
  seriesPosition?: number;
  seriesId?: string;
  genres?: string[];
  /** Shelf names from Goodreads `#ALL#` RSS (when available). */
  shelves?: string[];
}

export type DiscoverSource = "openlibrary";

export interface DiscoverBook {
  id: string;
  source: DiscoverSource;
  title: string;
  author: string;
  coverUrl?: string;
  subjects?: string[];
  isbn?: string;
  score: number;
  reasons: string[];
  goodreadsSearchUrl: string;
}

export interface TasteSummary {
  topGenres: string[];
  topAuthors: string[];
  bookCount: number;
}

export interface DiscoverResponse {
  recommendations: DiscoverBook[];
  tasteSummary: TasteSummary;
  excludedCount: number;
  source: DiscoverSource;
  discoveredShelves?: string[];
  cacheHit?: boolean;
  error?: string;
}

export interface TasteProfile {
  genres: Record<string, number>;
  authors: Record<string, number>;
  bookCount: number;
  topGenres: string[];
  topAuthors: string[];
}

export function pickRandomBook(books: Book[]): Book | null {
  if (books.length === 0) return null;
  return books[Math.floor(Math.random() * books.length)];
}

export function pickRandomBooks(pool: Book[], count: number): Book[] {
  if (pool.length === 0) return [];
  const picks: Book[] = [];
  for (let i = 0; i < count; i++) {
    const book = pickRandomBook(pool);
    if (book) picks.push(book);
  }
  return picks;
}
