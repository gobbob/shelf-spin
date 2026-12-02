import { CONSTELLATION_PRESETS, genreToSubject } from "./genreSubjectMap";

/** Subjects too broad to use as a constellation genre. */
const BLOCKED_SUBJECTS = new Set([
  "fiction",
  "literature",
  "literary_fiction",
  "english_literature",
  "american_literature",
  "books",
  "general",
  "novels",
  "novel",
  "audiobooks",
  "audiobook",
  "accessible_book",
  "protected_daisy",
  "large_type_books",
  "in_library",
  "contemporary",
  "adult",
  "prose",
  "stories",
  "short_stories",
]);

const KNOWN_SUBJECTS = new Set(
  CONSTELLATION_PRESETS.map((preset) => preset.slug)
);

const GENRE_ALIASES: Record<string, string[]> = {
  detective_stories: ["detective", "mystery", "mysteries", "crime_fiction"],
  juvenile_fiction: ["childrens_fiction", "childrens_literature"],
  thriller: ["thrillers", "suspense_fiction"],
};

const CATALOG_GENRES = [
  ...CONSTELLATION_PRESETS.filter(({ slug }) => slug !== "fiction").map(({ label }) => label),
  "Thriller",
  "Children's",
];

/** Minimum tasteGenreMatchScore to claim a genre. */
export const MIN_GENRE_MATCH_SCORE = 3;
export const MAX_GENRE_MATCH_SCORE = 7;

export function normalizeSubject(subject: string): string {
  return subject.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

export function isBlockedSubject(subject: string): boolean {
  return BLOCKED_SUBJECTS.has(normalizeSubject(subject));
}

function subjectSpecificity(slug: string): number {
  const parts = slug.split("_").filter(Boolean);
  let score = parts.length * 12 + slug.length;
  if (KNOWN_SUBJECTS.has(slug)) score += 24;
  return score;
}

/** Pick the most useful OL subject — skip catch-all "fiction". */
export function pickDiscoverySubject(subjects: string[] | undefined): string {
  if (!subjects?.length) return "misc";

  const normalized = subjects.map(normalizeSubject).filter(Boolean);
  const specific = normalized.filter((slug) => !isBlockedSubject(slug));

  const [knownGenre] = catalogTasteGenres(specific, 1);
  if (knownGenre) return genreToSubject(knownGenre);

  if (specific.length > 0) {
    return [...specific].sort(
      (a, b) => subjectSpecificity(b) - subjectSpecificity(a)
    )[0];
  }

  return normalized[0] ?? "misc";
}

export function tasteGenreConstellationKey(genre: string): string {
  return `genre:${normalizeSubject(genre)}`;
}

function subjectsOverlap(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 4 || b.length < 4) return false;
  if (a.startsWith(`${b}_`) || b.startsWith(`${a}_`)) return true;
  if (a.endsWith(`_${b}`) || b.endsWith(`_${a}`)) return true;
  if (a.includes(`_${b}_`) || b.includes(`_${a}_`)) return true;
  return false;
}

/** Score how well book subjects fit a taste genre (0 = no fit). */
export function tasteGenreMatchScore(
  subjects: string[],
  genre: string
): number {
  const terms = genreMatchTerms(genre);
  return scoreSubjectTerms(subjects.map(normalizeSubject), terms);
}

function genreMatchTerms(genre: string): Set<string> {
  const slug = genreToSubject(genre);
  return new Set([normalizeSubject(slug), normalizeSubject(genre), ...(GENRE_ALIASES[slug] ?? [])]);
}

function scoreSubjectTerms(subjects: string[], terms: Set<string>): number {
  let score = 0;
  const names = [...terms];
  const primaryHeadings = new Set<string>();

  for (const subject of subjects) {
    if (!subject || BLOCKED_SUBJECTS.has(subject)) continue;

    const heading = subject.match(/^(?:(?:young_adult|juvenile)_)?(?:fiction|nonfiction)_(.+)$/)?.[1];
    if (heading && names.some((term) => heading === term || heading.startsWith(`${term}_`))) {
      if (!heading.endsWith("_general")) primaryHeadings.add(heading);
      score = Math.max(score, 6.25);
    } else if (heading && names.some((term) => subjectsOverlap(heading, term))) {
      score = Math.max(score, 6);
    } else if (terms.has(subject)) {
      score = Math.max(score, 5);
    } else if (score < 4 && names.some((term) => subjectsOverlap(subject, term))) {
      score = 4;
    }
  }

  if (primaryHeadings.size > 1) return MAX_GENRE_MATCH_SCORE;
  if (primaryHeadings.size === 1) return 6.75;
  return score;
}

const CATALOG_GENRE_TERMS = CATALOG_GENRES.map((genre) => ({ genre, terms: genreMatchTerms(genre) }));

export function catalogTasteGenres(subjects: string[], limit = 3): string[] {
  const tags = subjects.map(normalizeSubject);
  const ranked = CATALOG_GENRE_TERMS
    .map(({ genre, terms }) => ({ genre, score: scoreSubjectTerms(tags, terms) }))
    .sort((a, b) => b.score - a.score);
  const minimum = Math.max(MIN_GENRE_MATCH_SCORE, ranked[0].score - 1);

  return ranked
    .filter(({ score }) => score >= minimum)
    .slice(0, limit)
    .map(({ genre }) => genre);
}

function bestGenreMatch(
  subjects: string[],
  tasteGenres: string[]
): { genre: string; score: number } | null {
  let best: { genre: string; score: number } | null = null;

  for (const genre of tasteGenres) {
    const score = scoreSubjectTerms(subjects, genreMatchTerms(genre));
    if (!best || score > best.score) {
      best = { genre, score };
    }
  }

  return best;
}

/**
 * Map a book onto a taste genre only when subjects support it.
 * Ignores search provenance when OL lists specific unrelated subjects.
 */
export function findMatchingTasteGenre(
  subjects: string[] | undefined,
  tasteGenres: string[],
  searchSubject?: string
): string | null {
  if (!tasteGenres.length) return null;

  const specific = (subjects ?? [])
    .map(normalizeSubject)
    .filter((subject) => subject && !isBlockedSubject(subject));

  if (specific.length > 0) {
    const match = bestGenreMatch(specific, tasteGenres);
    if (match && match.score >= MIN_GENRE_MATCH_SCORE) return match.genre;
    return null;
  }

  if (searchSubject) {
    const match = bestGenreMatch(
      [normalizeSubject(searchSubject)],
      tasteGenres
    );
    if (match && match.score >= MIN_GENRE_MATCH_SCORE) return match.genre;
  }

  return null;
}

/** All taste genres a book confidently matches. */
export function findAllMatchingTasteGenres(
  subjects: string[] | undefined,
  tasteGenres: string[]
): string[] {
  const matches: string[] = [];
  for (const genre of tasteGenres) {
    if (findMatchingTasteGenre(subjects, [genre]) === genre) {
      matches.push(genre);
    }
  }
  return matches;
}

/** @returns genre index, or -1 when no confident match */
export function assignTasteGenreIndex(
  subjects: string[] | undefined,
  tasteGenres: string[],
  searchSubject?: string
): number {
  const genre = findMatchingTasteGenre(subjects, tasteGenres, searchSubject);
  if (!genre) return -1;
  return tasteGenres.indexOf(genre);
}

export function assignTasteGenreSlug(
  subjects: string[] | undefined,
  tasteGenres: string[]
): string | null {
  const genre = findMatchingTasteGenre(subjects, tasteGenres);
  return genre ? genreToSubject(genre) : null;
}

export function constellationKeyForTasteGenres(
  subjects: string[] | undefined,
  tasteGenres: string[],
  searchSubject?: string
): string | null {
  const genre = findMatchingTasteGenre(subjects, tasteGenres, searchSubject);
  return genre ? tasteGenreConstellationKey(genre) : null;
}

export function tasteGenreLabel(slug: string): string {
  const preset = CONSTELLATION_PRESETS.find((entry) => entry.slug === slug);
  if (preset) return preset.label;
  return slug
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
