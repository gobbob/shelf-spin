import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assignTasteGenreIndex,
  assignTasteGenreSlug,
  catalogTasteGenres,
  findMatchingTasteGenre,
  pickDiscoverySubject,
} from "./discoverSubjects";

describe("pickDiscoverySubject", () => {
  it("skips broad fiction for a specific genre", () => {
    assert.equal(
      pickDiscoverySubject(["fiction", "fantasy", "adventure"]),
      "fantasy"
    );
  });

  it("prefers more specific compound subjects", () => {
    assert.equal(
      pickDiscoverySubject(["fiction", "science_fiction"]),
      "science_fiction"
    );
  });
});

describe("findMatchingTasteGenre", () => {
  it("does not force unrelated books into a genre", () => {
    assert.equal(
      findMatchingTasteGenre(["cooking", "food"], ["Fantasy", "Mystery"]),
      null
    );
  });

  it("ignores search subject when OL subjects clearly disagree", () => {
    assert.equal(
      findMatchingTasteGenre(["cooking"], ["Fantasy", "Mystery"], "fantasy"),
      null
    );
  });

  it("uses search subject when OL has no useful subjects", () => {
    assert.equal(
      findMatchingTasteGenre(["fiction"], ["Fantasy", "Mystery"], "fantasy"),
      "Fantasy"
    );
  });

  it("puts an explicit thriller heading ahead of an incidental romance tag", () => {
    const tags = ["Romance", "romantic fiction", "Fiction, thrillers, psychological"];
    assert.equal(findMatchingTasteGenre(tags, ["Romance", "Thriller"]), "Thriller");
    assert.deepEqual(catalogTasteGenres(tags), ["Thriller"]);
    assert.deepEqual(catalogTasteGenres(["FICTION / Fantasy / Romance"]), ["Fantasy", "Romance"]);
  });
});

describe("assignTasteGenreIndex", () => {
  it("returns -1 when nothing matches", () => {
    assert.equal(
      assignTasteGenreIndex(["cooking"], ["Fantasy", "Mystery", "Horror"]),
      -1
    );
  });
});

describe("assignTasteGenreSlug", () => {
  it("maps OL subjects to the closest taste genre", () => {
    assert.equal(
      assignTasteGenreSlug(["fiction", "detective_stories"], [
        "Fantasy",
        "Mystery",
      ]),
      "detective_stories"
    );
  });
});
