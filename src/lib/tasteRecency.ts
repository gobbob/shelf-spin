/** Half-life for read-date decay (~6 months). */
export const READ_RECENCY_HALF_LIFE_DAYS = 180;

/** Extra weight for reads in the last ~3 months. */
export const RECENT_READ_WINDOW_DAYS = 90;

export const RECENT_READ_MULTIPLIER = 2;

/** ~one week per RSS position when Goodreads omits read dates. */
export const FEED_POSITION_DAYS = 7;

export function recencyWeight(
  readAtMs: number | undefined,
  now = Date.now()
): number {
  if (!readAtMs) return 0.55;

  const ageDays = (now - readAtMs) / (1000 * 60 * 60 * 24);
  const halfLife = READ_RECENCY_HALF_LIFE_DAYS;
  return Math.max(0.12, Math.pow(0.5, ageDays / halfLife));
}

export function isRecentRead(
  readAtMs: number | undefined,
  now = Date.now()
): boolean {
  if (!readAtMs) return false;
  const ageDays = (now - readAtMs) / (1000 * 60 * 60 * 24);
  return ageDays <= RECENT_READ_WINDOW_DAYS;
}

export function inferReadAtFromFeedPosition(
  position: number,
  now = Date.now()
): number {
  return now - position * FEED_POSITION_DAYS * 24 * 60 * 60 * 1000;
}

export function parseGoodreadsTimestamp(
  ...values: Array<string | undefined>
): number | undefined {
  for (const raw of values) {
    if (!raw?.trim()) continue;
    const ms = Date.parse(raw);
    if (!Number.isNaN(ms)) return ms;
  }
  return undefined;
}
