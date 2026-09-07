import { genreToSubject } from "./genreSubjectMap";
import type { OlSearchResult } from "./openLibrary";
import type { TasteProfile } from "./types";

function subjectOverlap(
  candidateSubjects: string[],
  tasteGenres: Record<string, number>
): number {
  let score = 0;
  const tasteSubjects = Object.keys(tasteGenres).map((g) => genreToSubject(g));

  for (const subject of candidateSubjects) {
    const normalized = subject.toLowerCase();
    for (const [genre, weight] of Object.entries(tasteGenres)) {
      const mapped = genreToSubject(genre);
      if (
        normalized.includes(mapped) ||
        mapped.includes(normalized) ||
        normalized.includes(genre.toLowerCase())
      ) {
        score += weight;
      }
    }
    for (const ts of tasteSubjects) {
      if (normalized.includes(ts) || ts.includes(normalized)) {
        score += tasteGenres[
          Object.keys(tasteGenres).find((g) => genreToSubject(g) === ts) ?? ""
        ] ?? 0;
      }
    }
  }

  return Math.min(score, 1);
}

function authorOverlap(
  author: string,
  tasteAuthors: Record<string, number>
): number {
  const key = author.trim().toLowerCase();
  for (const [name, weight] of Object.entries(tasteAuthors)) {
    if (name.trim().toLowerCase() === key) return weight;
  }
  return 0;
}

export function scoreCandidate(
  candidate: OlSearchResult,
  profile: TasteProfile
): { score: number; reasons: string[] } {
  const genreScore = subjectOverlap(candidate.subjects, profile.genres);
  const authorScore = authorOverlap(candidate.author, profile.authors);
  const raw = 0.7 * genreScore + 0.3 * authorScore;

  const reasons: string[] = [];

  if (genreScore > 0 && profile.topGenres[0]) {
    const pct = Math.round((profile.genres[profile.topGenres[0]] ?? 0) * 100);
    reasons.push(
      `Matches ${profile.topGenres[0]}${pct > 0 ? ` — ${pct}% of your reads` : ""}`
    );
  }

  if (authorScore > 0) {
    const count = Object.entries(profile.authors).find(
      ([name]) => name.trim().toLowerCase() === candidate.author.trim().toLowerCase()
    );
    if (count) {
      reasons.push(`Same author as books you've read`);
    }
  }

  if (reasons.length === 0) {
    reasons.push("Suggested from your reading history");
  }

  return { score: raw, reasons: reasons.slice(0, 3) };
}

export function scoreAndRankCandidates(
  candidates: OlSearchResult[],
  profile: TasteProfile
): Array<{ candidate: OlSearchResult; score: number; reasons: string[] }> {
  const scored = candidates.map((candidate) => {
    const { score, reasons } = scoreCandidate(candidate, profile);
    return { candidate, score, reasons };
  });

  const maxRaw = Math.max(...scored.map((s) => s.score), 0.001);

  return scored
    .map((entry) => ({
      ...entry,
      score: entry.score / maxRaw,
    }))
    .sort((a, b) => b.score - a.score);
}
