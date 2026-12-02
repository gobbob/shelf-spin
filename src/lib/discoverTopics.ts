import { normalizeSubject } from "./discoverSubjects";

export type ReadingTopic = {
  subject: string;
  key: string;
  fromTitle: string;
  weight: number;
};

const GENERIC_TOPICS = new Set([
  "general", "other", "miscellaneous", "collections", "anthologies", "short_stories", "fiction", "nonfiction",
]);

/** Read catalog headings such as “Fiction, thrillers, psychological”. */
export function catalogTopics(subjects: string[]): Map<string, string> {
  const topics = new Map<string, string>();

  for (const subject of subjects) {
    const [section, genre, topic] = subject.split(/[,/]/).map(normalizeSubject);
    if (!genre || !topic || GENERIC_TOPICS.has(topic)) continue;
    const category = section.replace(/^(?:young_adult|juvenile)_fiction$/, "fiction");
    if (category !== "fiction" && category !== "nonfiction") continue;

    const key = [category, genre, topic].join(" ");
    topics.set(key, subject);
  }

  return topics;
}
