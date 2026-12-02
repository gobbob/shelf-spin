import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { scoreAndRankCandidates } from "./discoverScore";
import type { OlSearchResult } from "./openLibrary";
import type { TasteProfile } from "./types";

const profile: TasteProfile = {
  genres: { Fantasy: 0.7, Romance: 0.3 },
  authors: { "Brandon Sanderson": 0.6, Other: 0.4 },
  bookCount: 10,
  topGenres: ["Fantasy", "Romance"],
  topAuthors: ["Brandon Sanderson", "Other"],
  recentTopGenres: ["Fantasy", "Romance"],
};

describe("discoverScore", () => {
  it("gives equal scores to the same subgenre match across eras", () => {
    const candidates: OlSearchResult[] = [
      { id: "older", workKey: "works/older", title: "Older Fantasy", author: "Another Author", subjects: ["Fiction, fantasy, epic"], languages: [], firstPublishedYear: 1985 },
      { id: "recent", workKey: "works/recent", title: "Recent Fantasy", author: "New Author", subjects: ["FICTION / Fantasy / Epic"], languages: [], firstPublishedYear: 2025 },
      { id: "unrelated", workKey: "works/unrelated", title: "Popular Cookbook", author: "Chef", subjects: ["Cooking"], languages: [], firstPublishedYear: 2026, rating: 5, ratingCount: 1000 },
    ];
    const ranked = scoreAndRankCandidates(candidates, profile, {
      topics: [{ key: "fiction fantasy epic", subject: "Fiction, fantasy, epic", fromTitle: "A Prior Read", weight: 1 }],
    });

    assert.deepEqual(ranked.map(({ candidate }) => candidate.id), ["older", "recent"]);
    assert.equal(ranked[0].score, ranked[1].score);
    assert.ok(ranked[0].reasons.includes("Shares a subgenre with A Prior Read"));
  });

  it("lets a strong older subgenre match outrank a popular new book with broad fit", () => {
    const candidates: OlSearchResult[] = [
      { id: "specific", workKey: "works/specific", title: "Court of Ash", author: "Writer", subjects: ["Young Adult Fiction / Fantasy / Dark Fantasy"], languages: [], firstPublishedYear: 2015 },
      { id: "popular", workKey: "works/popular", title: "A Popular Fantasy", author: "New Author", subjects: ["Fantasy"], languages: [], firstPublishedYear: 2026, rating: 5, ratingCount: 1000 },
    ];
    const ranked = scoreAndRankCandidates(candidates, profile, {
      topics: [{ key: "fiction fantasy dark_fantasy", subject: "Fiction, fantasy, dark fantasy", fromTitle: "An Earlier Read", weight: 1 }],
    });

    assert.deepEqual(ranked.map(({ candidate }) => candidate.id), ["specific", "popular"]);
  });

  it("ranks fantasy higher for fantasy taste", () => {
    const candidates: OlSearchResult[] = [
      {
        id: "openlibrary:works/OLa",
        workKey: "works/OLa",
        title: "Fantasy Book",
        author: "New Author",
        subjects: ["fantasy", "fiction"],
        languages: ["eng"],
        searchSubject: "fantasy",
      },
      {
        id: "openlibrary:works/OLb",
        workKey: "works/OLb",
        title: "Cookbook",
        author: "Chef",
        subjects: ["cooking"],
        languages: ["eng"],
      },
    ];

    const ranked = scoreAndRankCandidates(candidates, profile);
    assert.equal(ranked[0]?.candidate.title, "Fantasy Book");
    assert.equal(ranked.length, 1);
  });

  it("scores via search subject only when OL subjects are too broad", () => {
    const ranked = scoreAndRankCandidates(
      [
        {
          id: "openlibrary:works/OLc",
          workKey: "works/OLc",
          title: "Mystery",
          author: "A",
          subjects: ["fiction"],
          languages: ["eng"],
          searchSubject: "detective_stories",
        },
      ],
      {
        genres: { Mystery: 1 },
        authors: {},
        bookCount: 1,
        topGenres: ["Mystery"],
        topAuthors: [],
        recentTopGenres: ["Mystery"],
      }
    );
    assert.equal(ranked.length, 1);
  });

  it("rejects unrelated books even with search subject", () => {
    const ranked = scoreAndRankCandidates(
      [
        {
          id: "openlibrary:works/OLd",
          workKey: "works/OLd",
          title: "Cookbook",
          author: "Chef",
          subjects: ["cooking", "food"],
          languages: ["eng"],
          searchSubject: "fantasy",
        },
      ],
      profile
    );
    assert.equal(ranked.length, 0);
  });
});
