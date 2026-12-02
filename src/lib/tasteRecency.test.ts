import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  inferReadAtFromFeedPosition,
  recencyWeight,
} from "./tasteRecency";

describe("recencyWeight", () => {
  it("decays older reads", () => {
    const now = Date.parse("2026-01-01T00:00:00Z");
    const recent = recencyWeight(now - 14 * 24 * 60 * 60 * 1000, now);
    const old = recencyWeight(now - 800 * 24 * 60 * 60 * 1000, now);
    assert.ok(recent > old);
  });
});

describe("inferReadAtFromFeedPosition", () => {
  it("steps back in time by shelf position", () => {
    const now = Date.parse("2026-01-01T00:00:00Z");
    const first = inferReadAtFromFeedPosition(0, now);
    const third = inferReadAtFromFeedPosition(2, now);
    assert.ok(first > third);
  });
});
