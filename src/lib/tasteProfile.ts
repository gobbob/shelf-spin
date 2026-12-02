import { normalizeAuthor } from "./discoverDedup";
import { genresToSubjects } from "./genreSubjectMap";
import { isRecommendationGenre } from "./tasteGenres";
import {
  inferReadAtFromFeedPosition,
  isRecentRead,
  recencyWeight,
} from "./tasteRecency";
import type { Book, TasteProfile } from "./types";

function topEntries(
  weights: Record<string, number>,
  limit: number
): string[] {
  return Object.entries(weights)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key]) => key);
}

export function buildTasteProfile(
  tasteBooks: Book[],
  manualConstellations: string[] = [],
  now = Date.now()
): TasteProfile {
  const genreCounts = new Map<string, number>();
  const recentGenreCounts = new Map<string, number>();
  const authorWeighted = new Map<string, number>();
  const authorRaw = new Map<string, number>();
  const authorLabels = new Map<string, string>();

  for (const book of tasteBooks) {
    const readAtMs = book.readAtMs;
    const recency = recencyWeight(readAtMs, now);
    const recent = isRecentRead(readAtMs, now);
    const authorKey = normalizeAuthor(book.author);
    if (authorKey) {
      authorWeighted.set(authorKey, (authorWeighted.get(authorKey) ?? 0) + recency);
      authorRaw.set(authorKey, (authorRaw.get(authorKey) ?? 0) + 1);
      if (!authorLabels.has(authorKey)) {
        authorLabels.set(authorKey, book.author.trim().replace(/\s+/g, " "));
      }
    }

    const genres = book.genres ?? [];
    for (const genre of genres) {
      const key = genre.trim();
      if (!key || !isRecommendationGenre(key)) continue;
      genreCounts.set(key, (genreCounts.get(key) ?? 0) + recency);
      if (recent) {
        recentGenreCounts.set(
          key,
          (recentGenreCounts.get(key) ?? 0) + recency * 2
        );
      }
    }
  }

  const genreWeights: Record<string, number> = {};
  let genreTotal = 0;
  for (const [genre, count] of genreCounts) {
    genreWeights[genre] = count;
    genreTotal += count;
  }

  const recentGenreWeights: Record<string, number> = {};
  let recentGenreTotal = 0;
  for (const [genre, count] of recentGenreCounts) {
    recentGenreWeights[genre] = count;
    recentGenreTotal += count;
  }

  const authorWeights: Record<string, number> = {};
  let authorTotal = 0;
  for (const [key, weighted] of authorWeighted) {
    const boost = (authorRaw.get(key) ?? 0) >= 3 ? 1.5 : 1;
    const value = weighted * boost;
    authorWeights[authorLabels.get(key) ?? key] = value;
    authorTotal += value;
  }

  if ((tasteBooks.length < 5 || genreCounts.size === 0) && manualConstellations.length > 0) {
    const split = 1 / manualConstellations.length;
    for (const slug of manualConstellations) {
      const label = slug.replace(/_/g, " ");
      genreWeights[label] = (genreWeights[label] ?? 0) + split;
      genreTotal += split;
      recentGenreWeights[label] = (recentGenreWeights[label] ?? 0) + split;
      recentGenreTotal += split;
    }
  }

  if (genreTotal > 0) {
    for (const genre of Object.keys(genreWeights)) {
      genreWeights[genre] /= genreTotal;
    }
  }
  if (recentGenreTotal > 0) {
    for (const genre of Object.keys(recentGenreWeights)) {
      recentGenreWeights[genre] /= recentGenreTotal;
    }
  }
  if (authorTotal > 0) {
    for (const author of Object.keys(authorWeights)) {
      authorWeights[author] /= authorTotal;
    }
  }

  const recentTopGenres =
    recentGenreTotal > 0
      ? topEntries(recentGenreWeights, 5)
      : topEntries(genreWeights, 5);

  return {
    genres: genreWeights,
    authors: authorWeights,
    bookCount: tasteBooks.length,
    topGenres: topEntries(genreWeights, 5),
    topAuthors: topEntries(authorWeights, 5),
    recentTopGenres,
  };
}

export function tasteProfileQueries(profile: TasteProfile): {
  subjects: string[];
  authors: string[];
} {
  const genreSource =
    profile.recentTopGenres.length > 0
      ? profile.recentTopGenres
      : profile.topGenres;
  const usableGenres = genreSource.filter(isRecommendationGenre);
  const subjects = genresToSubjects(usableGenres);
  return { subjects, authors: profile.topAuthors };
}

export function ensureGenreSignal(
  profile: TasteProfile,
  searchSubjects: string[]
): TasteProfile {
  if (Object.keys(profile.genres).length > 0) return profile;
  if (searchSubjects.length === 0) return profile;

  const weight = 1 / searchSubjects.length;
  const genres = Object.fromEntries(
    searchSubjects.map((slug) => [slug.replace(/_/g, " "), weight])
  );
  const labels = Object.keys(genres);

  return {
    ...profile,
    genres,
    topGenres: labels.slice(0, 5),
    recentTopGenres: labels.slice(0, 5),
  };
}

export function hasTasteSignal(
  profile: TasteProfile,
  manualConstellations: string[]
): boolean {
  return (
    profile.topAuthors.length > 0 ||
    manualConstellations.length > 0 ||
    Object.keys(profile.genres).length > 0
  );
}

/** Infer read dates from RSS shelf order when Goodreads omits them. */
export function applyFeedRecencyFallback(
  books: Book[],
  shelf: string,
  now = Date.now()
): Book[] {
  const normalized = shelf.trim().toLowerCase();
  if (normalized !== "read" && normalized !== "currently-reading") {
    return books;
  }

  return books.map((book, position) => ({
    ...book,
    readAtMs:
      book.readAtMs ?? inferReadAtFromFeedPosition(position, now),
  }));
}
