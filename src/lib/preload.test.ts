import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  aggregateCoverSpace,
  constrainCoverSpace,
  preloadCoverImages,
} from "./preload";

describe("aggregateCoverSpace", () => {
  it("uses the widest and tallest cover dimensions", () => {
    const space = aggregateCoverSpace([
      { width: 200, height: 300 },
      { width: 250, height: 280 },
      { width: 180, height: 350 },
    ]);

    assert.deepEqual(space, { width: 250, height: 350 });
  });

  it("returns null for an empty list", () => {
    assert.equal(aggregateCoverSpace([]), null);
  });
});

describe("preloadCoverImages", () => {
  it("warms each unique URL at the requested priority and tolerates failed images", async (t) => {
    const requests: Array<{ url: string; priority: string; referrerPolicy: string }> = [];
    const originalImage = Object.getOwnPropertyDescriptor(globalThis, "Image");

    class MockImage {
      fetchPriority = "auto";
      referrerPolicy = "";
      onload?: () => void;
      onerror?: () => void;

      set src(url: string) {
        requests.push({ url, priority: this.fetchPriority, referrerPolicy: this.referrerPolicy });
        if (url === "missing.jpg") this.onerror?.();
        else this.onload?.();
      }
    }

    Object.defineProperty(globalThis, "Image", { configurable: true, value: MockImage });
    t.after(() => {
      if (originalImage) Object.defineProperty(globalThis, "Image", originalImage);
      else Reflect.deleteProperty(globalThis, "Image");
    });

    await preloadCoverImages([{ coverUrl: "cover.jpg" }, {}, { coverUrl: "cover.jpg" }, { coverUrl: "missing.jpg" }], "low");
    assert.deepEqual(requests, [
      { url: "cover.jpg", priority: "low", referrerPolicy: "no-referrer" },
      { url: "missing.jpg", priority: "low", referrerPolicy: "no-referrer" },
    ]);
  });
});

describe("constrainCoverSpace", () => {
  it("scales down proportionally when larger than the max bounds", () => {
    const constrained = constrainCoverSpace(
      { width: 400, height: 600 },
      200,
      300
    );

    assert.deepEqual(constrained, { width: 200, height: 300 });
  });

  it("leaves smaller covers unchanged", () => {
    const constrained = constrainCoverSpace(
      { width: 120, height: 180 },
      200,
      300
    );

    assert.deepEqual(constrained, { width: 120, height: 180 });
  });
});
