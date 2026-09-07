import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseProfileNameFromHtml } from "./profileEnrichment";

describe("parseProfileNameFromHtml", () => {
  it("reads display name from og:title", () => {
    const html =
      '<meta property="og:title" content="Rhian" /><title>Rhian (545 books)</title>';
    assert.equal(parseProfileNameFromHtml(html), "Rhian");
  });

  it("returns null when og:title is missing", () => {
    assert.equal(parseProfileNameFromHtml("<html></html>"), null);
  });
});
