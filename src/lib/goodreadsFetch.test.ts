import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapInRateLimitedBatches, sleep } from "./goodreadsFetch";

describe("mapInRateLimitedBatches", () => {
  it("processes items in batches with delay between batches", async () => {
    const startedAt: number[] = [];

    await mapInRateLimitedBatches(
      ["a", "b", "c"],
      2,
      20,
      async (item) => {
        startedAt.push(Date.now());
        await sleep(1);
        return item;
      }
    );

    assert.equal(startedAt.length, 3);
    assert.ok(startedAt[2] - startedAt[1] >= 15);
  });

  it("returns empty array for no items", async () => {
    const result = await mapInRateLimitedBatches([], 2, 20, async (item) => item);
    assert.deepEqual(result, []);
  });
});
