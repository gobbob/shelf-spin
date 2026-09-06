import { XMLParser } from "fast-xml-parser";
import type { Book } from "./types";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
});

interface RssItem {
  title?: string;
  author_name?: string;
  link?: string;
  book_image_url?: string;
  book_id?: string;
}

export async function fetchWantToReadFromRss(userId: string): Promise<Book[]> {
  const url = `https://www.goodreads.com/review/list_rss/${userId}?shelf=to-read`;
  const response = await fetch(url, {
    headers: {
      "User-Agent": "ShelfSpin/1.0 (personal book picker)",
    },
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error(
      `Could not fetch Goodreads shelf (HTTP ${response.status}). The profile may be private.`
    );
  }

  const xml = await response.text();
  const parsed = parser.parse(xml);
  const items: RssItem[] = parsed?.rss?.channel?.item ?? [];
  const itemList = Array.isArray(items) ? items : [items];

  return itemList.flatMap((item) => {
    const title = item.title?.trim();
    if (!title) return [];

    const author = item.author_name?.trim() || "Unknown author";
    const goodreadsUrl = item.link?.trim();
    const coverUrl = item.book_image_url?.trim();
    const id = item.book_id?.toString() || title;

    return [
      {
        id,
        title,
        author,
        coverUrl,
        goodreadsUrl,
      } satisfies Book,
    ];
  });
}