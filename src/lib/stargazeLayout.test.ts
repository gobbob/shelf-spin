import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildStargazeConstellations, stargazeRelatedGenres } from "./stargazeLayout";
import type { DiscoverBook } from "./types";

function book(id: number, constellationKey?: string): DiscoverBook {
  return {
    id: String(id),
    title: `Book ${id}`,
    author: "Author",
    source: "openlibrary",
    score: 1,
    subjects: ["fantasy"],
    reasons: [],
    goodreadsSearchUrl: "https://www.goodreads.com/search",
    constellationKey,
  };
}

describe("Stargaze constellations", () => {
  it("keeps one star per recommendation and splits large groups across regions", () => {
    const books = Array.from({ length: 15 }, (_, index) => book(index, "genre:fantasy"));
    const groups = buildStargazeConstellations(books, ["Fantasy"]);

    assert.deepEqual(groups.map((group) => group.stars.length), [6, 6, 3]);
    assert.deepEqual(groups.map((group) => group.label), ["Fantasy", "Fantasy", "Fantasy"]);
    assert.equal(new Set(groups.map((group) => group.id)).size, 3);
    assert.deepEqual(groups.flatMap((group) => group.stars.map(({ book }) => book.id)), books.map(({ id }) => id));
  });

  it("places older recommendations without group keys using their subjects", () => {
    const books = [book(1), { ...book(2), subjects: ["science fiction"] }];
    const groups = buildStargazeConstellations(books, ["Fantasy", "Science Fiction"]);

    assert.deepEqual(groups.map((group) => group.label), ["Fantasy", "Science Fiction"]);
    assert.ok(groups.every((group) => group.edges.length === 0));
  });

  it("draws no crossings between distinct edges in any region shape", () => {
    type Point = { x: number; y: number };
    const orientation = (a: Point, b: Point, c: Point) => (
      (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
    );

    for (let size = 2; size <= 6; size++) {
      const books = Array.from({ length: size }, (_, index) => book(index, "genre:fantasy"));
      const [group] = buildStargazeConstellations(books, []);
      const [, alternate] = buildStargazeConstellations([book(size, "genre:mystery"), ...books], []);

      for (const region of [group, alternate]) {
        for (const [index, [first, second]] of region.edges.entries()) {
          const a = region.stars[first];
          const b = region.stars[second];

          for (const [third, fourth] of region.edges.slice(index + 1)) {
            const c = region.stars[third];
            const d = region.stars[fourth];
            const crosses = orientation(a, b, c) * orientation(a, b, d) < 0
              && orientation(c, d, a) * orientation(c, d, b) < 0;
            assert.equal(crosses, false, `Shape with ${size} stars has crossing edges`);
          }
        }
      }
    }
  });

  it("shows evidenced crossover genres without repeating the primary genre", () => {
    const crossover = { ...book(1), subjects: ["fantasy", "science_fiction", "literary_fiction"] };

    assert.deepEqual(stargazeRelatedGenres(crossover, "Fantasy", [
      "Fantasy", "fantasy", "Science Fiction", "science fiction", "Mystery", "Literary Fiction",
    ]), ["Science Fiction", "Literary Fiction"]);
  });
});
