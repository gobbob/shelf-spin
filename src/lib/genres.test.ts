import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filterByGenre, pruneSelectedGenres, shelfGenres } from "./genres";
import { DEFAULT_SETTINGS } from "./settings";
import type { Book } from "./types";

function book(id: string, genres?: string[]): Book {
  return { id, title: `Book ${id}`, author: "Author", genres };
}

describe("shelfGenres", () => {
  it("returns unique sorted genre names from books", () => {
    const genres = shelfGenres([
      book("1", ["Fantasy", "Romance"]),
      book("2", ["Romance", "Science Fiction"]),
    ]);
    assert.deepEqual(genres, ["Fantasy", "Romance", "Science Fiction"]);
  });

  it("ignores books without genres", () => {
    assert.deepEqual(shelfGenres([book("1"), book("2", ["Mystery"])]), [
      "Mystery",
    ]);
  });
});

describe("filterByGenre", () => {
  const pool = [
    book("1", ["Fantasy"]),
    book("2", ["Romance", "Fantasy"]),
    book("3", ["Mystery"]),
    book("4"),
    book("5", []),
  ];

  it("returns all books when filter is off", () => {
    const result = filterByGenre(pool, DEFAULT_SETTINGS);
    assert.equal(result.length, 5);
  });

  it("matches any selected genre (OR logic)", () => {
    const result = filterByGenre(pool, {
      ...DEFAULT_SETTINGS,
      filterGenres: true,
      selectedGenres: ["Fantasy"],
    });
    assert.deepEqual(result.map((b) => b.id), ["1", "2"]);
  });

  it("excludes books without genres when filter is on", () => {
    const result = filterByGenre(pool, {
      ...DEFAULT_SETTINGS,
      filterGenres: true,
      selectedGenres: ["Mystery"],
    });
    assert.deepEqual(result.map((b) => b.id), ["3"]);
  });

  it("returns empty pool when filter is on but nothing selected", () => {
    const result = filterByGenre(pool, {
      ...DEFAULT_SETTINGS,
      filterGenres: true,
      selectedGenres: [],
    });
    assert.equal(result.length, 0);
  });
});

describe("pruneSelectedGenres", () => {
  it("drops genres no longer on the shelf", () => {
    const books = [book("1", ["Fantasy"]), book("2", ["Romance"])];
    const pruned = pruneSelectedGenres(
      ["Fantasy", "Horror", "Romance"],
      books
    );
    assert.deepEqual(pruned, ["Fantasy", "Romance"]);
  });
});
