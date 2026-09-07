import { genresToSubjects } from "./genreSubjectMap";
import { isRecommendationGenre } from "./tasteGenres";
import type { Book, TasteProfile } from "./types";

function normalizeAuthor(name: string): string {
  return name.trim().toLowerCase();
}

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
  manualConstellations: string[] = []
): TasteProfile {
  const genreCounts = new Map<string, number>();
  const authorCounts = new Map<string, number>();
  const authorLabels = new Map<string, string>();

  for (const book of tasteBooks) {
    const authorKey = normalizeAuthor(book.author);
    authorCounts.set(authorKey, (authorCounts.get(authorKey) ?? 0) + 1);
    authorLabels.set(authorKey, book.author);

    const genres = book.genres ?? [];
    for (const genre of genres) {
      const key = genre.trim();
      if (!key || !isRecommendationGenre(key)) continue;
      genreCounts.set(key, (genreCounts.get(key) ?? 0) + 1);
    }
  }

  const genreWeights: Record<string, number> = {};
  let genreTotal = 0;
  for (const [genre, count] of genreCounts) {
    genreWeights[genre] = count;
    genreTotal += count;
  }

  const authorWeights: Record<string, number> = {};
  let authorTotal = 0;
  for (const [key, count] of authorCounts) {
    const weight = count >= 3 ? count * 1.5 : count;
    authorWeights[authorLabels.get(key) ?? key] = weight;
    authorTotal += weight;
  }

  if (tasteBooks.length < 5 && manualConstellations.length > 0) {
    const split = 1 / manualConstellations.length;
    for (const slug of manualConstellations) {
      const label = slug.replace(/_/g, " ");
      genreWeights[label] = (genreWeights[label] ?? 0) + split;
      genreTotal += split;
    }
  }

  if (genreTotal > 0) {
    for (const genre of Object.keys(genreWeights)) {
      genreWeights[genre] /= genreTotal;
    }
  }
  if (authorTotal > 0) {
    for (const author of Object.keys(authorWeights)) {
      authorWeights[author] /= authorTotal;
    }
  }

  return {
    genres: genreWeights,
    authors: authorWeights,
    bookCount: tasteBooks.length,
    topGenres: topEntries(genreWeights, 5),
    topAuthors: topEntries(authorWeights, 5),
  };
}

export function tasteProfileQueries(profile: TasteProfile): {
  subjects: string[];
  authors: string[];
} {
  const usableGenres = profile.topGenres.filter(isRecommendationGenre);
  const subjects = genresToSubjects(usableGenres);
  const authors = profile.topAuthors.slice(0, 1);
  return { subjects, authors };
}

export function hasTasteSignal(
  profile: TasteProfile,
  manualConstellations: string[]
): boolean {
  return (
    profile.bookCount > 0 ||
    manualConstellations.length > 0 ||
    Object.keys(profile.genres).length > 0
  );
}
