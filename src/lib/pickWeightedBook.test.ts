import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pickWeightedDiscoverBook } from "./pickWeightedBook";
import type { DiscoverBook } from "./types";

function discover(id: string, score: number): DiscoverBook {
  return {
    id,
    source: "openlibrary",
    title: id,
    author: "Author",
    score,
    reasons: ["test"],
    goodreadsSearchUrl: "https://example.com",
  };
}

describe("pickWeightedDiscoverBook", () => {
  it("returns null for empty pool", () => {
    assert.equal(pickWeightedDiscoverBook([]), null);
  });

  it("returns the only book when pool has one", () => {
    const book = discover("only", 0.5);
    assert.equal(pickWeightedDiscoverBook([book])?.id, "only");
  });

  it("favors higher scores over many picks", () => {
    const high = discover("high", 1);
    const low = discover("low", 0.01);
    let highCount = 0;
    for (let i = 0; i < 100; i++) {
      const pick = pickWeightedDiscoverBook([high, low]);
      if (pick?.id === "high") highCount++;
    }
    assert.ok(highCount > 50);
  });
});
