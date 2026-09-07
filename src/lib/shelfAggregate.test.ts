import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  analyzeSeriesGaps,
  fetchShelfAggregateForGaps,
  partitionAllFeedBooks,
  type GoodreadsShelfFetchers,
} from "./shelfAggregate";
import type { Book } from "./types";

const SERIES = "The Stormlight Archive";

function shelvedBook(
  id: string,
  title: string,
  position: number,
  shelves: string[]
): Book {
  return {
    id,
    title,
    author: "Brandon Sanderson",
    seriesName: SERIES,
    seriesPosition: position,
    shelves,
  };
}

/** Read #3, Want to Read #5 — volume #4 missing from every shelf. */
const READ_VOLUME_3 = shelvedBook("storm-3", "Oathbringer", 3, ["read"]);
const WANT_VOLUME_5 = shelvedBook("storm-5", "Wind and Truth", 5, ["to-read"]);
const UNRELATED_WANT: Book = {
  id: "standalone",
  title: "Standalone Novel",
  author: "Other Author",
  shelves: ["to-read"],
};

const ALL_FEED_WITH_GAP = [
  READ_VOLUME_3,
  WANT_VOLUME_5,
  UNRELATED_WANT,
];

function mockFetchers(
  options: {
    allFeed?: Book[] | "error";
    shelves?: Record<string, Book[]>;
  }
): GoodreadsShelfFetchers {
  return {
    fetchAllShelfFeed: async () => {
      if (options.allFeed === "error") {
        throw new Error("Goodreads #ALL# feed unavailable");
      }
      return options.allFeed ?? [];
    },
    fetchShelfFromRssLight: async (_userId, shelf) => {
      return options.shelves?.[shelf] ?? [];
    },
  };
}

describe("partitionAllFeedBooks", () => {
  it("splits #ALL# books into spin and consumed shelves", () => {
    const result = partitionAllFeedBooks(ALL_FEED_WITH_GAP, "to-read", [
      "read",
      "currently-reading",
    ]);

    assert.equal(result.source, "all-feed");
    assert.deepEqual(
      result.spinBooks.map((book) => book.id).sort(),
      ["standalone", "storm-5"]
    );
    assert.deepEqual(result.consumedBooks.map((book) => book.id), ["storm-3"]);
    assert.deepEqual(result.discoveredShelves, ["read", "to-read"]);
  });
});

describe("analyzeSeriesGaps with mocks", () => {
  it("detects gaps via per-shelf RSS when #ALL# feed is empty", async () => {
    const analysis = await analyzeSeriesGaps(
      "user-1",
      "to-read",
      ["read", "currently-reading"],
      true,
      false,
      mockFetchers({
        allFeed: [],
        shelves: {
          "to-read": [WANT_VOLUME_5, UNRELATED_WANT],
          read: [READ_VOLUME_3],
          "currently-reading": [],
        },
      })
    );

    assert.equal(analysis.source, "multi-shelf");
    assert.deepEqual(analysis.gaps[0]?.missingPositions, [4]);
  });

  it("falls back to per-shelf fetch when #ALL# feed throws", async () => {
    const analysis = await analyzeSeriesGaps(
      "user-1",
      "to-read",
      ["read"],
      true,
      false,
      mockFetchers({
        allFeed: "error",
        shelves: {
          "to-read": [WANT_VOLUME_5],
          read: [READ_VOLUME_3],
        },
      })
    );

    assert.equal(analysis.source, "multi-shelf");
    assert.equal(analysis.gaps.length, 1);
  });

  it("falls back when #ALL# feed lacks shelf metadata", async () => {
    const booksWithoutShelves: Book[] = [
      { ...READ_VOLUME_3, shelves: undefined },
      { ...WANT_VOLUME_5, shelves: undefined },
    ];

    const aggregate = await fetchShelfAggregateForGaps(
      "user-1",
      "to-read",
      ["read"],
      true,
      false,
      mockFetchers({
        allFeed: booksWithoutShelves,
        shelves: {
          "to-read": [WANT_VOLUME_5],
          read: [READ_VOLUME_3],
        },
      })
    );

    assert.equal(aggregate.source, "multi-shelf");
    const analysis = await analyzeSeriesGaps(
      "user-1",
      "to-read",
      ["read"],
      true,
      false,
      mockFetchers({
        allFeed: booksWithoutShelves,
        shelves: {
          "to-read": [WANT_VOLUME_5],
          read: [READ_VOLUME_3],
        },
      })
    );
    assert.deepEqual(analysis.gaps[0]?.missingPositions, [4]);
  });

  it("reports no gap when want-to-read continues directly after read shelf", async () => {
    const analysis = await analyzeSeriesGaps(
      "user-1",
      "to-read",
      ["read"],
      true,
      false,
      mockFetchers({
        allFeed: [
          READ_VOLUME_3,
          shelvedBook("storm-4", "Rhythm of War", 4, ["to-read"]),
        ],
      })
    );

    assert.equal(analysis.gaps.length, 0);
  });

  it("uses a custom consumed shelf from settings mocks", async () => {
    const analysis = await analyzeSeriesGaps(
      "user-1",
      "to-read",
      ["dnf"],
      false,
      false,
      mockFetchers({
        shelves: {
          "to-read": [WANT_VOLUME_5],
          dnf: [shelvedBook("storm-3", "Oathbringer", 3, ["dnf"])],
        },
      })
    );

    assert.equal(analysis.gaps.length, 1);
    assert.deepEqual(analysis.gaps[0].missingPositions, [4]);
  });

  it("does not warn when spin shelf has no prior consumed volume in series", async () => {
    const analysis = await analyzeSeriesGaps(
      "user-1",
      "to-read",
      ["read"],
      true,
      false,
      mockFetchers({
        allFeed: [WANT_VOLUME_5],
      })
    );

    assert.equal(analysis.gaps.length, 0);
  });
});
