import { normalizeAuthor } from "./discoverDedup";
import { isRecentPublication } from "./discoverPublication";
import {
  findMatchingTasteGenre,
  pickDiscoverySubject,
  tasteGenreConstellationKey,
} from "./discoverSubjects";
import { isRecommendationGenre } from "./tasteGenres";
import type { OlSearchResult } from "./openLibrary";
import type { TasteProfile } from "./types";

export interface ScoredCandidate {
  candidate: OlSearchResult;
  score: number;
  reasons: string[];
}

export interface DiversifiedCandidate extends ScoredCandidate {
  constellationKey: string;
}

function matchingGenre(
  entry: ScoredCandidate,
  genres: string[]
): string | null {
  return findMatchingTasteGenre(
    entry.candidate.subjects,
    genres,
    entry.candidate.searchSubject
  );
}

function mixByPublication(bucket: ScoredCandidate[], slots: number, year: number): ScoredCandidate[] {
  if (slots < 3 || bucket.length <= slots) return bucket;

  const ordered = [...bucket];
  const top = ordered.slice(0, slots);
  const dated = top.filter(({ candidate }) => candidate.firstPublishedYear !== undefined);
  const isRecent = ({ candidate }: ScoredCandidate) => isRecentPublication(candidate.firstPublishedYear, year);
  const recent = dated.filter(isRecent).length;
  const older = dated.length - recent;
  if (Math.abs(recent - older) < 2) return bucket;

  const wantRecent = older > recent;
  const swaps = Math.floor(Math.abs(recent - older) / 2);
  for (let index = slots - 1, made = 0; index > 0 && made < swaps; index--) {
    const current = ordered[index];
    if (current.candidate.firstPublishedYear === undefined || isRecent(current) === wantRecent) continue;

    const comparable = Math.max(current.score * 0.9, top[0].score * 0.8);
    const alternate = ordered.findIndex((entry, position) => position >= slots && entry.score >= comparable &&
      entry.candidate.firstPublishedYear !== undefined && isRecent(entry) === wantRecent);
    if (alternate < 0) break;

    [ordered[index], ordered[alternate]] = [ordered[alternate], ordered[index]];
    made++;
  }

  return ordered;
}

/**
 * Pick recommendations spread across taste genres.
 * Only assigns books that genuinely match each genre.
 */
export function diversifyByTasteGenres(
  ranked: ScoredCandidate[],
  tasteGenres: string[],
  limit: number,
  { maxPerAuthor = 2, year = new Date().getUTCFullYear() }: { maxPerAuthor?: number; year?: number } = {}
): DiversifiedCandidate[] {
  const genres = tasteGenres.filter(isRecommendationGenre).slice(0, 5);
  if (genres.length === 0) {
    const classifiable = ranked.filter(({ candidate }) => pickDiscoverySubject(candidate.subjects) !== "misc");
    return diversifyRecommendations(classifiable, limit, { maxPerAuthor })
      .map((entry) => {
        const slug = pickDiscoverySubject(entry.candidate.subjects);
        return {
          ...entry,
          constellationKey: `genre:${slug}`,
        };
      });
  }

  const perGenre = Math.max(2, Math.ceil(limit / genres.length));
  const buckets = genres.map(() => [] as ScoredCandidate[]);

  for (const entry of ranked) {
    const genre = matchingGenre(entry, genres);
    if (!genre) continue;
    buckets[genres.indexOf(genre)].push(entry);
  }

  const selected: DiversifiedCandidate[] = [];
  const selectedIds = new Set<string>();
  const authorCounts = new Map<string, number>();

  const tryTake = (
    entry: ScoredCandidate,
    constellationKey: string
  ): boolean => {
    if (selectedIds.has(entry.candidate.id)) return false;
    const author = normalizeAuthor(entry.candidate.author);
    if ((authorCounts.get(author) ?? 0) >= maxPerAuthor) return false;
    selected.push({ ...entry, constellationKey });
    selectedIds.add(entry.candidate.id);
    authorCounts.set(author, (authorCounts.get(author) ?? 0) + 1);
    return true;
  };

  for (let genreIndex = 0; genreIndex < genres.length; genreIndex++) {
    const constellationKey = tasteGenreConstellationKey(genres[genreIndex]);
    let taken = 0;
    for (const entry of mixByPublication(buckets[genreIndex], perGenre, year)) {
      if (selected.length >= limit || taken >= perGenre) break;
      if (tryTake(entry, constellationKey)) taken++;
    }
  }

  for (const entry of ranked) {
    if (selected.length >= limit) break;
    if (selectedIds.has(entry.candidate.id)) continue;
    const genre = matchingGenre(entry, genres);
    if (!genre) continue;
    const constellationKey = tasteGenreConstellationKey(genre);
    tryTake(entry, constellationKey);
  }

  return selected;
}

/** Fallback when no taste genres are available. */
export function diversifyRecommendations(
  ranked: ScoredCandidate[],
  limit: number,
  options: { maxPerAuthor?: number; maxPerGenre?: number } = {}
): ScoredCandidate[] {
  const maxPerAuthor = options.maxPerAuthor ?? 2;
  const maxPerGenre = options.maxPerGenre ?? 6;

  const selected: ScoredCandidate[] = [];
  const selectedIds = new Set<string>();
  const authorCounts = new Map<string, number>();
  const genreCounts = new Map<string, number>();

  const canTake = (entry: ScoredCandidate): boolean => {
    const author = normalizeAuthor(entry.candidate.author);
    const genre = pickDiscoverySubject(entry.candidate.subjects);
    if ((authorCounts.get(author) ?? 0) >= maxPerAuthor) return false;
    if ((genreCounts.get(genre) ?? 0) >= maxPerGenre) return false;
    return true;
  };

  const take = (entry: ScoredCandidate) => {
    if (selectedIds.has(entry.candidate.id)) return;
    const author = normalizeAuthor(entry.candidate.author);
    const genre = pickDiscoverySubject(entry.candidate.subjects);
    selected.push(entry);
    selectedIds.add(entry.candidate.id);
    authorCounts.set(author, (authorCounts.get(author) ?? 0) + 1);
    genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1);
  };

  for (const entry of ranked) {
    if (selected.length >= limit) break;
    if (!canTake(entry)) continue;
    take(entry);
  }

  if (selected.length < limit) {
    for (const entry of ranked) {
      if (selected.length >= limit) break;
      if (selectedIds.has(entry.candidate.id)) continue;
      const author = normalizeAuthor(entry.candidate.author);
      if ((authorCounts.get(author) ?? 0) >= maxPerAuthor) continue;
      take(entry);
    }
  }

  return selected;
}

function manualConstellationGenres(slugs: string[]): string[] {
  return slugs
    .map((slug) => slug.trim().replace(/_/g, " "))
    .filter(Boolean);
}

export function tasteGenresForProfile(
  profile: TasteProfile,
  manualConstellations: string[] = []
): string[] {
  const recent = profile.recentTopGenres.filter(isRecommendationGenre);
  if (recent.length > 0) return recent.slice(0, 5);

  const fromProfile = profile.topGenres.filter(isRecommendationGenre);
  if (fromProfile.length > 0) return fromProfile.slice(0, 5);

  const fromWeights = Object.keys(profile.genres)
    .filter(isRecommendationGenre)
    .sort((a, b) => (profile.genres[b] ?? 0) - (profile.genres[a] ?? 0))
    .slice(0, 5);
  if (fromWeights.length > 0) return fromWeights;

  const fromManual = manualConstellationGenres(manualConstellations);
  if (fromManual.length > 0) return fromManual.slice(0, 5);

  return profile.topGenres.slice(0, 5);
}
