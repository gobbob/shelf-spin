export interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl?: string;
  goodreadsUrl?: string;
}

export function pickRandomBook(books: Book[]): Book | null {
  if (books.length === 0) return null;
  return books[Math.floor(Math.random() * books.length)];
}
