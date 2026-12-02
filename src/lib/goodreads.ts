import { enrichBooksFromPages } from "./bookPageEnrichment";
import { fetchShelfFromWidget } from "./goodreadsWidget";
import type { Book } from "./types";

export async function fetchShelfBooks(
  userId: string,
  shelf = "to-read",
  enrichSeries = true,
  fresh = false,
  enrichGenres = true
): Promise<Book[]> {
  const books = await fetchShelfFromWidget(userId, shelf, fresh);

  try {
    return await enrichBooksFromPages(books, enrichSeries, enrichGenres);
  } catch {
    return books;
  }
}
