import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  dedupeEditions,
  excludeByWorkKey,
  excludeOnShelf,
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
