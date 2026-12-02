const MAX_BLURB_WORDS = 85;

export function openLibraryWorkId(id: string): string | undefined {
  return id.match(/^(?:openlibrary:)?(?:works\/)?(OL\d+W)$/)?.[1];
}

export function excerptBlurb(description: unknown): string | undefined {
  const value = typeof description === "object" && description !== null && "value" in description
    ? description.value
    : description;
  if (typeof value !== "string") return undefined;

  const paragraphs = value.split(/^\s*---\s*$/m, 1)[0].split(/\n\s*\n/);
  const [lead, followup] = paragraphs;
  const hasBibliographicLead = /\b(?:first published|(?:novel|novella|short story) by)\b/i.test(lead);
  const synopsis = hasBibliographicLead && followup && followup.trim().length > 80 ? paragraphs.slice(1) : paragraphs;

  const text = synopsis.join("\n\n")
    .replace(/^\s*\[\d+\]:[^\n]*/gm, "")
    .replace(/\[(?:source|read more)\](?:\[\d+\]|\([^)]+\))/gi, "")
    .replace(/\[([^\]]+)\](?:\[\d+\]|\([^)]+\))/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/[*_]{1,3}/g, "")
    .replace(/&(?:nbsp|amp|quot|apos|#39);/g, (entity) => ({
      "&nbsp;": " ", "&amp;": "&", "&quot;": '"', "&apos;": "'", "&#39;": "'",
    }[entity] ?? entity))
    .replace(/\s+/g, " ")
    .trim();

  if (!text) return undefined;
  const words = text.split(" ");
  if (words.length < 6) return undefined;
  if (words.length <= MAX_BLURB_WORDS) return text;

  const excerpt = words.slice(0, MAX_BLURB_WORDS).join(" ");
  const sentenceEnd = [...excerpt.matchAll(/[.!?](?=\s|$)/g)].at(-1)?.index ?? 0;
  return sentenceEnd > excerpt.length * 0.6 ? excerpt.slice(0, sentenceEnd + 1) : `${excerpt}…`;
}
