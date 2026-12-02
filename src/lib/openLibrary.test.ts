import assert from "node:assert/strict";
import { it } from "node:test";
import { fetchOpenLibraryCandidates } from "./openLibrary";

it("searches each taste genre across all years and keeps a separate recent pool", async (t) => {
  const subjects = ["thriller", "fantasy", "horror", "romance", "science_fiction"];
  const queries: string[] = [];
  t.mock.method(globalThis, "fetch", async (input: string) => {
    const url = new URL(input);
    queries.push(url.searchParams.get("q") ?? "");
    return Response.json({ docs: [] });
  });

  await fetchOpenLibraryCandidates(subjects, [], [], 2026);

  const unrestricted = queries.filter((query) => !query.includes("first_publish_year:"));
  assert.deepEqual(unrestricted, subjects.map((subject) => `subject:"${subject.replaceAll("_", " ")}"`));
  assert.equal(queries.length, 8);
  assert.ok(queries.some((query) => query.includes('subject:"science fiction"') && query.includes("first_publish_year:[2021 TO 2026]")));
});
