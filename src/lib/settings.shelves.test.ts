import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatShelfSlug,
  isYearShelf,
  mergeShelfChoices,
  partitionShelfChoices,
  shelfLabel,
} from "./settings";
import { extractDiscoveredShelves } from "./shelfAggregate";
import type { Book } from "./types";

describe("mergeShelfChoices", () => {
  it("includes defaults, discovered shelves, and saved selections", () => {
    const choices = mergeShelfChoices(
      ["dnf", "favorites"],
      ["read", "custom-shelf"]
    );
    assert.ok(choices.includes("read"));
    assert.ok(choices.includes("to-read"));
    assert.ok(choices.includes("dnf"));
    assert.ok(choices.includes("custom-shelf"));
  });
});

describe("shelfLabel", () => {
  it("formats kebab-case custom shelves", () => {
    assert.equal(shelfLabel("did-not-finish"), "Did Not Finish");
    assert.equal(shelfLabel("want-to-buy"), "Want to Buy");
  });

  it("keeps known Goodreads shelf labels", () => {
    assert.equal(shelfLabel("to-read"), "Want to Read");
    assert.equal(shelfLabel("currently-reading"), "Currently Reading");
  });
});

describe("formatShelfSlug", () => {
  it("title-cases hyphenated and underscored slugs", () => {
    assert.equal(formatShelfSlug("book_club_picks"), "Book Club Picks");
    assert.equal(formatShelfSlug("2024"), "2024");
  });
});

describe("isYearShelf", () => {
  it("matches four-digit years only", () => {
    assert.equal(isYearShelf("2023"), true);
    assert.equal(isYearShelf("read-2023"), false);
    assert.equal(isYearShelf("23"), false);
  });
});

describe("partitionShelfChoices", () => {
  it("keeps standard and selected shelves visible", () => {
    const { primary, extra } = partitionShelfChoices(
      ["read", "2020", "2021", "did-not-finish", "favorites"],
      ["read", "2020"]
    );
    assert.deepEqual(primary, ["2020", "read"]);
    assert.deepEqual(extra, ["2021", "did-not-finish", "favorites"]);
  });
});

describe("extractDiscoveredShelves", () => {
  it("collects unique shelf names from book metadata", () => {
    const books: Book[] = [
      { id: "1", title: "A", author: "X", shelves: ["read", "favorites"] },
      { id: "2", title: "B", author: "Y", shelves: ["read", "to-read"] },
    ];
    assert.deepEqual(extractDiscoveredShelves(books), [
      "favorites",
      "read",
      "to-read",
    ]);
  });
});
