import { excerptBlurb } from "./discoverBlurb";
import { recentPublicationStart } from "./discoverPublication";
import type { ReadingTopic } from "./discoverTopics";
import { parseSeriesFromTitle, type SeriesInfo } from "./sequels";
import type { Book, DiscoverBook } from "./types";

const OL_SEARCH = "https://openlibrary.org/search.json";
const CANDIDATE_FIELDS = [
  "key", "title", "author_name", "cover_i", "subject", "isbn", "language", "first_publish_year",
  "ratings_average", "ratings_count", "series_name", "series_position", "subtitle", "work.description",
].join(",");
const MAX_PER_QUERY = 25;
const MAX_CANDIDATE_QUERIES = 8;
const ENGLISH_LANG = "eng";

interface OlDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  cover_i?: number;
  subject?: string[];
  isbn?: string[];
  language?: string[];
  first_publish_year?: number;
  ratings_average?: number;
  ratings_count?: number;
  series_name?: string[];
  series_position?: string[];
  subtitle?: string;
  description?: string | null;
}

interface OlSearchResponse {
  docs?: OlDoc[];
}

export interface OlSearchResult {
  id: string;
  workKey: string;
  title: string;
  author: string;
  coverUrl?: string;
  subjects: string[];
  isbn?: string;
  languages: string[];
  firstPublishedYear?: number;
  rating?: number;
  ratingCount?: number;
  series?: SeriesInfo;
  subtitle?: string;
  description?: string;
  /** OL subject query that surfaced this result. */
  searchSubject?: string;
  /** OL author query that surfaced this result. */
  searchQueryAuthor?: string;
}

export function normalizeWorkKey(key?: string): string | null {
  if (!key) return null;
  const trimmed = key.replace(/^\//, "");
  if (trimmed.startsWith("works/")) return trimmed;
  return null;
}

export function isEnglishLanguage(languages: string[]): boolean {
  if (languages.length === 0) return true;
  return languages.includes(ENGLISH_LANG);
}

function pickIsbn(isbns?: string[]): string | undefined {
  if (!isbns?.length) return undefined;
  const isbn13 = isbns.find((v) => v.length === 13);
  return isbn13 ?? isbns[0];
}

function normalizeDoc(doc: OlDoc): OlSearchResult | null {
  const workKey = normalizeWorkKey(doc.key);
  const title = doc.title?.trim();
  const author = doc.author_name?.[0]?.trim();
  const languages = doc.language ?? [];
  if (!workKey || !title || !author) return null;
  if (!isEnglishLanguage(languages)) return null;

  const coverUrl = doc.cover_i
    ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
    : undefined;
  const year = doc.first_publish_year;
  const firstPublishedYear = year && Number.isInteger(year) && year > 0 ? year : undefined;
  const position = Number(doc.series_position?.[0]);
  const seriesName = doc.series_name?.[0]?.trim();
  const parsedTitle = parseSeriesFromTitle(title) ??
    (doc.subtitle ? parseSeriesFromTitle(`${title}, ${doc.subtitle}`) : null);
  const series = doc.series_name?.length === 1 && doc.series_position?.length === 1 &&
    seriesName && Number.isFinite(position) && position >= 1
    ? { seriesName, seriesPosition: position }
    : parsedTitle ?? undefined;

  return {
    id: `openlibrary:${workKey}`,
    workKey,
    title,
    author,
    coverUrl,
    subjects: (doc.subject ?? []).map((s) => s.toLowerCase()),
    isbn: pickIsbn(doc.isbn),
    languages,
    firstPublishedYear,
    rating: doc.ratings_average,
    ratingCount: doc.ratings_count,
    series,
    subtitle: doc.subtitle,
    description: doc.description ?? undefined,
  };
}

async function searchOpenLibrary(
  params: Record<string, string>,
  limit = MAX_PER_QUERY
): Promise<OlSearchResult[]> {
  const url = new URL(OL_SEARCH);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("fields", CANDIDATE_FIELDS);
  if (!params.language) {
    url.searchParams.set("language", ENGLISH_LANG);
  }

  const res = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(6000),
  });

  if (!res.ok) {
    throw new Error(`Open Library search failed (${res.status})`);
  }

  const data = (await res.json()) as OlSearchResponse;
  return (data.docs ?? [])
    .map(normalizeDoc)
    .filter((book): book is OlSearchResult => book != null);
}

/** Resolve OL work key for a shelf book (English edition preferred). */
export async function lookupWorkKeyByTitleAuthor(
  title: string,
  author: string
): Promise<string | null> {
  const url = new URL(OL_SEARCH);
  url.searchParams.set("title", title);
  url.searchParams.set("author", author);
  url.searchParams.set("limit", "3");
  url.searchParams.set("language", ENGLISH_LANG);

  const res = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    next: { revalidate: 3600 },
  });

  if (!res.ok) return null;

  const data = (await res.json()) as OlSearchResponse;
  for (const doc of data.docs ?? []) {
    const workKey = normalizeWorkKey(doc.key);
    const languages = doc.language ?? [];
    if (workKey && isEnglishLanguage(languages)) return workKey;
  }

  return null;
}

export async function searchBySubject(subject: string): Promise<OlSearchResult[]> {
  return searchOpenLibrary({ subject });
}

export async function searchByAuthor(author: string): Promise<OlSearchResult[]> {
  return searchOpenLibrary({ author });
}

function searchPhrase(text: string): string {
  return `"${text.replace(/[\\"]/g, "\\$&")}"`;
}

export function searchReadingWorks(books: ReadonlyArray<Pick<Book, "title" | "author">>): Promise<OlSearchResult[]> {
  const q = books.map(({ title, author }) =>
    `(title:${searchPhrase(title)} AND author:${searchPhrase(author)})`
  ).join(" OR ");

  return q ? searchOpenLibrary({ q }) : Promise.resolve([]);
}

export async function fetchOpenLibraryCandidates(
  subjects: string[],
  authors: string[] = [],
  topics: ReadingTopic[] = [],
  year = new Date().getUTCFullYear()
): Promise<OlSearchResult[]> {
  const affinities = subjects.length > 0
    ? subjects.slice(0, 5).map((subject) => ({
        q: subject === "detective_stories"
          ? '(subject:"detective stories" OR subject:"mystery" OR subject:"mysteries & detective stories")'
          : `subject:${searchPhrase(subject.replaceAll("_", " "))}`,
        subject,
      }))
    : authors.slice(0, 5).map((author) => ({ q: `author:${searchPhrase(author)}`, author }));
  if (affinities.length === 0) return [];

  const publicationRange = `first_publish_year:[${recentPublicationStart(year)} TO ${year}]`;
  const groups = affinities.slice(0, 2).map((affinity) => [affinity]);
  if (affinities.length > 2) groups.push(affinities.slice(2));

  type Search = { q: string; limit: number; subject?: string; author?: string; sort?: string };
  const unrestricted = affinities.map((entry) => ({ ...entry, limit: 32 }));
  const recent = groups.map((group) => {
    const q = group.map((entry) => entry.q).join(" OR ");
    const provenance = group.length === 1 ? group[0] : {};
    return { ...provenance, q: `(${q}) AND ${publicationRange}`, sort: "readinglog", limit: group.length * 28 };
  });
  const queries: Search[] = [...unrestricted, ...recent];

  const authorQueries = subjects.length > 0 ? authors.slice(0, 3).map((author) => `author:${searchPhrase(author)}`) : [];
  const topicQueries = topics.slice(0, 6).map(({ subject }) => `subject:${searchPhrase(subject)}`);
  const extraQueries = [...topicQueries, ...authorQueries];
  if (extraQueries.length && queries.length < MAX_CANDIDATE_QUERIES) {
    queries.push({ q: extraQueries.join(" OR "), limit: 40 });
  }

  const results = await Promise.allSettled(
    queries.map(({ q, sort, limit }) => searchOpenLibrary(sort ? { q, sort } : { q }, limit))
  );

  const merged: OlSearchResult[] = [];
  const seen = new Set<string>();
  for (let index = 0; index < results.length; index++) {
    const result = results[index];
    if (result.status !== "fulfilled") continue;
    const query = queries[index];

    for (const book of result.value) {
      if (seen.has(book.workKey)) continue;
      seen.add(book.workKey);
      merged.push({
        ...book,
        searchSubject: query.subject ?? book.searchSubject,
        searchQueryAuthor: query.author ?? book.searchQueryAuthor,
      });
    }
  }

  return merged;
}

export function buildGoodreadsSearchUrl(title: string, author: string): string {
  const q = encodeURIComponent(`${title} ${author}`);
  return `https://www.goodreads.com/search?q=${q}`;
}

export function toDiscoverBook(
  candidate: OlSearchResult,
  score: number,
  reasons: string[]
): DiscoverBook {
  return {
    id: candidate.id,
    source: "openlibrary",
    title: candidate.title,
    author: candidate.author,
    coverUrl: candidate.coverUrl,
    subjects: candidate.subjects,
    isbn: candidate.isbn,
    firstPublishedYear: candidate.firstPublishedYear,
    blurb: excerptBlurb(candidate.description),
    score,
    reasons,
    goodreadsSearchUrl: buildGoodreadsSearchUrl(candidate.title, candidate.author),
  };
}
