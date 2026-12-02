import { normalizeAuthor, normalizeTitleAuthor } from "./discoverDedup";
import { catalogTasteGenres } from "./discoverSubjects";
import { catalogTopics, type ReadingTopic } from "./discoverTopics";
import { searchReadingWorks } from "./openLibrary";
import { isRecommendationGenre } from "./tasteGenres";
import { recencyWeight } from "./tasteRecency";
import type { Book } from "./types";

const RECENT_BOOK_WINDOW = 16;
const MIN_TAGGED_BOOKS = 4;
const MAX_BOOKS_TO_LOOK_UP = 8;

function hasGenres(book: Book): boolean {
  return book.genres?.some(isRecommendationGenre) ?? false;
}

type ReadingEvidence = { books: Book[]; topics: ReadingTopic[] };

/** Learn subgenres from matched shelf titles and supplement sparse genre metadata. */
export async function loadReadingEvidence(books: Book[]): Promise<ReadingEvidence> {
  const recent = [...books]
    .sort((a, b) => (b.readAtMs ?? 0) - (a.readAtMs ?? 0))
    .slice(0, RECENT_BOOK_WINDOW);

  const needsGenres = recent.filter(hasGenres).length < MIN_TAGGED_BOOKS;

  const anchors = new Map<string, Book>();
  const authors = new Set<string>();
  for (const book of recent) {
    const author = normalizeAuthor(book.author);
    if (!author || authors.has(author)) continue;

    authors.add(author);
    anchors.set(normalizeTitleAuthor(book.title, book.author), book);
    if (anchors.size === MAX_BOOKS_TO_LOOK_UP) break;
  }
  if (!anchors.size) return { books, topics: [] };

  const works = await searchReadingWorks([...anchors.values()]).catch(() => []);
  const genresById = new Map<string, string[]>();
  const topics = new Map<string, ReadingTopic>();
  const matchedBooks = new Set<string>();

  for (const work of works) {
    const book = anchors.get(normalizeTitleAuthor(work.title, work.author));
    if (!book || matchedBooks.has(book.id)) continue;
    matchedBooks.add(book.id);

    for (const [key, subject] of catalogTopics(work.subjects)) {
      const existing = topics.get(key);
      const weight = (existing?.weight ?? 0) + recencyWeight(book.readAtMs);
      topics.set(key, { key, subject, fromTitle: existing?.fromTitle ?? book.title, weight });
    }

    if (needsGenres && !hasGenres(book)) {
      const genres = catalogTasteGenres(work.subjects);
      if (genres.length) genresById.set(book.id, genres);
    }
  }

  return {
    books: books.map((book) => {
      const genres = genresById.get(book.id);
      return genres ? { ...book, genres } : book;
    }),
    topics: [...topics.values()].sort((a, b) => b.weight - a.weight).slice(0, 8),
  };
}
