import type { Book } from "./types";

export interface SeriesInfo {
  seriesName: string;
  seriesPosition: number;
  seriesId?: string;
}

const SERIES_PATTERNS = [
  /^(.+?)\s+\(([^,()]+),\s*#\s*(\d+(?:\.\d+)?)\)\s*$/,
  /^(.+?)\s+\(([^,()]+),\s*book\s+(\d+(?:\.\d+)?)\)\s*$/i,
  /^(.+?)\s+\(([^,()]+),\s*(\d+(?:\.\d+)?)\)\s*$/,
  /^(.+?)\s+\(([^#()]+)\s*#\s*(\d+(?:\.\d+)?)\)\s*$/,
];

/** Parse Goodreads titleComplete-style strings from RSS titles. */
export function parseSeriesFromTitle(title: string): SeriesInfo | null {
  for (const pattern of SERIES_PATTERNS) {
    const match = title.match(pattern);
    if (!match) continue;

    const seriesName = match[2].trim();
    const seriesPosition = Number.parseFloat(match[3]);
    if (!seriesName || Number.isNaN(seriesPosition)) continue;

    return { seriesName, seriesPosition };
  }

  return null;
}

export function displayTitle(title: string): string {
  for (const pattern of SERIES_PATTERNS) {
    const match = title.match(pattern);
    if (match) return match[1].trim();
  }
  return title;
}

export function normalizeSeriesName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/^the\s+/, "")
    .replace(/\s+series$/i, "")
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function seriesKey(info: SeriesInfo): string {
  if (info.seriesId) return `id:${info.seriesId}`;
  return normalizeSeriesName(info.seriesName);
}

export function getSeriesInfo(
  book: Pick<Book, "title" | "rssTitle" | "seriesName" | "seriesPosition" | "seriesId">
): SeriesInfo | null {
  if (book.seriesName != null && book.seriesPosition != null) {
    return {
      seriesName: book.seriesName,
      seriesPosition: book.seriesPosition,
      seriesId: book.seriesId,
    };
  }

  const rssTitle = book.rssTitle ?? book.title;
  const parsed = parseSeriesFromTitle(rssTitle);
  if (!parsed) return null;

  return {
    ...parsed,
    seriesId: book.seriesId,
  };
}

/**
 * Keep one book per series: the lowest volume on the shelf.
 * Later volumes are hidden when any earlier volume in the same series is listed.
 */
export function filterSequels(books: Book[]): Book[] {
  const bySeries = new Map<string, { book: Book; seriesPosition: number }[]>();
  const standalone: Book[] = [];

  for (const book of books) {
    const series = getSeriesInfo(book);
    if (!series) {
      standalone.push(book);
      continue;
    }

    const key = seriesKey(series);
    const group = bySeries.get(key) ?? [];
    group.push({ book, seriesPosition: series.seriesPosition });
    bySeries.set(key, group);
  }

  const kept = [...standalone];

  for (const group of bySeries.values()) {
    const earliest = group.reduce((min, entry) =>
      entry.seriesPosition < min.seriesPosition ? entry : min
    );
    kept.push(earliest.book);
  }

  return kept;
}

export function countFilteredSequels(books: Book[]): number {
  return books.length - filterSequels(books).length;
}
