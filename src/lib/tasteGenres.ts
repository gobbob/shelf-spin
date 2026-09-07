import { genreToSubject } from "./genreSubjectMap";

/**
 * Goodreads "genres" that are format, shelf context, or too broad for discovery.
 * Matched case-insensitively after trim.
 */
const BLOCKED_GENRES = new Set(
  [
    "fiction",
    "literature",
    "novels",
    "books",
    "audiobook",
    "audiobooks",
    "audio book",
    "audio books",
    "book club",
    "kindle",
    "kindle unlimited",
    "ebook",
    "e-book",
    "owned",
    "library",
    "amazon",
    "default",
    "uncategorized",
    "reading",
    "read",
    "to read",
    "want to read",
    "currently reading",
    "abandoned",
    "dnf",
    "did not finish",
    "owned books",
    "my books",
    "books i own",
    "adult",
    "general",
    "contemporary", // often meaningless without subgenre
    "novel",
    "ebooks",
  ].map((g) => g.toLowerCase())
);

/** Open Library subjects too broad to drive useful discovery queries */
const BLOCKED_SUBJECTS = new Set([
  "fiction",
  "literature",
  "books",
  "general",
  "novels",
  "audiobooks",
  "audiobook",
]);

/**
 * Whether a Goodreads genre label is useful for taste-based recommendations.
 */
export function isRecommendationGenre(genre: string): boolean {
  const trimmed = genre.trim();
  if (!trimmed) return false;

  const lower = trimmed.toLowerCase();
  if (BLOCKED_GENRES.has(lower)) return false;

  const subject = genreToSubject(trimmed);
  if (!subject || BLOCKED_SUBJECTS.has(subject)) return false;

  return true;
}

export function filterRecommendationGenres(genres: string[]): string[] {
  return genres.filter(isRecommendationGenre);
}
