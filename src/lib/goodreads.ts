import { XMLParser } from "fast-xml-parser";
import { resolveCoverUrl } from "./covers";
import { parseSeriesFromTitle, displayTitle } from "./sequels";
import { enrichBooksWithGenres } from "./genreEnrichment";
import { enrichBooksMissingSeries } from "./seriesEnrichment";
import { textContent } from "./xml";
import type { Book } from "./types";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
});

const PAGE_SIZE = 100;
const MAX_PAGES = 50;

interface RssItem {
  title?: unknown;
  author_name?: unknown;
  link?: unknown;
  book_image_url?: unknown;
  book_medium_image_url?: unknown;
  book_large_image_url?: unknown;
  book_id?: unknown;
}

function parseRssItems(xml: string): Book[] {
  const parsed = parser.parse(xml);
  const items: RssItem[] = parsed?.rss?.channel?.item ?? [];
  const itemList = Array.isArray(items) ? items : items ? [items] : [];

  return itemList.flatMap((item) => {
    const rawTitle = textContent(item.title);
    if (!rawTitle) return [];

    const author = textContent(item.author_name) || "Unknown author";
    const goodreadsUrl = textContent(item.link);
    const coverUrl = resolveCoverUrl(
      item.book_large_image_url,
      item.book_medium_image_url,
      item.book_image_url
    );
    const id = textContent(item.book_id) || rawTitle;

    const series = parseSeriesFromTitle(rawTitle);

    return [
      {
        id,
        title: displayTitle(rawTitle),
        rssTitle: rawTitle,
        author,
        coverUrl,
        goodreadsUrl,
        seriesName: series?.seriesName,
        seriesPosition: series?.seriesPosition,
      } satisfies Book,
    ];
  });
}

async function fetchRssPage(
  userId: string,
  shelf: string,
  page: number,
  fresh = false
): Promise<Book[]> {
  const url = `https://www.goodreads.com/review/list_rss/${userId}?shelf=${encodeURIComponent(shelf)}&page=${page}`;
  const response = await fetch(url, {
    headers: {
      "User-Agent": "ShelfSpin/1.0 (personal book picker)",
    },
    ...(fresh ? { cache: "no-store" } : { next: { revalidate: 3600 } }),
  });

  if (!response.ok) {
    throw new Error(
      `Could not fetch Goodreads shelf (HTTP ${response.status}). The profile may be private.`
    );
  }

  const xml = await response.text();
  return parseRssItems(xml);
}

export async function fetchShelfFromRss(
  userId: string,
  shelf = "to-read",
  enrichSeries = true,
  fresh = false,
  enrichGenres = true
): Promise<Book[]> {
  const byId = new Map<string, Book>();
  let page = 1;

  while (page <= MAX_PAGES) {
    const books = await fetchRssPage(userId, shelf, page, fresh);

    for (const book of books) {
      byId.set(book.id, book);
    }

    if (books.length < PAGE_SIZE) break;
    page++;
  }

  let books = Array.from(byId.values());

  if (enrichSeries) {
    try {
      books = await enrichBooksMissingSeries(books);
    } catch {
      // keep RSS-only series hints
    }
  }

  if (!enrichGenres) return books;

  try {
    return await enrichBooksWithGenres(books);
  } catch {
    return books;
  }
}

/** @deprecated use fetchShelfFromRss */
export async function fetchWantToReadFromRss(userId: string): Promise<Book[]> {
  return fetchShelfFromRss(userId, "to-read");
}
