import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  countFilteredSequels,
  displayTitle,
  filterSequels,
  getSeriesInfo,
  normalizeSeriesName,
  parseSeriesFromTitle,
} from "./sequels";
import type { Book } from "./types";

/** Goodreads series id for Windy City (Liz Tomforde). */
const WINDY_CITY_SERIES_ID = "344628";

function book(id: string, title: string, extra: Partial<Book> = {}): Book {
  return { id, title, author: "Liz Tomforde", ...extra };
}

/** Mimics RSS ingest: raw Goodreads title → stored book fields. */
function fromRss(id: string, rssTitle: string, extra: Partial<Book> = {}): Book {
  const series = parseSeriesFromTitle(rssTitle);
  return book(id, displayTitle(rssTitle), {
    rssTitle,
    seriesName: series?.seriesName,
    seriesPosition: series?.seriesPosition,
    ...extra,
  });
}

function windyCityVolumes(
  positions: number[],
  extra: Partial<Book> = {}
): Book[] {
  const titles: Record<number, string> = {
    1: "Mile High",
    2: "The Right Move",
    3: "Caught Up",
    4: "Play Along",
    5: "Rewind It Back",
  };

  return positions.map((position) =>
    fromRss(`wc-${position}`, `${titles[position]} (Windy City, #${position})`, {
      seriesId: WINDY_CITY_SERIES_ID,
      ...extra,
    })
  );
}

describe("parseSeriesFromTitle", () => {
  it("parses Windy City Goodreads titles", () => {
    assert.deepEqual(
      parseSeriesFromTitle("Caught Up (Windy City, #3)"),
      { seriesName: "Windy City", seriesPosition: 3 }
    );
    assert.deepEqual(
      parseSeriesFromTitle("The Right Move (Windy City, #2)"),
      { seriesName: "Windy City", seriesPosition: 2 }
    );
  });

  it("parses other common Goodreads formats", () => {
    assert.equal(
      parseSeriesFromTitle("Words of Radiance (The Stormlight Archive, #2)")
        ?.seriesPosition,
      2
    );
    assert.equal(
      parseSeriesFromTitle("Title (Series Name, Book 4)")?.seriesPosition,
      4
    );
  });

  it("returns null for titles without series info", () => {
    assert.equal(parseSeriesFromTitle("In Her Own League"), null);
    assert.equal(parseSeriesFromTitle("Standalone Novel"), null);
  });
});

describe("displayTitle", () => {
  it("strips Windy City series suffix", () => {
    assert.equal(displayTitle("Play Along (Windy City, #4)"), "Play Along");
    assert.equal(displayTitle("Mile High (Windy City, #1)"), "Mile High");
  });
});

describe("normalizeSeriesName", () => {
  it("treats minor series name variants as the same series", () => {
    assert.equal(
      normalizeSeriesName("Windy City"),
      normalizeSeriesName("The Windy City")
    );
    assert.equal(
      normalizeSeriesName("Windy City"),
      normalizeSeriesName("Windy City Series")
    );
  });
});

describe("getSeriesInfo", () => {
  it("prefers stored metadata over stripped display titles", () => {
    const info = getSeriesInfo(
      book("wc3", "Caught Up", {
        rssTitle: "Caught Up (Windy City, #3)",
        seriesName: "Windy City",
        seriesPosition: 3,
        seriesId: WINDY_CITY_SERIES_ID,
      })
    );

    assert.deepEqual(info, {
      seriesName: "Windy City",
      seriesPosition: 3,
      seriesId: WINDY_CITY_SERIES_ID,
    });
  });

  it("falls back to rssTitle when metadata is missing", () => {
    const info = getSeriesInfo(
      book("wc5", "Rewind It Back", {
        rssTitle: "Rewind It Back (Windy City, #5)",
      })
    );

    assert.deepEqual(info, {
      seriesName: "Windy City",
      seriesPosition: 5,
      seriesId: undefined,
    });
  });
});

describe("filterSequels", () => {
  it("keeps only Caught Up when volumes 3–5 are on the shelf", () => {
    const shelf = windyCityVolumes([3, 4, 5]);
    const filtered = filterSequels(shelf);

    assert.equal(filtered.length, 1);
    assert.equal(filtered[0]?.id, "wc-3");
    assert.equal(filtered[0]?.title, "Caught Up");
  });

  it("keeps only Mile High when the full Windy City run is listed", () => {
    const shelf = windyCityVolumes([1, 2, 3, 4, 5]);
    const filtered = filterSequels(shelf);

    assert.equal(filtered.length, 1);
    assert.equal(filtered[0]?.id, "wc-1");
    assert.equal(filtered[0]?.title, "Mile High");
  });

  it("groups Windy City books by Goodreads series id despite name drift", () => {
    const shelf = [
      book("wc3", "Caught Up", {
        seriesName: "Windy City",
        seriesPosition: 3,
        seriesId: WINDY_CITY_SERIES_ID,
      }),
      book("wc5", "Rewind It Back", {
        seriesName: "Windy City Series",
        seriesPosition: 5,
        seriesId: WINDY_CITY_SERIES_ID,
      }),
    ];

    const filtered = filterSequels(shelf);
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0]?.id, "wc3");
  });

  it("parses RSS titles end-to-end for Windy City without enrichment", () => {
    const shelf = [
      fromRss("wc3", "Caught Up (Windy City, #3)"),
      fromRss("wc4", "Play Along (Windy City, #4)"),
      fromRss("wc5", "Rewind It Back (Windy City, #5)"),
    ];

    const filtered = filterSequels(shelf);
    assert.deepEqual(
      filtered.map((b) => b.id),
      ["wc3"]
    );
  });

  it("does not hide unrelated standalones or spin-offs", () => {
    const shelf = [
      ...windyCityVolumes([3, 4, 5]),
      book("spinoff", "In Her Own League"),
      book("other", "Unrelated Book"),
    ];

    const filtered = filterSequels(shelf);
    assert.equal(filtered.length, 3);
    assert.ok(filtered.some((b) => b.id === "wc-3"));
    assert.ok(filtered.some((b) => b.id === "spinoff"));
    assert.ok(filtered.some((b) => b.id === "other"));
    assert.ok(!filtered.some((b) => b.id === "wc-5"));
  });

  it("filters later Stormlight books when an earlier volume is on the shelf", () => {
    const shelf = [
      fromRss("sw1", "The Way of Kings (The Stormlight Archive, #1)"),
      fromRss("sw2", "Words of Radiance (The Stormlight Archive, #2)"),
      book("standalone", "Standalone Novel"),
    ];

    const filtered = filterSequels(shelf);
    assert.equal(filtered.length, 2);
    assert.ok(filtered.some((b) => b.id === "sw1"));
    assert.ok(filtered.some((b) => b.id === "standalone"));
    assert.ok(!filtered.some((b) => b.id === "sw2"));
  });
});

describe("countFilteredSequels", () => {
  it("counts hidden Windy City sequels on a 3–5 shelf", () => {
    const shelf = windyCityVolumes([3, 4, 5]);
    assert.equal(countFilteredSequels(shelf), 2);
  });
});
