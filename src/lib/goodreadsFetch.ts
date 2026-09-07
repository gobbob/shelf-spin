export const GOODREADS_USER_AGENT = "ShelfSpin/1.0 (personal book picker)";
export const FETCH_TIMEOUT_MS = 2500;
export const MAX_FETCH_RETRIES = 3;
export const INITIAL_RETRY_DELAY_MS = 2000;

/** Book page fetches: small parallel batches with a short pause between them. */
export const BOOK_FETCH_CONCURRENCY = 3;
export const BOOK_FETCH_BATCH_DELAY_MS = 2500;

/** Max unique book pages enriched per shelf load (series + genres share one fetch). */
export const MAX_BOOK_ENRICH_PER_REQUEST = 20;

/** Pause between paginated RSS requests. */
export const RSS_PAGE_DELAY_MS = 500;

const RETRYABLE_STATUS = new Set([429, 503]);

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchGoodreadsUrl(
  url: string,
  init: RequestInit & { next?: { revalidate: number } } = {}
): Promise<Response> {
  let delay = INITIAL_RETRY_DELAY_MS;

  for (let attempt = 1; attempt <= MAX_FETCH_RETRIES; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        ...init,
        headers: {
          "User-Agent": GOODREADS_USER_AGENT,
          ...init.headers,
        },
        signal: controller.signal,
      });

      if (
        RETRYABLE_STATUS.has(response.status) &&
        attempt < MAX_FETCH_RETRIES
      ) {
        await sleep(delay);
        delay *= 2;
        continue;
      }

      return response;
    } catch (error) {
      if (attempt >= MAX_FETCH_RETRIES) throw error;
      await sleep(delay);
      delay *= 2;
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error(`Failed to fetch Goodreads URL after ${MAX_FETCH_RETRIES} attempts`);
}

export async function mapInRateLimitedBatches<T, R>(
  items: T[],
  concurrency: number,
  batchDelayMs: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];

  const results: R[] = [];

  for (let i = 0; i < items.length; i += concurrency) {
    const batch = items.slice(i, i + concurrency);
    const batchResults = await Promise.all(batch.map(fn));
    results.push(...batchResults);

    if (i + concurrency < items.length && batchDelayMs > 0) {
      await sleep(batchDelayMs);
    }
  }

  return results;
}
