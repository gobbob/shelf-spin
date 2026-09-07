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
};

describe("discoverScore", () => {
  it("ranks fantasy higher for fantasy taste", () => {
    const candidates: OlSearchResult[] = [
      {
        id: "openlibrary:works/OLa",
        workKey: "works/OLa",
        title: "Fantasy Book",
        author: "New Author",
        subjects: ["fantasy", "fiction"],
        languages: ["eng"],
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
    assert.equal(ranked[0].candidate.title, "Fantasy Book");
    assert.ok(ranked[0].reasons.length >= 1);
    assert.ok(ranked[0].score >= ranked[1].score);
  });
});
