import type { OlSearchResult } from "./openLibrary";
import type { Book } from "./types";

export function normalizeTitleAuthor(title: string, author: string): string {
  const t = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const a = author
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return `${t}|${a}`;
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
    (c) => !shelfKeys.has(normalizeTitleAuthor(c.title, c.author))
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
