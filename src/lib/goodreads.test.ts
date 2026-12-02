import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fetchShelfBooks } from "./goodreads";
import { fetchShelfFromWidget } from "./goodreadsWidget";

function bookNumbers(start: number, count: number, step: number): number[] {
  return Array.from({ length: count }, (_, index) => start + index * step);
}

function widgetResponse(style: "custom" | "grid", numbers: number[]): Response {
  const rows = numbers.map((number) => {
    const title = number === 90 ? "It's a Test &amp; Another (Series, #2)" : `Title ${number}`;
    const cover = number === 90
      ? "https://s.gr-assets.com/assets/nophoto/book/50x75.png"
      : `https://i.gr-assets.com/images/S/books/123l/${number}._SY75_.jpg`;
    const link = `<a title="${title}" href="https://www.goodreads.com/review/show/${1000 + number}"><img src="${cover}" /></a>`;

    return style === "grid"
      ? `<div class="gr_grid_book_container">${link}</div>`
      : `<div class="gr_custom_each_container_widget"><div class="gr_custom_book_container_widget">${link}</div><div class="gr_custom_author_widget">by <a>Author ${number}</a></div></div>`;
  });
  const root = style === "grid" ? "gr_grid_container" : "gr_custom_container_widget";
  const html = `<div class="${root}">${rows.join("\n")}</div>`;
  const escaped = JSON.stringify(html).slice(1, -1).replaceAll("'", "\\'");

  return new Response(`var widget_code = '${escaped}'\n`);
}

describe("Goodreads shelf loading", () => {
  it("loads a small shelf directly from the custom widget", async (t) => {
    const fetch = t.mock.method(globalThis, "fetch", async (input: string) => {
      assert.equal(new URL(input).pathname, "/review/custom_widget/123");
      return widgetResponse("custom", [42]);
    });

    const books = await fetchShelfBooks("123", "to-read", false, false, false);

    assert.deepEqual(books.map((book) => book.id), ["42"]);
    assert.equal(books[0].coverUrl, "https://i.gr-assets.com/images/S/books/123l/42._SY475_.jpg");
    assert.equal(fetch.mock.callCount(), 1);
  });

  it("loads both ends of a shelf, including books without covers", async (t) => {
    const widgetIds = new Set<string>();
    const fetch = t.mock.method(globalThis, "fetch", async (input: string, options: RequestInit) => {
      const url = new URL(input);
      assert.equal(url.pathname, "/review/custom_widget/123");
      assert.equal(options.cache, "no-store");
      assert.equal(url.searchParams.get("shelf"), "to-read");
      widgetIds.add(url.searchParams.get("widget_id") ?? "");
      const ascending = url.searchParams.get("order") === "a";
      return widgetResponse("custom", ascending ? bookNumbers(1, 100, 1) : bookNumbers(176, 100, -1));
    });

    const books = await fetchShelfFromWidget("123", "to-read", true);

    assert.equal(fetch.mock.callCount(), 2);
    assert.equal(widgetIds.size, 2);
    assert.deepEqual(books.map((book) => book.title), bookNumbers(176, 176, -1).map(
      (number) => number === 90 ? "It's a Test & Another" : `Title ${number}`
    ));
    const withoutCover = books.find((book) => book.id === "review:1090");
    assert.equal(withoutCover?.author, "Author 90");
    assert.equal(withoutCover?.coverUrl, undefined);
    assert.equal(withoutCover?.seriesPosition, 2);
    assert.deepEqual(withoutCover?.shelves, ["to-read"]);
    assert.equal(books[0].goodreadsUrl, "https://www.goodreads.com/book/show/176");
  });

  it("uses the larger grid views when the detailed views do not overlap", async (t) => {
    const fetch = t.mock.method(globalThis, "fetch", async (input: string) => {
      const url = new URL(input);
      const style = url.pathname.includes("grid_widget") ? "grid" : "custom";
      const limit = Number(url.searchParams.get("num_books"));
      const ascending = url.searchParams.get("order") === "a";
      return widgetResponse(style, ascending ? bookNumbers(1, limit, 1) : bookNumbers(336, limit, -1));
    });

    const books = await fetchShelfFromWidget("123", "read");

    assert.equal(fetch.mock.callCount(), 4);
    assert.equal(books.length, 336);
    assert.equal(books[0].id, "336");
    assert.equal(books.at(-1)?.id, "1");
    assert.equal(books.find((book) => book.id === "320")?.author, "Author 320");
    assert.equal(books.find((book) => book.id === "160")?.author, "Unknown author");
  });

  it("reports widget access errors", async (t) => {
    const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 403 }));

    await assert.rejects(fetchShelfFromWidget("123", "to-read"), /HTTP 403/);
    assert.equal(fetch.mock.callCount(), 1);
  });
});
