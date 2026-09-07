import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseGenresFromBookPageHtml } from "./genreEnrichment";
import { parseSeriesFromBookPageHtml } from "./seriesEnrichment";

describe("parseSeriesFromBookPageHtml", () => {
  it("reads series metadata from embedded JSON", () => {
    const html =
      '"bookSeries":[{"userPosition":"2","series":{"id":"344628","title":"Windy City"}}]';
    const series = parseSeriesFromBookPageHtml(html);
    assert.deepEqual(series, {
      seriesName: "Windy City",
      seriesPosition: 2,
      seriesId: "344628",
    });
  });
});

describe("parseGenresFromBookPageHtml", () => {
  it("reads genre names from embedded JSON", () => {
    const html =
      '"bookGenres":[{"genre":{"__typename":"Genre","name":"Romance"}},{"genre":{"__typename":"Genre","name":"Fantasy"}}]';
    assert.deepEqual(parseGenresFromBookPageHtml(html), ["Romance", "Fantasy"]);
  });
});
