import assert from "node:assert/strict";
import { it } from "node:test";
import { GET } from "../app/api/discover/blurb/route";
import { excerptBlurb, openLibraryWorkId } from "./discoverBlurb";

it("cleans work descriptions and keeps a short, readable excerpt", () => {
  const paragraph = "A lone traveller takes a road into the mountains. ";
  const description = {
    value: `<p>**A mystery** &amp; a promise.</p> ${paragraph.repeat(14)}\n\n[Source][1]\n[1]: https://example.com`,
  };
  const blurb = excerptBlurb(description);
  assert.ok(blurb);
  assert.ok(blurb.startsWith("A mystery & a promise."));
  assert.ok(blurb.split(" ").length <= 85);
  assert.match(blurb, /mountains\.$/);
  assert.equal(excerptBlurb("[Source][1]\n[1]: https://example.com"), undefined);
  assert.equal(excerptBlurb({ value: 22 }), undefined);
  assert.equal(excerptBlurb("Best book ever."), undefined);
  const plot = "An engineer arrives at an isolated lunar station and discovers that several crew members have mysteriously disappeared.";
  assert.equal(excerptBlurb(`First published in 1970, this novel was a bestseller.\n\n${plot}`), plot);
});

it("uses an English edition synopsis when the work has no usable blurb", async (t) => {
  const expected = "A quiet story of a distant island.";
  const catalog = t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url.endsWith("OL123W.json")) return Response.json({ description: "An excellent read." });
    assert.match(url, /OL123W\/editions\.json\?limit=12$/);
    return Response.json({ entries: [
      { description: "Another description in an unlabelled edition." },
      { description: expected, languages: [{ key: "/languages/eng" }] },
    ] });
  });

  const response = await GET(new Request("http://localhost/api/discover/blurb?work=OL123W"));
  assert.deepEqual(await response.json(), { blurb: expected });
  assert.equal(catalog.mock.callCount(), 2);
});

it("looks up a valid work ID and rejects malformed IDs before fetching", async (t) => {
  const catalog = t.mock.method(globalThis, "fetch", async (url: string) => {
    assert.equal(url, "https://openlibrary.org/works/OL123W.json");
    return Response.json({ description: { value: "A quiet story of a distant island." } });
  });
  assert.equal(openLibraryWorkId("openlibrary:works/OL123W"), "OL123W");

  const invalid = await GET(new Request("http://localhost/api/discover/blurb?work=../OL123W"));
  assert.equal(invalid.status, 400);
  assert.equal(catalog.mock.callCount(), 0);

  const result = await GET(new Request("http://localhost/api/discover/blurb?work=OL123W"));
  assert.deepEqual(await result.json(), { blurb: "A quiet story of a distant island." });
});
