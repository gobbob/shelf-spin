import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  diversifyByTasteGenres,
  diversifyRecommendations,
  type ScoredCandidate,
} from "./discoverDiversify";
import type { OlSearchResult } from "./openLibrary";

function candidate(
  id: string,
  author: string,
  subject = "fantasy"
): ScoredCandidate {
  return {
    candidate: {
      id,
      workKey: `works/${id}`,
      title: id,
      author,
      subjects: [subject],
      languages: ["eng"],
    } satisfies OlSearchResult,
    score: 1,
    reasons: [],
  };
}

describe("diversifyByTasteGenres", () => {
  it("keeps a high-fit older pick alongside recent titles when the genre has room", () => {
    const recent = ["1", "2", "3", "4"].map((id) => {
      const entry = candidate(id, id);
      return { ...entry, candidate: { ...entry.candidate, firstPublishedYear: 2024 } };
    });
    const backlist = candidate("older", "Other Author");
    const strong = { ...backlist, candidate: { ...backlist.candidate, firstPublishedYear: 1999 }, score: 0.94 };
    const weak = { ...strong, score: 0.3 };

    assert.deepEqual(diversifyByTasteGenres([...recent, strong], ["Fantasy"], 4, { year: 2026 }).map(({ candidate }) => candidate.id), ["1", "2", "3", "older"]);
    assert.deepEqual(diversifyByTasteGenres([...recent, weak], ["Fantasy"], 4, { year: 2026 }).map(({ candidate }) => candidate.id), ["1", "2", "3", "4"]);
  });

  it("makes room for a good recent title when the highest scores all come from older books", () => {
    const older = ["1", "2", "3"].map((id) => {
      const entry = candidate(id, id);
      return { ...entry, candidate: { ...entry.candidate, firstPublishedYear: 1999 } };
    });
    const entry = candidate("4", "New Author");
    const recent = { ...entry, candidate: { ...entry.candidate, firstPublishedYear: 2025 }, score: 0.93 };

    const result = diversifyByTasteGenres([...older, recent], ["Fantasy"], 3, { year: 2026 });
    assert.deepEqual(result.map(({ candidate }) => candidate.id), ["1", "2", "4"]);
  });

  it("admits multiple close backlist matches while keeping the best match first", () => {
    const entries = [2024, 2025, 2024, 2022, 2003, 1997].map((firstPublishedYear, index) => {
      const entry = candidate(String(index), String(index));
      return { ...entry, candidate: { ...entry.candidate, firstPublishedYear }, score: 1 - index * 0.015 };
    });
    const result = diversifyByTasteGenres(entries, ["Fantasy"], 4, { year: 2026 });
    assert.deepEqual(result.map(({ candidate }) => candidate.id), ["0", "1", "5", "4"]);
  });

  it("only groups books that match their genre", () => {
    const ranked = [
      candidate("1", "A", "fantasy"),
      candidate("2", "B", "fantasy"),
      candidate("3", "C", "detective_stories"),
      candidate("4", "D", "detective_stories"),
      candidate("5", "E", "science_fiction"),
      candidate("6", "F", "cooking"),
    ];
    const result = diversifyByTasteGenres(
      ranked,
      ["Fantasy", "Mystery", "Science Fiction"],
      6
    );
    assert.ok(!result.some((entry) => entry.candidate.subjects?.includes("cooking")));
    for (const entry of result) {
      if (entry.constellationKey === "genre:fantasy") {
        assert.ok(entry.candidate.subjects?.includes("fantasy"));
      }
      if (entry.constellationKey === "genre:mystery") {
        assert.ok(entry.candidate.subjects?.includes("detective_stories"));
      }
    }
  });
});

describe("diversifyRecommendations", () => {
  it("caps books per author", () => {
    const ranked = [
      candidate("1", "Ada"),
      candidate("2", "Ada"),
      candidate("3", "Ada"),
      candidate("4", "Bob"),
    ];
    const result = diversifyRecommendations(ranked, 4, { maxPerAuthor: 2 });
    const adaCount = result.filter(
      (entry) => entry.candidate.author === "Ada"
    ).length;
    assert.equal(adaCount, 2);
    assert.equal(result.length, 3);
  });
});
