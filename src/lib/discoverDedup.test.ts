import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  dedupeEditions,
  excludeByWorkKey,
  excludeOnShelf,
  excludeUnreadySeries,
  isDiscoveryEdition,
  normalizeTitleAuthor,
  shelfMatchKeys,
} from "./discoverDedup";
import { isEnglishLanguage } from "./openLibrary";
import type { OlSearchResult } from "./openLibrary";
import type { Book } from "./types";

function ol(
  title: string,
  author: string,
  extra: Partial<OlSearchResult> = {}
): OlSearchResult {
  const workKey = extra.workKey ?? `works/OL-${title.replace(/\s/g, "")}`;
  return {
    id: `openlibrary:${workKey}`,
    workKey,
    title,
    author,
    subjects: [],
    languages: ["eng"],
    ...extra,
  };
}

describe("discoverDedup", () => {
  it("normalizes title and author for matching", () => {
    const key = normalizeTitleAuthor("The Way of Kings!", "Brandon Sanderson");
    assert.ok(key.includes("way of kings"));
    assert.ok(key.includes("brandon sanderson"));
  });

  it("dedupes editions preferring isbn and cover", () => {
    const deduped = dedupeEditions([
      ol("Dune", "Herbert", { workKey: "works/OL123W" }),
      ol("Dune", "Herbert", {
        workKey: "works/OL123W",
        isbn: "9780000000000",
        coverUrl: "http://x",
      }),
    ]);
    assert.equal(deduped.length, 1);
    assert.ok(deduped[0].isbn);
  });

  it("excludes candidates matching shelf work keys", () => {
    const excluded = new Set(["works/OL123W"]);
    const remaining = excludeByWorkKey(
      [
        ol("Dune", "Herbert", { workKey: "works/OL123W" }),
        ol("New Book", "Someone", { workKey: "works/OL999W" }),
      ],
      excluded
    );
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].title, "New Book");
  });

  it("excludes books already on shelf", () => {
    const shelf: Book[] = [
      { id: "1", title: "Dune", author: "Frank Herbert" },
    ];
    const keys = shelfMatchKeys(shelf);
    const remaining = excludeOnShelf(
      [ol("Dune", "Frank Herbert"), ol("New Book", "Someone")],
      keys
    );
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].title, "New Book");
  });

  it("allows an opener and the next numbered volume after a finished book", () => {
    const read: Book[] = [{ id: "1", title: "Second", author: "A. Writer", seriesName: "The Saga Series", seriesPosition: 2 }];
    const novels = [
      ol("First", "A. Writer", { series: { seriesName: "Saga", seriesPosition: 1 } }),
      ol("Third", "A Writer", { series: { seriesName: "Saga", seriesPosition: 3 } }),
      ol("Fourth", "A Writer", { series: { seriesName: "Saga", seriesPosition: 4 } }),
      ol("Another Third", "B Writer", { series: { seriesName: "Saga", seriesPosition: 3 } }),
    ];
    assert.deepEqual(excludeUnreadySeries(novels, read).map(({ title }) => title), ["First", "Third"]);
  });

  it("recognizes a named sequel in either book’s description", () => {
    const first = ol("Bright Door", "A. Writer", { description: "A fantasy. Don't miss the eagerly awaited sequel, **Dark Door**." });
    const sequel = ol("Dark Door", "A. Writer");
    const other = ol("Red Door", "A. Writer", { description: "In the thrilling sequel to *Bright Door*, a hidden passage appears." });
    const independent = ol("Yellow Door", "B. Writer", { description: "A standalone sequel to Green Door." });
    const candidates = [first, sequel, other, independent];

    assert.deepEqual(excludeUnreadySeries(candidates, []).map(({ title }) => title), ["Bright Door", "Yellow Door"]);
    const read: Book[] = [{ id: "1", title: "Bright Door", author: "A Writer" }];
    assert.deepEqual(excludeUnreadySeries(candidates.slice(1), read, candidates), [sequel, other, independent]);
  });

  it("keeps age-appropriate standalone works alongside editions intended for younger tastes", () => {
    const guide = ol("A Character Encyclopedia", "Writer", { subjects: ["Horror"] });
    const children = ol("Castle at Night", "Writer", { subjects: ["Children's fiction", "Horror"] });
    const youngAdult = ol("Twilight Castle", "Writer", { subjects: ["Children's fiction", "Young Adult Fiction / Fantasy"] });
    assert.equal(isDiscoveryEdition(guide, true), false);
    assert.equal(isDiscoveryEdition(children, false), false);
    assert.equal(isDiscoveryEdition(children, true), true);
    assert.equal(isDiscoveryEdition(youngAdult, false), true);
  });
});

describe("isEnglishLanguage", () => {
  it("accepts english and unknown language", () => {
    assert.equal(isEnglishLanguage(["eng"]), true);
    assert.equal(isEnglishLanguage([]), true);
  });

  it("rejects spanish-only", () => {
    assert.equal(isEnglishLanguage(["spa"]), false);
  });
});
