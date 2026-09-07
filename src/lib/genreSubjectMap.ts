/** Goodreads genre label → Open Library subject slug */
const GENRE_TO_SUBJECT: Record<string, string> = {
  fantasy: "fantasy",
  "science fiction": "science_fiction",
  romance: "romance",
  mystery: "detective_stories",
  thriller: "thriller",
  horror: "horror",
  "historical fiction": "historical_fiction",
  nonfiction: "nonfiction",
  biography: "biography",
  memoir: "biography",
  poetry: "poetry",
  "young adult": "young_adult_fiction",
  "children's": "juvenile_fiction",
  classics: "fiction",
  philosophy: "philosophy",
  history: "history",
  "self-help": "self-help",
  business: "business",
  comics: "comic_books",
  "graphic novels": "comic_books",
};

export function genreToSubject(genre: string): string {
  const key = genre.trim().toLowerCase();
  if (GENRE_TO_SUBJECT[key]) return GENRE_TO_SUBJECT[key];
  return key.replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
}

export function genresToSubjects(genres: string[]): string[] {
  const seen = new Set<string>();
  for (const genre of genres) {
    const subject = genreToSubject(genre);
    if (subject) seen.add(subject);
  }
  return Array.from(seen);
}

/** Preset constellation chips for cold-start picker */
export const CONSTELLATION_PRESETS: { label: string; slug: string }[] = [
  { label: "Fantasy", slug: "fantasy" },
  { label: "Science Fiction", slug: "science_fiction" },
  { label: "Romance", slug: "romance" },
  { label: "Mystery", slug: "detective_stories" },
  { label: "Horror", slug: "horror" },
  { label: "Historical Fiction", slug: "historical_fiction" },
  { label: "Literary Fiction", slug: "fiction" },
  { label: "Nonfiction", slug: "nonfiction" },
  { label: "Biography", slug: "biography" },
  { label: "Young Adult", slug: "young_adult_fiction" },
];
