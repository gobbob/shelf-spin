import { normalizeAuthor } from "./discoverDedup";
import { catalogTopics, type ReadingTopic } from "./discoverTopics";
import {
  findMatchingTasteGenre,
  MAX_GENRE_MATCH_SCORE,
  MIN_GENRE_MATCH_SCORE,
  tasteGenreMatchScore,
} from "./discoverSubjects";
import type { OlSearchResult } from "./openLibrary";
import type { TasteProfile } from "./types";

export const MIN_RECOMMENDATION_SCORE = 0.001;

type RankingEvidence = { topics?: ReadingTopic[] };

function genreFitScore(
  candidate: OlSearchResult,
  profile: TasteProfile
): number {
  const subjects = candidate.subjects ?? [];
  const genres = Object.keys(profile.genres);
  if (genres.length === 0) return 0;

  const matches = genres.map((genre) => ({ genre, match: tasteGenreMatchScore(subjects, genre) }));
  const minimum = Math.max(MIN_GENRE_MATCH_SCORE, Math.max(...matches.map(({ match }) => match)) - 1);
  const fit = matches
    .filter(({ match }) => match >= minimum)
    .map(({ genre, match }) => profile.genres[genre] * (match / MAX_GENRE_MATCH_SCORE));
  if (fit.length > 0) return Math.max(...fit);

  const matched = findMatchingTasteGenre(
    candidate.subjects,
    genres,
    candidate.searchSubject
  );
  if (matched) {
    return profile.genres[matched] ?? 0.25;
  }

  return 0;
}

function matchedTasteGenre(
  candidate: OlSearchResult,
  profile: TasteProfile
): string | null {
  const genres = profile.recentTopGenres.length
    ? profile.recentTopGenres
    : profile.topGenres;
  const usable = genres.filter((genre) => profile.genres[genre]);
  return findMatchingTasteGenre(
    candidate.subjects,
    usable,
    candidate.searchSubject
  );
}

function authorOverlap(
  author: string,
  tasteAuthors: Record<string, number>
): number {
  const key = normalizeAuthor(author);
  if (!key) return 0;

  for (const [name, weight] of Object.entries(tasteAuthors)) {
    if (normalizeAuthor(name) === key) return weight;
  }
  return 0;
}

export function scoreCandidate(
  candidate: OlSearchResult,
  profile: TasteProfile,
  { topics = [] }: RankingEvidence = {}
): { score: number; reasons: string[] } {
  const genreScore = genreFitScore(candidate, profile);
  let authorScore = authorOverlap(candidate.author, profile.authors);
  if (authorScore > 0 && candidate.searchQueryAuthor) {
    const queryAuthor = normalizeAuthor(candidate.searchQueryAuthor);
    if (normalizeAuthor(candidate.author) === queryAuthor) {
      authorScore = Math.max(authorScore, 0.55);
    }
  }

  const matchedGenre = matchedTasteGenre(candidate, profile);
  const subjects = topics.length > 0 ? catalogTopics(candidate.subjects) : new Map();
  const topic = topics.find(({ key }) => subjects.has(key));
  const topicWeight = topic ? topic.weight / Math.max(...topics.map(({ weight }) => weight), 1) : 0;
  const relevance = 0.82 * genreScore + 0.12 * authorScore + 0.14 * topicWeight;

  const ratingCount = Math.max(0, candidate.ratingCount ?? 0);
  const rating = Math.min(5, Math.max(3.5, candidate.rating ?? 3.5));
  const quality = (rating - 3.5) / 1.5 * (ratingCount / (ratingCount + 24));
  const unnumberedSeries = !candidate.series && candidate.subjects.some((subject) => /^series?:/i.test(subject));
  const raw = relevance * (1 + 0.08 * quality) * (unnumberedSeries ? 0.72 : 1);

  const reasons: string[] = [];

  if (topic) reasons.push(`Shares a subgenre with ${topic.fromTitle}`);

  if (matchedGenre && genreScore > 0) {
    const recent =
      profile.recentTopGenres.includes(matchedGenre) &&
      profile.recentTopGenres.indexOf(matchedGenre) < 3;
    reasons.push(
      recent
        ? `Matches your recent ${matchedGenre.toLowerCase()} reads`
        : `Matches ${matchedGenre.toLowerCase()} on your taste shelves`
    );
  }

  if (authorScore > 0) {
    reasons.push(`Same author as books you've read`);
  }

  if (reasons.length === 0 && genreScore > 0) {
    reasons.push("Suggested from your reading history");
  }

  if (reasons.length === 0) {
    return { score: 0, reasons: [] };
  }

  return { score: raw, reasons: reasons.slice(0, 3) };
}

export function scoreAndRankCandidates(
  candidates: OlSearchResult[],
  profile: TasteProfile,
  evidence: RankingEvidence = {}
): Array<{ candidate: OlSearchResult; score: number; reasons: string[] }> {
  if (candidates.length === 0) return [];

  const scored = candidates
    .map((candidate) => {
      const { score, reasons } = scoreCandidate(candidate, profile, evidence);
      return { candidate, score, reasons };
    })
    .filter((entry) => entry.score >= MIN_RECOMMENDATION_SCORE);

  if (scored.length === 0) return [];

  const maxRaw = Math.max(...scored.map((entry) => entry.score), 0.001);

  return scored
    .map((entry) => ({
      ...entry,
      score: entry.score / maxRaw,
    }))
    .sort((a, b) => b.score - a.score);
}
