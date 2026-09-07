import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  aggregateCoverSpace,
  constrainCoverSpace,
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
