import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isRecommendationGenre, filterRecommendationGenres } from "./tasteGenres";
import { buildTasteProfile } from "./tasteProfile";
import type { Book } from "./types";

describe("isRecommendationGenre", () => {
  it("rejects format and shelf-context tags", () => {
    assert.equal(isRecommendationGenre("Fiction"), false);
    assert.equal(isRecommendationGenre("Audiobook"), false);
    assert.equal(isRecommendationGenre("Book Club"), false);
    assert.equal(isRecommendationGenre("Kindle Unlimited"), false);
  });

  it("accepts real genres", () => {
    assert.equal(isRecommendationGenre("Fantasy"), true);
    assert.equal(isRecommendationGenre("Romance"), true);
    assert.equal(isRecommendationGenre("Historical Fiction"), true);
    assert.equal(isRecommendationGenre("Science Fiction"), true);
    assert.equal(isRecommendationGenre("Mystery"), true);
  });
});

describe("buildTasteProfile with genre filter", () => {
  it("ignores noise genres when building topGenres", () => {
    const books: Book[] = [
      {
        id: "1",
        title: "A",
        author: "Author",
        genres: ["Fiction", "Audiobook", "Book Club", "Fantasy"],
      },
      {
        id: "2",
        title: "B",
        author: "Author",
        genres: ["Fiction", "Romance"],
      },
    ];
    const profile = buildTasteProfile(books);
    assert.ok(!profile.topGenres.includes("Fiction"));
    assert.ok(!profile.topGenres.includes("Audiobook"));
    assert.ok(!profile.topGenres.includes("Book Club"));
    assert.ok(profile.topGenres.includes("Fantasy"));
    assert.ok(profile.topGenres.includes("Romance"));
  });
});

describe("filterRecommendationGenres", () => {
  it("returns only usable genres", () => {
    const filtered = filterRecommendationGenres([
      "Fiction",
      "Fantasy",
      "Audiobook",
    ]);
    assert.deepEqual(filtered, ["Fantasy"]);
  });
});
