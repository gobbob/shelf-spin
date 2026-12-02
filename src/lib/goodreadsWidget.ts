import { createHash } from "node:crypto";
import { XMLParser } from "fast-xml-parser";
import { resolveCoverUrl } from "./covers";
import { fetchGoodreadsUrl } from "./goodreadsFetch";
import { displayTitle, parseSeriesFromTitle } from "./sequels";
import type { Book } from "./types";
import { textContent } from "./xml";

const GOODREADS = "https://www.goodreads.com";
const WIDGET_LIMITS = { custom: 100, grid: 200 } as const;
const WIDGET_ROOT_CLASSES = {
  custom: "gr_custom_container_",
  grid: "gr_grid_container",
} as const;
const WIDGET_ROW_CLASSES = {
  custom: "gr_custom_each_container_",
  grid: "gr_grid_book_container",
} as const;

const parser = new XMLParser({
  ignoreAttributes: false,
  htmlEntities: true,
  parseTagValue: false,
});

type WidgetStyle = keyof typeof WIDGET_LIMITS;
type WidgetOrder = "a" | "d";
type WidgetBooks = Map<string, Book>;

interface WidgetLink {
  "@_href"?: string;
  "@_title"?: string;
  img?: { "@_src"?: string };
}

interface WidgetDiv {
  "@_class"?: string;
  a?: WidgetLink;
  div?: WidgetDiv | WidgetDiv[];
}

function childDivs(div: WidgetDiv): WidgetDiv[] {
  if (!div.div) return [];
  return Array.isArray(div.div) ? div.div : [div.div];
}

function parseWidgetBooks(
  source: string,
  style: WidgetStyle,
  shelf: string
): WidgetBooks {
  // Goodreads sends HTML in a JavaScript string. Read the string as data.
  const encoded = source.match(/^\s*var widget_code\s*=\s*'(.*)'[ \t]*;?[ \t]*$/m)?.[1];
  if (encoded === undefined) throw new Error("Goodreads returned an invalid shelf widget.");

  const escapes: Record<string, string> = { n: "\n", r: "\r", t: "\t" };
  const html = encoded.replace(
    /\\(?:u([\da-f]{4})|x([\da-f]{2})|([\\/'"$`nrt]))/gi,
    (_match, unicode, hex, character) =>
      character
        ? escapes[character] ?? character
        : String.fromCharCode(parseInt(unicode ?? hex, 16))
  );
  const { div: root } = parser.parse(html) as { div?: WidgetDiv };
  if (!root?.["@_class"]?.startsWith(WIDGET_ROOT_CLASSES[style])) {
    throw new Error("Goodreads returned an invalid shelf widget.");
  }

  const books: WidgetBooks = new Map();
  const rows = childDivs(root).filter((row) =>
    row["@_class"]?.startsWith(WIDGET_ROW_CLASSES[style])
  );

  for (const row of rows) {
    const columns = childDivs(row);
    const cover = style === "grid"
      ? row.a
      : columns.find((column) => column["@_class"]?.startsWith("gr_custom_book_container_"))?.a;
    const author = columns.find((column) => column["@_class"]?.startsWith("gr_custom_author_"))?.a;
    const title = textContent(cover?.["@_title"]);
    const reviewId = cover?.["@_href"]?.match(/\/review\/show\/(\d+)(?:[/?#]|$)/)?.[1];
    if (!title || !reviewId) throw new Error("Goodreads returned an invalid book in the shelf widget.");

    const image = cover?.img?.["@_src"];
    const bookId = image?.match(/\/books\/[^/]+\/(\d+)\./)?.[1];
    const series = parseSeriesFromTitle(title);

    books.set(reviewId, {
      id: bookId ?? `review:${reviewId}`,
      title: displayTitle(title),
      rssTitle: title,
      author: textContent(author) ?? "Unknown author",
      coverUrl: image?.includes("/nophoto/") ? undefined : resolveCoverUrl(image),
      goodreadsUrl: bookId ? `${GOODREADS}/book/show/${bookId}` : `${GOODREADS}/review/show/${reviewId}`,
      seriesName: series?.seriesName,
      seriesPosition: series?.seriesPosition,
      shelves: [shelf],
    });
  }

  return books;
}

async function fetchWidgetBooks(
  userId: string,
  shelf: string,
  style: WidgetStyle,
  order: WidgetOrder,
  fresh: boolean
): Promise<WidgetBooks> {
  const url = new URL(
    `/review/${style}_widget/${encodeURIComponent(userId)}`,
    GOODREADS
  );
  url.search = new URLSearchParams({
    shelf,
    num_books: String(WIDGET_LIMITS[style]),
    sort: "date_added",
    order,
  }).toString();

  // The custom widget reuses results by ID, so each shelf and sort order needs its own ID.
  const widgetId = createHash("sha256").update(url.href).digest("hex").slice(0, 24);
  url.searchParams.set("widget_id", `shelfspin_${widgetId}`);

  const response = await fetchGoodreadsUrl(url.href, {
    ...(fresh ? { cache: "no-store" } : { next: { revalidate: 3600 } }),
  });
  if (!response.ok) {
    throw new Error(`Could not load the public Goodreads shelf (HTTP ${response.status}).`);
  }

  return parseWidgetBooks(await response.text(), style, shelf);
}

export async function fetchShelfFromWidget(
  userId: string,
  shelf: string,
  fresh = false
): Promise<Book[]> {
  const newest = await fetchWidgetBooks(userId, shelf, "custom", "d", fresh);
  if (newest.size < WIDGET_LIMITS.custom) return Array.from(newest.values());

  const oldest = await fetchWidgetBooks(userId, shelf, "custom", "a", fresh);
  const detailed = new Map([...newest, ...Array.from(oldest).reverse()]);
  if (detailed.size < 2 * WIDGET_LIMITS.custom) return Array.from(detailed.values());

  const gridNewest = await fetchWidgetBooks(userId, shelf, "grid", "d", fresh);
  const gridOldest = gridNewest.size >= WIDGET_LIMITS.grid
    ? await fetchWidgetBooks(userId, shelf, "grid", "a", fresh)
    : new Map<string, Book>();
  const results = new Map([
    ...newest,
    ...gridNewest,
    ...Array.from(gridOldest).reverse(),
    ...Array.from(oldest).reverse(),
  ]);

  return Array.from(results, ([reviewId, book]) => detailed.get(reviewId) ?? book);
}
