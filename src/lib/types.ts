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
