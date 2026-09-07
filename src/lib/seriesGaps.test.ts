import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detectSeriesGaps } from "./seriesGaps";
import type { Book } from "./types";

function seriesBook(
  id: string,
  title: string,
  seriesName: string,
  position: number
): Book {
  return {
    id,
    title,
    author: "Author",
    seriesName,
    seriesPosition: position,
  };
}

describe("detectSeriesGaps", () => {
  it("flags a gap when spin shelf skips volumes after read shelf", () => {
    const gaps = detectSeriesGaps(
      [seriesBook("5", "Book 5", "Stormlight", 5)],
      [seriesBook("3", "Book 3", "Stormlight", 3)]
    );

    assert.equal(gaps.length, 1);
    assert.deepEqual(gaps[0].missingPositions, [4]);
    assert.equal(gaps[0].nextSpinPosition, 5);
  });

  it("ignores series with no consumed history", () => {
    const gaps = detectSeriesGaps(
      [seriesBook("2", "Book 2", "New Series", 2)],
      []
    );
    assert.equal(gaps.length, 0);
  });

  it("ignores when spin shelf continues directly after consumed", () => {
    const gaps = detectSeriesGaps(
      [seriesBook("4", "Book 4", "Stormlight", 4)],
      [seriesBook("3", "Book 3", "Stormlight", 3)]
    );
    assert.equal(gaps.length, 0);
  });

  it("reports multiple missing volumes", () => {
    const gaps = detectSeriesGaps(
      [seriesBook("6", "Book 6", "Windy City", 6)],
      [seriesBook("2", "Book 2", "Windy City", 2)]
    );
    assert.deepEqual(gaps[0].missingPositions, [3, 4, 5]);
  });
});
