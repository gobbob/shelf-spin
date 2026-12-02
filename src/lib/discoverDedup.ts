import type { OlSearchResult } from "./openLibrary";
import { getSeriesInfo, normalizeSeriesName } from "./sequels";
import type { Book } from "./types";

function normalizeText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeAuthor(author: string): string {
  const name = normalizeText(author);
  if (name === "unknown author") return "";

  return name.replace(/\b(?:[a-z] )+[a-z]\b/g, (initials) => initials.replaceAll(" ", ""));
}

export function normalizeTitleAuthor(title: string, author: string): string {
  return `${normalizeText(title)}|${normalizeAuthor(author)}`;
}

export function shelfMatchKeys(books: Book[]): Set<string> {
  const keys = new Set<string>();
  for (const book of books) {
    keys.add(normalizeTitleAuthor(book.title, book.author));
  }
  return keys;
}

export function dedupeEditions(candidates: OlSearchResult[]): OlSearchResult[] {
  const byWork = new Map<string, OlSearchResult>();

  for (const candidate of candidates) {
    const key = candidate.workKey;
    const existing = byWork.get(key);
    if (!existing) {
      byWork.set(key, candidate);
      continue;
    }
    const existingScore =
      (existing.isbn ? 2 : 0) + (existing.coverUrl ? 1 : 0);
    const candidateScore =
      (candidate.isbn ? 2 : 0) + (candidate.coverUrl ? 1 : 0);
    if (candidateScore > existingScore) {
      byWork.set(key, candidate);
    }
  }

  return Array.from(byWork.values());
}

export function excludeByWorkKey(
  candidates: OlSearchResult[],
  excludedWorkKeys: Set<string>
): OlSearchResult[] {
  if (excludedWorkKeys.size === 0) return candidates;
  return candidates.filter((c) => !excludedWorkKeys.has(c.workKey));
}

export function excludeOnShelf(
  candidates: OlSearchResult[],
  shelfKeys: Set<string>
): OlSearchResult[] {
  return candidates.filter(
    (c) => !shelfKeys.has(normalizeTitleAuthor(c.title, c.author)) &&
      !shelfKeys.has(normalizeTitleAuthor(c.title, ""))
  );
}

export function excludeDismissed(
  candidates: OlSearchResult[],
  dismissedIds: string[]
): OlSearchResult[] {
  if (dismissedIds.length === 0) return candidates;
  const dismissed = new Set(dismissedIds);
  return candidates.filter((c) => !dismissed.has(c.id));
}

const CONTINUATION_PATTERNS = [
  /\b(?:sequel|follow[- ]up|finale)\s+(?:to|of)\b/i,
  /\bconclusion to [^.!?\n]{0,100}\b(?:trilogy|saga|series)\b/i,
  /\bin this [^.!?\n]{0,65}\bsequel\b/i,
  /\b(?:second|third|fourth|fifth|final|concluding)\s+(?:book|novel|volume|installment|entry)\s+(?:in|of)\b/i,
  /\b(?:book|volume|part)\s*#?\s*(?:[2-9]|\d{2,})\s+(?:of|in)\b/i,
  /\s(?:[2-9]|[1-9]\d+)\s*\((?:light novel|manga)\)\s*$/im,
];
const SEQUEL_ANNOUNCEMENT = /\b(?:don['’]t miss|look for|also available|read the)\b[^.!?\n]{0,100}\bsequel\s*[:,]\s*([^.!?\n]+)/gi;

export function excludeUnreadySeries(
  candidates: OlSearchResult[],
  readBooks: Book[],
  catalog: OlSearchResult[] = candidates
): OlSearchResult[] {
  const readTitles = shelfMatchKeys(readBooks);
  const readThrough = new Map<string, number>();

  for (const book of readBooks) {
    const series = getSeriesInfo(book);
    const author = normalizeAuthor(book.author);
    if (!series || !author) continue;

    const key = `${normalizeSeriesName(series.seriesName)}|${author}`;
    readThrough.set(key, Math.max(readThrough.get(key) ?? 0, series.seriesPosition));
  }

  const announcedSequels = new Map<string, string[]>();
  for (const { author, description, title } of catalog) {
    if (!description || readTitles.has(normalizeTitleAuthor(title, author))) continue;

    const announced = [...description.matchAll(SEQUEL_ANNOUNCEMENT)].map((match) => normalizeText(match[1]));
    if (!announced.length) continue;

    const key = normalizeAuthor(author);
    announcedSequels.set(key, [...(announcedSequels.get(key) ?? []), ...announced]);
  }

  return candidates.filter(({ series, author, title, description, subtitle }) => {
    const authorKey = normalizeAuthor(author);
    if (series) {
      const key = `${normalizeSeriesName(series.seriesName)}|${authorKey}`;
      return series.seriesPosition <= 1 || (readThrough.get(key) ?? 0) >= series.seriesPosition - 1;
    }

    const text = [title, subtitle, description].filter(Boolean).join("\n");
    if (/\b(?:standalone|stand-alone|stand alone)\s+(?:sequel|novel)\b/i.test(text)) return true;

    const normalizedTitle = normalizeText(title);
    if (announcedSequels.get(authorKey)?.some((name) => name === normalizedTitle)) return false;

    const continuation = CONTINUATION_PATTERNS.map((pattern) => pattern.exec(text)).find(Boolean);
    if (!continuation) return true;

    const reference = normalizeText(text.slice(continuation.index + continuation[0].length, continuation.index + 160));
    return readBooks.some((book) => {
      const readTitle = normalizeText(book.title);
      return readTitle.length > 3 && normalizeAuthor(book.author) === authorKey &&
        ` ${reference} `.includes(` ${readTitle} `);
    });
  });
}

export function isDiscoveryEdition({ title, subtitle, subjects }: OlSearchResult, includesChildrensBooks: boolean): boolean {
  const name = [title, subtitle].filter(Boolean).join(" ");
  if (/\b(?:character encyclopedia|sneak peek|chapter sampler|study guide|summary and analysis|boxed set)\b/i.test(name) ||
    subjects.some((subject) => /^(?:book_set|sneak peek|study guides?)$/i.test(subject))) return false;

  const forChildren = subjects.some((subject) => /^(?:children['’]s|juvenile) fiction\b/i.test(subject));
  const forOlderReaders = subjects.some((subject) => /^(?:young adult fiction|fiction\s*[,/])/i.test(subject));
  return includesChildrensBooks || !forChildren || forOlderReaders;
}
