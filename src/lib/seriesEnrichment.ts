import { getSeriesInfo, parseSeriesFromTitle, type SeriesInfo } from "./sequels";

const FETCH_TIMEOUT_MS = 2500;
const MAX_ENRICH_PER_REQUEST = 15;
const ENRICH_CONCURRENCY = 5;

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  let index = 0;

  async function worker() {
    while (index < items.length) {
      const current = index++;
      results[current] = await fn(items[current]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => worker())
  );
  return results;
}

export async function enrichSeriesFromBookPage(
  bookId: string
): Promise<SeriesInfo | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(
      `https://www.goodreads.com/book/show/${bookId}`,
      {
        headers: {
          "User-Agent": "ShelfSpin/1.0 (personal book picker)",
        },
        signal: controller.signal,
        next: { revalidate: 86400 },
      }
    );

    if (!response.ok) return null;

    const html = await response.text();

    const structured = parseSeriesFromEmbeddedJson(html);
    if (structured) return structured;

    const ogTitle = html.match(
      /<meta\s+property="og:title"\s+content="([^"]+)"/i
    )?.[1];
    if (ogTitle) {
      const parsed = parseSeriesFromTitle(ogTitle);
      if (parsed) return parsed;
    }

    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function parseSeriesFromEmbeddedJson(html: string): SeriesInfo | null {
  const patterns = [
    /"bookSeries":\[\{"userPosition":"?(\d+(?:\.\d+)?)"?,"series":\{"id":"([^"]+)","title":"([^"]+)"/,
    /"bookSeries":\[\{"userPosition":(\d+(?:\.\d+)?),"series":\{"id":"([^"]+)","title":"([^"]+)"/,
    /"series":\{"id":"([^"]+)","title":"([^"]+)"\}[^}]*"seriesPosition":(\d+(?:\.\d+)?)/,
    /"series":\{"title":"([^"]+)"\}[^}]*"seriesPosition":(\d+(?:\.\d+)?)/,
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (!match) continue;

    const hasSeriesId = pattern === patterns[0] || pattern === patterns[1];
    const hasIdInThirdPattern = pattern === patterns[2];

    const seriesPosition = Number.parseFloat(
      hasIdInThirdPattern ? match[3] : hasSeriesId ? match[1] : match[2]
    );
    const seriesName = (
      hasIdInThirdPattern ? match[2] : hasSeriesId ? match[3] : match[1]
    ).trim();
    const seriesId = hasSeriesId
      ? match[2]
      : hasIdInThirdPattern
        ? match[1]
        : undefined;

    if (!seriesName || Number.isNaN(seriesPosition)) continue;
    return { seriesName, seriesPosition, seriesId };
  }

  return null;
}

export async function enrichBooksMissingSeries<
  T extends {
    id: string;
    title: string;
    rssTitle?: string;
    seriesName?: string;
    seriesPosition?: number;
  },
>(books: T[]): Promise<T[]> {
  const needsEnrichment = books.filter((book) => !getSeriesInfo(book));

  const toEnrich = needsEnrichment.slice(0, MAX_ENRICH_PER_REQUEST);
  const enriched = new Map<string, SeriesInfo>();

  await mapWithConcurrency(toEnrich, ENRICH_CONCURRENCY, async (book) => {
    const series = await enrichSeriesFromBookPage(book.id);
    if (series) enriched.set(book.id, series);
  });

  return books.map((book) => {
    const series = enriched.get(book.id);
    if (!series) return book;
    return {
      ...book,
      seriesName: series.seriesName,
      seriesPosition: series.seriesPosition,
      seriesId: series.seriesId,
    };
  });
}
