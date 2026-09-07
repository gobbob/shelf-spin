import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extractUserId,
  formatSlugAsName,
  parseProfileInput,
} from "./userId";

describe("formatSlugAsName", () => {
  it("title-cases hyphenated slugs", () => {
    assert.equal(formatSlugAsName("robbob"), "Robbob");
    assert.equal(formatSlugAsName("jane-doe"), "Jane Doe");
  });
});

describe("parseProfileInput", () => {
  it("parses profile URLs with slug names", () => {
    const result = parseProfileInput(
      "https://www.goodreads.com/user/show/12457979-robbob"
    );
    assert.deepEqual(result, { userId: "12457979", name: "Robbob" });
  });

  it("parses bare numeric ids", () => {
    assert.deepEqual(parseProfileInput("12457979"), {
      userId: "12457979",
      name: "User 12457979",
    });
  });

  it("returns null for invalid input", () => {
    assert.equal(parseProfileInput("not-a-profile"), null);
  });
});

describe("extractUserId", () => {
  it("delegates to parseProfileInput", () => {
    assert.equal(
      extractUserId("https://www.goodreads.com/user/show/99-test-user"),
      "99"
    );
  });
});
