import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyzeSeriesGaps } from "./shelfAggregate";
import type { Book } from "./types";

function shelvedBook(id: string, title: string, position: number): Book {
  return {
    id,
    title,
    author: "Brandon Sanderson",
    seriesName: "The Stormlight Archive",
    seriesPosition: position,
  };
}

const READ_VOLUME_3 = shelvedBook("storm-3", "Oathbringer", 3);
const WANT_VOLUME_5 = shelvedBook("storm-5", "Wind and Truth", 5);

function fetchFromShelves(shelves: Record<string, Book[]>) {
  return async (_userId: string, shelf: string): Promise<Book[]> => shelves[shelf] ?? [];
}

describe("analyzeSeriesGaps", () => {
  it("detects a gap using the selected consumed shelf", async () => {
    const analysis = await analyzeSeriesGaps(
      "user-1",
      "to-read",
      ["dnf"],
      false,
      fetchFromShelves({ "to-read": [WANT_VOLUME_5], dnf: [READ_VOLUME_3] })
    );

    assert.equal(analysis.source, "multi-shelf");
    assert.deepEqual(analysis.discoveredShelves, ["to-read", "dnf"]);
    assert.deepEqual(analysis.gaps[0]?.missingPositions, [4]);
  });

  it("fetches the spin shelf once and forwards the refresh setting", async () => {
    const requests: Array<{ shelf: string; fresh?: boolean }> = [];
    const analysis = await analyzeSeriesGaps(
      "user-1",
      "to-read",
      ["To-Read", "read"],
      true,
      async (_userId, shelf, fresh) => {
        requests.push({ shelf, fresh });
        return [];
      }
    );

    assert.deepEqual(requests, [
      { shelf: "to-read", fresh: true },
      { shelf: "read", fresh: true },
    ]);
    assert.equal(analysis.gaps.length, 0);
  });

  it("reports no gap when the spin shelf continues directly after the read shelf", async () => {
    const analysis = await analyzeSeriesGaps(
      "user-1",
      "to-read",
      ["read"],
      false,
      fetchFromShelves({
        "to-read": [shelvedBook("storm-4", "Rhythm of War", 4)],
        read: [READ_VOLUME_3],
      })
    );

    assert.equal(analysis.gaps.length, 0);
  });
});
