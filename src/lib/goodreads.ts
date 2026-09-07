import { XMLParser } from "fast-xml-parser";
import { enrichBooksFromPages } from "./bookPageEnrichment";
import { resolveCoverUrl } from "./covers";
import {
  fetchGoodreadsUrl,
  RSS_PAGE_DELAY_MS,
  sleep,
} from "./goodreadsFetch";
import { parseSeriesFromTitle, displayTitle } from "./sequels";
import { textContent } from "./xml";
import type { Book } from "./types";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
});

const PAGE_SIZE = 100;
const MAX_PAGES = 50;
export const ALL_SHELF_FEED = "#ALL#";

interface RssItem {
  title?: unknown;
  author_name?: unknown;
  link?: unknown;
  book_image_url?: unknown;
  book_medium_image_url?: unknown;
  book_large_image_url?: unknown;
  book_id?: unknown;
  user_shelves?: unknown;
}

function parseUserShelves(item: RssItem): string[] {
  const raw = textContent(item.user_shelves);
  if (!raw) return [];
  return raw
    .split(",")
    .map((shelf) => shelf.trim())
    .filter(Boolean);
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
    const shelves = parseUserShelves(item);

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
        shelves: shelves.length > 0 ? shelves : undefined,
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
  const response = await fetchGoodreadsUrl(url, {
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

async function fetchRssShelfPages(
  userId: string,
  shelf: string,
  fresh = false,
  maxPages = MAX_PAGES
): Promise<Book[]> {
  const byId = new Map<string, Book>();
  let page = 1;

  while (page <= maxPages) {
    const books = await fetchRssPage(userId, shelf, page, fresh);

    for (const book of books) {
      byId.set(book.id, book);
    }

    if (books.length < PAGE_SIZE) break;
    page++;
    if (page <= maxPages) await sleep(RSS_PAGE_DELAY_MS);
  }

  return Array.from(byId.values());
}

export async function fetchShelfFromRss(
  userId: string,
  shelf = "to-read",
  enrichSeries = true,
  fresh = false,
  enrichGenres = true
): Promise<Book[]> {
  const books = await fetchRssShelfPages(userId, shelf, fresh);

  try {
    return await enrichBooksFromPages(books, enrichSeries, enrichGenres);
  } catch {
    return books;
  }
}

/** RSS only — no book-page enrichment (for cross-shelf gap scans). */
export async function fetchShelfFromRssLight(
  userId: string,
  shelf: string,
  fresh = false,
  maxPages = MAX_PAGES
): Promise<Book[]> {
  return fetchRssShelfPages(userId, shelf, fresh, maxPages);
}

export async function fetchAllShelfFeed(
  userId: string,
  fresh = false
): Promise<Book[]> {
  return fetchRssShelfPages(userId, ALL_SHELF_FEED, fresh);
}

/** @deprecated use fetchShelfFromRss */
export async function fetchWantToReadFromRss(userId: string): Promise<Book[]> {
  return fetchShelfFromRss(userId, "to-read");
}
