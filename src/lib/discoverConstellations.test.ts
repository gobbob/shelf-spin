import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  bookAffinity,
  buildConstellations,
  buildSkyLayout,
  sparseConstellationLinks,
  tagConstellationKeys,
} from "./discoverConstellations";
import type { DiscoverBook } from "./types";

function book(
  partial: Partial<DiscoverBook> & Pick<DiscoverBook, "id" | "title" | "author">
): DiscoverBook {
  return {
    source: "openlibrary",
    score: 0.8,
    reasons: ["Suggested"],
    goodreadsSearchUrl: "https://example.com",
    subjects: ["fantasy"],
    ...partial,
  };
}

describe("bookAffinity", () => {
  it("scores same-author pairs higher", () => {
    const a = book({ id: "1", title: "A", author: "Ada Author" });
    const b = book({ id: "2", title: "B", author: "Ada Author" });
    assert.ok(bookAffinity(a, b) > bookAffinity(a, book({ id: "3", title: "C", author: "Other" })));
  });
});

describe("buildConstellations", () => {
  it("groups books by genre, not author", () => {
    const books = tagConstellationKeys([
      book({
        id: "1",
        title: "Skyward",
        author: "Brandon Sanderson",
        subjects: ["science_fiction"],
      }),
      book({
        id: "2",
        title: "Starsight",
        author: "Brandon Sanderson",
        subjects: ["science_fiction"],
      }),
      book({
        id: "3",
        title: "Mystery",
        author: "Other",
        subjects: ["detective_stories"],
      }),
    ]);

    const groups = buildConstellations(books);
    const sciFi = groups.find((group) => group.id === "genre:science_fiction");
    assert.ok(sciFi);
    assert.equal(sciFi.books.length, 2);
    assert.equal(
      groups.find((group) => group.id.includes(":author:")),
      undefined
    );
  });

  it("keeps many same-author books in one genre constellation", () => {
    const books = tagConstellationKeys(
      Array.from({ length: 8 }, (_, index) =>
        book({
          id: `b${index}`,
          title: `Book ${index}`,
          author: "Brandon Sanderson",
          subjects: ["fantasy"],
          constellationKey: "genre:fantasy",
        })
      )
    );

    const groups = buildConstellations(books);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].books.length, 8);
  });

  it("builds hub-and-spoke links for larger constellations", () => {
    const books = tagConstellationKeys(
      Array.from({ length: 8 }, (_, index) =>
        book({
          id: `b${index}`,
          title: `Book ${index}`,
          author: `Author ${index % 3}`,
          score: 1 - index * 0.05,
        })
      )
    );
    const layout = buildSkyLayout(books);
    const degree = new Map<string, number>();
    for (const link of layout.links) {
      degree.set(link.fromId, (degree.get(link.fromId) ?? 0) + 1);
      degree.set(link.toId, (degree.get(link.toId) ?? 0) + 1);
    }
    assert.ok([...degree.values()].some((count) => count >= 3));
  });
});

describe("sparseConstellationLinks", () => {
  it("chains books in an open path without closing chords", () => {
    const books = tagConstellationKeys([
      book({ id: "1", title: "A", author: "X" }),
      book({ id: "2", title: "B", author: "X" }),
      book({ id: "3", title: "C", author: "X" }),
      book({ id: "4", title: "D", author: "X" }),
    ]);
    const links = sparseConstellationLinks(books);
    assert.equal(links.length, 3);
    assert.ok(links.some((link) => link.fromId === "1" && link.toId === "2"));
    assert.ok(!links.some((link) => link.fromId === "1" && link.toId === "4"));
  });

  it("can branch like a cross constellation", () => {
    const books = tagConstellationKeys([
      book({ id: "1", title: "A", author: "X" }),
      book({ id: "2", title: "B", author: "X" }),
      book({ id: "3", title: "C", author: "X" }),
      book({ id: "4", title: "D", author: "X" }),
      book({ id: "5", title: "E", author: "X" }),
    ]);
    const links = sparseConstellationLinks(books, [[0, 1], [1, 2], [1, 3], [3, 4]]);
    assert.equal(links.length, 4);
    assert.ok(links.some((link) => link.fromId === "2" && link.toId === "4"));
    assert.ok(links.some((link) => link.fromId === "2" && link.toId === "3"));
  });
});

describe("buildSkyLayout", () => {
  it("lays out large genre groups without crashing", () => {
    const books = tagConstellationKeys(
      Array.from({ length: 10 }, (_, index) =>
        book({
          id: `b${index}`,
          title: `Book ${index}`,
          author: index < 5 ? "Author A" : "Author B",
          subjects: ["fiction", "fantasy"],
        })
      )
    );
    const layout = buildSkyLayout(books);
    assert.equal(Object.keys(layout.positions).length, 10);
    assert.equal(layout.labels.length, 1);
  });

  it("traces fixed template edges instead of chaining every star", () => {
    const books = tagConstellationKeys([
      book({ id: "1", title: "A", author: "X", score: 0.95 }),
      book({ id: "2", title: "B", author: "Y" }),
      book({ id: "3", title: "C", author: "Z" }),
      book({ id: "4", title: "D", author: "W" }),
    ]);
    const layout = buildSkyLayout(books);
    assert.equal(layout.links.length, 3);
    const degree = new Map<string, number>();
    for (const link of layout.links) {
      degree.set(link.fromId, (degree.get(link.fromId) ?? 0) + 1);
      degree.set(link.toId, (degree.get(link.toId) ?? 0) + 1);
    }
    assert.ok([...degree.values()].some((count) => count >= 3));
  });
});

describe("tagConstellationKeys", () => {
  it("uses genre keys from subjects", () => {
    const tagged = tagConstellationKeys([
      book({ id: "1", title: "A", author: "Solo", subjects: ["fantasy"] }),
    ]);
    assert.equal(tagged[0].constellationKey, "genre:fantasy");
  });

  it("maps books onto taste genres from the profile", () => {
    const tagged = tagConstellationKeys(
      [
        book({
          id: "1",
          title: "A",
          author: "Solo",
          subjects: ["fiction", "detective_stories"],
        }),
      ],
      ["Mystery", "Fantasy"]
    );
    assert.equal(tagged[0].constellationKey, "genre:mystery");
  });
});
