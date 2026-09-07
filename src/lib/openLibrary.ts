import type { DiscoverBook } from "./types";

const OL_SEARCH = "https://openlibrary.org/search.json";
const MAX_PER_QUERY = 25;
const ENGLISH_LANG = "eng";

interface OlDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  cover_i?: number;
  subject?: string[];
  isbn?: string[];
  language?: string[];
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

  return {
    id: `openlibrary:${workKey}`,
    workKey,
    title,
    author,
    coverUrl,
    subjects: (doc.subject ?? []).map((s) => s.toLowerCase()),
    isbn: pickIsbn(doc.isbn),
    languages,
  };
}

async function searchOpenLibrary(
  params: Record<string, string>
): Promise<OlSearchResult[]> {
  const url = new URL(OL_SEARCH);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  url.searchParams.set("limit", String(MAX_PER_QUERY));
  if (!params.language) {
    url.searchParams.set("language", ENGLISH_LANG);
  }

  const res = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    next: { revalidate: 3600 },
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

export async function fetchOpenLibraryCandidates(
  subjects: string[],
  authors: string[]
): Promise<OlSearchResult[]> {
  const queries = [
    ...subjects.slice(0, 3).map((subject) => ({ subject })),
    ...authors.slice(0, 1).map((author) => ({ author })),
  ];

  if (queries.length === 0) return [];

  const results = await Promise.allSettled(
    queries.map((q) => searchOpenLibrary(q))
  );

  const merged: OlSearchResult[] = [];
  for (const result of results) {
    if (result.status === "fulfilled") {
      merged.push(...result.value);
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
    score,
    reasons,
    goodreadsSearchUrl: buildGoodreadsSearchUrl(candidate.title, candidate.author),
  };
}
