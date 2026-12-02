import {
  constellationKeyForBook,
  constellationLabelForKey,
  tagConstellationKeys,
} from "./discoverConstellations";
import {
  MIN_GENRE_MATCH_SCORE,
  normalizeSubject,
  tasteGenreMatchScore,
} from "./discoverSubjects";
import type { DiscoverBook } from "./types";

type Point = readonly [x: number, y: number];

type Shape = {
  points: readonly Point[];
  edges: ReadonlyArray<readonly [from: number, to: number]>;
};

const SHAPES: readonly Shape[] = [
  { points: [[50, 48]], edges: [] },
  { points: [[14, 65], [86, 26]], edges: [[0, 1]] },
  { points: [[0, 52], [50, 13], [100, 69]], edges: [[0, 1], [1, 2]] },
  {
    points: [[0, 62], [50, 14], [100, 28], [80, 88]],
    edges: [[0, 1], [1, 2], [1, 3]],
  },
  { points: [[0, 19], [50, 0], [100, 24], [84, 91], [0, 84]], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { points: [[0, 22], [50, 0], [100, 24], [100, 86], [50, 75], [0, 100]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
];

const ALTERNATE_SHAPES: Partial<Record<number, Shape>> = {
  3: { points: [[0, 24], [50, 71], [100, 32]], edges: [[0, 1], [1, 2]] },
  4: {
    points: [[0, 30], [50, 8], [80, 59], [27, 96]],
    edges: [[0, 1], [1, 2], [2, 3]],
  },
  6: {
    points: [[0, 31], [50, 21], [100, 0], [100, 86], [50, 96], [0, 84]],
    edges: [[0, 1], [1, 2], [1, 4], [4, 3], [4, 5]],
  },
};

const CONSTELLATION_COLORS = 6;

export type StargazeConstellation = {
  id: string;
  genreKey: string;
  label: string;
  colorIndex: number;
  stars: Array<{ book: DiscoverBook; x: number; y: number }>;
  edges: Shape["edges"];
};

export function buildStargazeConstellations(
  rankedBooks: DiscoverBook[],
  tasteGenres: string[]
): StargazeConstellation[] {
  const bookGroups = new Map<string, DiscoverBook[]>();

  for (const book of tagConstellationKeys(rankedBooks, tasteGenres)) {
    const key = constellationKeyForBook(book);
    const group = bookGroups.get(key) ?? [];
    group.push(book);
    bookGroups.set(key, group);
  }

  return [...bookGroups].flatMap(([genreKey, books], colorIndex) => {
    const largestShape = SHAPES.length;
    const label = constellationLabelForKey(genreKey, books);

    return Array.from({ length: Math.ceil(books.length / largestShape) }, (_, part) => {
      const start = part * largestShape;
      const regionBooks = books.slice(start, start + largestShape);
      const mirrored = (colorIndex + part) % 2 === 1;
      const size = regionBooks.length;
      const shape = (mirrored && ALTERNATE_SHAPES[size]) || SHAPES[size - 1];

      return {
        id: `${genreKey}/${part}`,
        genreKey,
        label,
        colorIndex: colorIndex % CONSTELLATION_COLORS,
        stars: regionBooks.map((book, index) => {
          const [x, y] = shape.points[index];
          return { book, x: mirrored ? 100 - x : x, y };
        }),
        edges: shape.edges,
      };
    });
  });
}

export function stargazeRelatedGenres(
  book: DiscoverBook,
  primaryGenre: string,
  genres: string[]
): string[] {
  const otherGenres = new Map<string, string>();
  const primary = normalizeSubject(primaryGenre);

  for (const genre of genres) {
    const label = genre.trim();
    const key = normalizeSubject(label);
    if (key && key !== primary && !otherGenres.has(key)) {
      otherGenres.set(key, label);
    }
  }

  const subjects = book.subjects ?? [];
  const subjectSlugs = new Set(subjects.map(normalizeSubject));
  const minimum = Math.max(MIN_GENRE_MATCH_SCORE, tasteGenreMatchScore(subjects, primaryGenre) - 1);

  return [...otherGenres]
    .filter(([slug, label]) => {
      const explicit = subjectSlugs.has(slug) ? 5 : 0;
      return Math.max(explicit, tasteGenreMatchScore(subjects, label)) >= minimum;
    })
    .map(([, label]) => label);
}
