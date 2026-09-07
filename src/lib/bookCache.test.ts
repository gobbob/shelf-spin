import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  cacheEntrySatisfies,
  fromCacheEntry,
  mergeCacheEntries,
  toCacheEntry,
} from "./bookCache";

describe("cacheEntrySatisfies", () => {
  it("requires series fields when series enrichment is enabled", () => {
    assert.equal(cacheEntrySatisfies({ genres: ["Fantasy"] }, true, false), false);
    assert.equal(
      cacheEntrySatisfies(
        { seriesName: "Stormlight", seriesPosition: 1, genres: ["Fantasy"] },
        true,
        true
      ),
      true
    );
  });

  it("requires genres when genre enrichment is enabled", () => {
    assert.equal(
      cacheEntrySatisfies(
        { seriesName: "Stormlight", seriesPosition: 1 },
        false,
        true
      ),
      false
    );
    assert.equal(
      cacheEntrySatisfies({ genres: ["Fantasy"] }, false, true),
      true
    );
  });
});

describe("mergeCacheEntries", () => {
  it("keeps existing genres when a fresh fetch only adds series", () => {
    const merged = mergeCacheEntries(
      { genres: ["Romance"] },
      { seriesName: "Windy City", seriesPosition: 2 }
    );
    assert.equal(merged.seriesName, "Windy City");
    assert.equal(merged.seriesPosition, 2);
    assert.deepEqual(merged.genres, ["Romance"]);
  });
});

describe("cache round trip", () => {
  it("preserves series and genres through cache helpers", () => {
    const metadata = toCacheEntry({
      series: { seriesName: "Windy City", seriesPosition: 2, seriesId: "344628" },
      genres: ["Romance", "Sports Romance"],
    });
    const restored = fromCacheEntry(metadata);
    assert.equal(restored.series?.seriesName, "Windy City");
    assert.deepEqual(restored.genres, ["Romance", "Sports Romance"]);
  });
});
