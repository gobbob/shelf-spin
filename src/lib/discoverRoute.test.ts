import assert from "node:assert/strict";
import { it } from "node:test";
import { GET } from "../app/api/discover/route";
import type { DiscoverResponse } from "./types";

function widgetResponse(shelf: string | null) {
  const row = shelf === "read"
    ? `<div class="gr_custom_each_container_test">
        <div class="gr_custom_book_container_test">
          <a title="Already Read" href="https://www.goodreads.com/review/show/123">
            <img src="https://i.gr-assets.com/images/S/books/1l/2._SY75_.jpg" />
          </a>
        </div>
        <div class="gr_custom_author_test"><a>Example Author</a></div>
      </div>`
    : "";
  const html = `<div class="gr_custom_container_test">${row}</div>`;
  return new Response(`var widget_code = '${JSON.stringify(html).slice(1, -1)}'\n`);
}

it("returns recommendations and applies shelf exclusions when the optional cache fails", async (t) => {
  t.mock.property(process, "env", {
    ...process.env,
    SHELF_KV_REST_API_URL: "https://cache.example.test",
    SHELF_KV_REST_API_TOKEN: "test-token",
  });

  let failedCommand: string;
  const cacheCommands: string[] = [];
  const catalogQueries = new Set<string>();
  const releaseYear = new Date().getUTCFullYear() - 1;

  t.mock.method(globalThis, "fetch", async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    if (url.hostname === "www.goodreads.com") return widgetResponse(url.searchParams.get("shelf"));

    if (url.hostname === "cache.example.test") {
      const [[command, ...keys]] = JSON.parse(String(init?.body)) as string[][];
      cacheCommands.push(command);
      if (command === failedCommand) return Response.json([{ error: "Cache unavailable" }]);

      return Response.json([{ result: command === "mget" ? keys.map(() => null) : null }]);
    }

    assert.equal(url.hostname, "openlibrary.org");
    assert.ok(url.searchParams.get("fields")?.split(",").includes("subject"));
    const query = url.searchParams.get("q") ?? "";
    catalogQueries.add(query);
    if (query.includes("title:")) {
      return Response.json({ docs: [
        { key: "/works/OL1W", title: "Already Read", author_name: ["Example Author"], subject: ["Fiction, fantasy"] },
      ] });
    }

    assert.match(query, /subject:"fantasy"|author:"Example Author"/);
    return Response.json({ docs: [
      { key: "/works/OL1W", title: "Already Read", author_name: ["Example Author"], subject: ["Fantasy"] },
      { key: "/works/OL2W", title: "New Recommendation", author_name: ["Another Author"], subject: ["Fantasy"], first_publish_year: releaseYear, description: "An explorer sails across a silver sea." },
    ] });
  });

  for (const { fresh, fail, expected } of [
    { fresh: false, fail: "get", expected: ["get"] },
    { fresh: true, fail: "mget", expected: ["mget"] },
    { fresh: false, fail: "set", expected: ["get", "mget", "get", "set"] },
  ]) {
    failedCommand = fail;
    cacheCommands.length = 0;

    const response = await GET(new Request(`http://localhost/api/discover?userId=123&fresh=${fresh}`));
    assert.equal(response.status, 200);

    const body = await response.json() as DiscoverResponse;
    assert.deepEqual(body.recommendations.map((book) => book.title), ["New Recommendation"]);
    assert.equal(body.recommendations[0].firstPublishedYear, releaseYear);
    assert.equal(body.recommendations[0].blurb, "An explorer sails across a silver sea.");
    assert.deepEqual(body.tasteSummary.topGenres, ["Fantasy"]);
    assert.equal(body.cacheHit, false);
    assert.deepEqual(cacheCommands, expected);
  }

  assert.ok([...catalogQueries].some((query) => query.includes("first_publish_year:")));
  assert.ok([...catalogQueries].some((query) => query.includes('author:"Example Author"') && !query.includes("first_publish_year:")));
});
