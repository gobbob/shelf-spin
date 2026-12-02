import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bestCoverUrl } from "./covers";

const COVER_PATH = "https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books/1742233292l/229255839";

describe("Goodreads cover URLs", () => {
  it("upgrades both thumbnail dimensions with a single dot before the file extension", () => {
    for (const size of ["_SX50_", "_SY75_"]) {
      assert.equal(bestCoverUrl(`${COVER_PATH}.${size}.jpg`), `${COVER_PATH}._SY475_.jpg`);
    }
  });

  it("keeps the query and fragment on a resized cover", () => {
    const trailing = "?v=1#cover";
    assert.equal(bestCoverUrl(`${COVER_PATH}._SY75_.jpg${trailing}`), `${COVER_PATH}._SY475_.jpg${trailing}`);
  });

  it("preserves larger Goodreads covers and URLs from other providers", () => {
    for (const url of [
      `${COVER_PATH}._SX300_.jpg`,
      `${COVER_PATH}._SY475_.jpg`,
      `${COVER_PATH}._SY600_.jpg`,
      `${COVER_PATH}.jpg`,
      "https://example.com/cover._SY75_.jpg",
      `${COVER_PATH}.jpg?fallback=other._SX50_.jpg`,
    ]) {
      assert.equal(bestCoverUrl(url), url);
    }
  });
});
