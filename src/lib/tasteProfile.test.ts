import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildTasteProfile, hasTasteSignal } from "./tasteProfile";
import type { Book } from "./types";

function book(
  id: string,
  genres?: string[],
  author = "Author",
  readAtMs?: number
): Book {
  return { id, title: `Book ${id}`, author, genres, readAtMs };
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

  it("ignores missing authors and merges formatting variants into one author", () => {
    const profile = buildTasteProfile([
      book("1", undefined, "Unknown author"),
      book("2", undefined, "L. M. Author"),
      book("3", undefined, "L.M. Author"),
      book("4", undefined, "  L.  M. Author "),
    ]);

    assert.deepEqual(profile.topAuthors, ["L. M. Author"]);
    assert.equal(profile.authors["L. M. Author"], 1);
    assert.equal(hasTasteSignal(buildTasteProfile([book("1", undefined, "Unknown author")]), []), false);
  });

  it("merges manual constellations when bookCount < 5", () => {
    const profile = buildTasteProfile([book("1", ["Fantasy"])], [
      "science_fiction",
    ]);
    assert.ok(Object.keys(profile.genres).length >= 2);
  });

  it("weights recent reads more heavily than older ones", () => {
    const now = Date.parse("2026-01-01T00:00:00Z");
    const recent = buildTasteProfile(
      [
        book("1", ["Science Fiction"], "A", now - 7 * 24 * 60 * 60 * 1000),
        book("2", ["Fantasy"], "B", now - 800 * 24 * 60 * 60 * 1000),
      ],
      [],
      now
    );
    assert.ok(recent.genres["Science Fiction"] > recent.genres.Fantasy);
    assert.ok(recent.recentTopGenres[0] === "Science Fiction");
  });
});
