import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  cacheEntrySatisfies,
  fromCacheEntry,
  getCacheRedisConfig,
  mergeCacheEntries,
  toCacheEntry,
} from "./bookCache";

describe("getCacheRedisConfig", () => {
  it("prefers the Shelf Spin connection over the existing Vercel connection", () => {
    assert.deepEqual(getCacheRedisConfig({
      SHELF_KV_REST_API_URL: "https://shelf.example.com",
      SHELF_KV_REST_API_TOKEN: "shelf-token",
      KV_REST_API_URL: "https://existing.example.com",
      KV_REST_API_TOKEN: "existing-token",
    }), { url: "https://shelf.example.com", token: "shelf-token" });
  });

  it("uses complete URL and token pairs from the same connection", () => {
    assert.deepEqual(getCacheRedisConfig({
      SHELF_KV_REST_API_URL: "https://shelf.example.com",
      UPSTASH_REDIS_REST_TOKEN: "upstash-token",
      KV_REST_API_URL: "https://existing.example.com",
      KV_REST_API_TOKEN: "existing-token",
    }), { url: "https://existing.example.com", token: "existing-token" });

    assert.equal(getCacheRedisConfig({
      SHELF_KV_REST_API_URL: "https://shelf.example.com",
      KV_REST_API_TOKEN: "existing-token",
    }), null);
  });
});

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
