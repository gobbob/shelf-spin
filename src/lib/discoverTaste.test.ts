import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadReadingEvidence } from "./discoverTaste";

describe("loadReadingEvidence", () => {
  it("uses one search for recent shelf books and only infers genres for matching works", async (t) => {
    const books = [
      { id: "1", title: 'The "Missing" Witness', author: "L. M. Author", readAtMs: 300 },
      { id: "2", title: "A River at Night", author: "Other Author", readAtMs: 200 },
      { id: "3", title: "Older Witness", author: "L.M. Author", readAtMs: 100 },
      { id: "4", title: "Placeholder", author: "Unknown author", readAtMs: 400 },
    ];
    const search = t.mock.method(globalThis, "fetch", async (input: string) => {
      const q = new URL(input).searchParams.get("q") ?? "";
      assert.match(q, /title:"The \\"Missing\\" Witness"/);
      assert.match(q, /title:"A River at Night"/);
      assert.doesNotMatch(q, /Older Witness|Placeholder/);

      return Response.json({ docs: [
        { key: "/works/OL1W", title: 'The "Missing" Witness', author_name: ["L.M. Author"], subject: ["Fiction, thrillers, suspense", "Romance"] },
        { key: "/works/OL2W", title: "A River at Night", author_name: ["Wrong Author"], subject: ["Fiction, fantasy"] },
      ] });
    });

    const evidence = await loadReadingEvidence(books);
    assert.equal(search.mock.callCount(), 1);
    assert.deepEqual(evidence.books.map((book) => book.genres), [["Thriller"], undefined, undefined, undefined]);
    assert.deepEqual(evidence.topics.map(({ key, fromTitle }) => [key, fromTitle]), [
      ["fiction thrillers suspense", 'The "Missing" Witness'],
    ]);
  });

  it("uses the original evidence if the catalog lookup fails", async (t) => {
    const books = [{ id: "1", title: "A Book", author: "Known Author" }];
    t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));

    assert.deepEqual(await loadReadingEvidence(books), { books, topics: [] });
  });
});
