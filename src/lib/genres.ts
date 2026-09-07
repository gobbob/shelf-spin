import type { AppSettings } from "./settings";
import type { Book } from "./types";

export function shelfGenres(books: Book[]): string[] {
  const names = new Set<string>();
  for (const book of books) {
    for (const genre of book.genres ?? []) {
      if (genre) names.add(genre);
    }
  }
  return Array.from(names).sort((a, b) => a.localeCompare(b));
}

export function filterByGenre(books: Book[], settings: AppSettings): Book[] {
  if (!settings.filterGenres) return books;
  if (settings.selectedGenres.length === 0) return [];

  const selected = new Set(settings.selectedGenres);
  return books.filter((book) => {
    const genres = book.genres;
    if (!genres || genres.length === 0) return false;
    return genres.some((genre) => selected.has(genre));
  });
}

export function pruneSelectedGenres(
  selectedGenres: string[],
  books: Book[]
): string[] {
  const valid = new Set(shelfGenres(books));
  return selectedGenres.filter((genre) => valid.has(genre));
}
