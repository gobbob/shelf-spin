import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildTasteProfile } from "./tasteProfile";
import type { Book } from "./types";

function book(id: string, genres?: string[], author = "Author"): Book {
  return { id, title: `Book ${id}`, author, genres };
}

describe("buildTasteProfile", () => {
  it("weights genres by frequency", () => {
    const profile = buildTasteProfile([
      book("1", ["Fantasy"]),
      book("2", ["Fantasy", "Romance"]),
    ]);
    assert.ok(profile.genres.Fantasy > profile.genres.Romance);
    assert.equal(profile.bookCount, 2);
    assert.ok(profile.topGenres.includes("Fantasy"));
  });

  it("boosts authors with 3+ books", () => {
    const profile = buildTasteProfile([
      book("1", ["Fantasy"], "Sanderson"),
      book("2", ["Fantasy"], "Sanderson"),
      book("3", ["Sci-Fi"], "Sanderson"),
      book("4", ["Mystery"], "Other"),
    ]);
    assert.ok(profile.authors.Sanderson > profile.authors.Other);
  });

  it("merges manual constellations when bookCount < 5", () => {
    const profile = buildTasteProfile([book("1", ["Fantasy"])], [
      "science_fiction",
    ]);
    assert.ok(Object.keys(profile.genres).length >= 2);
  });
});
