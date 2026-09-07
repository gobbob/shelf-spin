import {
  BOOK_FETCH_BATCH_DELAY_MS,
  BOOK_FETCH_CONCURRENCY,
  fetchGoodreadsUrl,
  MAX_BOOK_ENRICH_PER_REQUEST,
  mapInRateLimitedBatches,
} from "./goodreadsFetch";
import { getSeriesInfo, parseSeriesFromTitle, type SeriesInfo } from "./sequels";

export async function enrichSeriesFromBookPage(
  bookId: string
): Promise<SeriesInfo | null> {
  const response = await fetchGoodreadsUrl(
    `https://www.goodreads.com/book/show/${bookId}`,
    { next: { revalidate: 86400 } }
  );

  if (!response.ok) return null;

  const html = await response.text();
  const structured = parseSeriesFromBookPageHtml(html);
  if (structured) return structured;

  const ogTitle = html.match(
    /<meta\s+property="og:title"\s+content="([^"]+)"/i
  )?.[1];
  if (ogTitle) {
    return parseSeriesFromTitle(ogTitle);
  }

  return null;
}

export function parseSeriesFromBookPageHtml(html: string): SeriesInfo | null {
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
  const toEnrich = needsEnrichment.slice(0, MAX_BOOK_ENRICH_PER_REQUEST);
  const enriched = new Map<string, SeriesInfo>();

  await mapInRateLimitedBatches(
    toEnrich,
    BOOK_FETCH_CONCURRENCY,
    BOOK_FETCH_BATCH_DELAY_MS,
    async (book) => {
      const series = await enrichSeriesFromBookPage(book.id);
      if (series) enriched.set(book.id, series);
    }
  );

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
