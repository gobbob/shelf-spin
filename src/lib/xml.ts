/** Coerce XML parser values (string, number, or CDATA object) to a trimmed string. */
export function textContent(value: unknown): string | undefined {
  if (value == null) return undefined;
  if (Array.isArray(value)) {
    for (const entry of value) {
      const text = textContent(entry);
      if (text) return text;
    }
    return undefined;
  }
  if (typeof value === "string") return value.trim() || undefined;
  if (typeof value === "number") return String(value);
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if ("#text" in record) return textContent(record["#text"]);
  }
  const asString = String(value).trim();
  return asString && asString !== "[object Object]" ? asString : undefined;
}

/** Prefer Goodreads large cover; fall back to medium/small without destructive transforms. */
export function pickCoverUrl(...candidates: (unknown)[]): string | undefined {
  for (const candidate of candidates) {
    const url = textContent(candidate);
    if (url?.startsWith("http")) return url;
  }
  return undefined;
}
