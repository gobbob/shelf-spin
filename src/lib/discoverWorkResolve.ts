import { Redis } from "@upstash/redis";
import { isBookCacheConfigured } from "./bookCache";
import { lookupWorkKeyByTitleAuthor } from "./openLibrary";

const CACHE_PREFIX = "shelf-spin:ol-work:";
const TTL_SECONDS = 7 * 24 * 60 * 60;
const MAX_BOOKS_TO_RESOLVE = 100;
const BATCH_SIZE = 8;

function getRedis(): Redis | null {
  if (!isBookCacheConfigured()) return null;
  try {
    return Redis.fromEnv();
  } catch {
    return null;
  }
}

function cacheKey(bookId: string): string {
  return `${CACHE_PREFIX}${bookId}`;
}

async function getCachedWorkKey(bookId: string): Promise<string | null | undefined> {
  const redis = getRedis();
  if (!redis) return undefined;
  const value = await redis.get<string | null>(cacheKey(bookId));
  return value;
}

async function setCachedWorkKey(bookId: string, workKey: string | null): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.set(cacheKey(bookId), workKey, { ex: TTL_SECONDS });
}

/**
 * Resolve Open Library work keys for shelf books so translations/editions dedupe.
 */
export async function resolveShelfWorkKeys(
  books: Array<{ id: string; title: string; author: string }>
): Promise<Set<string>> {
  const workKeys = new Set<string>();
  const toResolve = books.slice(0, MAX_BOOKS_TO_RESOLVE);

  for (let i = 0; i < toResolve.length; i += BATCH_SIZE) {
    const batch = toResolve.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (book) => {
        let workKey: string | null | undefined = await getCachedWorkKey(book.id);

        if (workKey === undefined) {
          workKey = await lookupWorkKeyByTitleAuthor(book.title, book.author);
          await setCachedWorkKey(book.id, workKey);
        }

        if (workKey) workKeys.add(workKey);
      })
    );
  }

  return workKeys;
}
