import { Redis } from "@upstash/redis";
import type { SeriesInfo } from "./sequels";

const CACHE_KEY_PREFIX = "shelf-spin:book:";

export interface CachedBookMetadata {
  seriesName?: string;
  seriesPosition?: number;
  seriesId?: string;
  genres?: string[];
}

export function getCacheRedisConfig(
  env: Record<string, string | undefined> = process.env
) {
  const credentials = [
    [env.SHELF_KV_REST_API_URL, env.SHELF_KV_REST_API_TOKEN],
    [env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN],
    [env.KV_REST_API_URL, env.KV_REST_API_TOKEN],
  ];

  for (const [url, token] of credentials) {
    if (url && token) return { url, token };
  }

  return null;
}

export function getCacheRedis(): Redis | null {
  const config = getCacheRedisConfig();
  if (!config) return null;

  try {
    return new Redis(config);
  } catch {
    return null;
  }
}

export function bookCacheKey(bookId: string): string {
  return `${CACHE_KEY_PREFIX}${bookId}`;
}

export function cacheEntrySatisfies(
  entry: CachedBookMetadata | null | undefined,
  enrichSeries: boolean,
  enrichGenres: boolean
): boolean {
  if (!entry) return false;
  if (
    enrichSeries &&
    (entry.seriesName == null || entry.seriesPosition == null)
  ) {
    return false;
  }
  if (enrichGenres && (!entry.genres || entry.genres.length === 0)) {
    return false;
  }
  return true;
}

export function toCacheEntry(metadata: {
  series: SeriesInfo | null;
  genres: string[];
}): CachedBookMetadata {
  return {
    seriesName: metadata.series?.seriesName,
    seriesPosition: metadata.series?.seriesPosition,
    seriesId: metadata.series?.seriesId,
    genres: metadata.genres.length > 0 ? metadata.genres : undefined,
  };
}

export function fromCacheEntry(entry: CachedBookMetadata): {
  series: SeriesInfo | null;
  genres: string[];
} {
  const series: SeriesInfo | null =
    entry.seriesName != null && entry.seriesPosition != null
      ? {
          seriesName: entry.seriesName,
          seriesPosition: entry.seriesPosition,
          seriesId: entry.seriesId,
        }
      : null;

  return {
    series,
    genres: entry.genres ?? [],
  };
}

export function mergeCacheEntries(
  existing: CachedBookMetadata | null | undefined,
  fresh: CachedBookMetadata
): CachedBookMetadata {
  return {
    seriesName: fresh.seriesName ?? existing?.seriesName,
    seriesPosition: fresh.seriesPosition ?? existing?.seriesPosition,
    seriesId: fresh.seriesId ?? existing?.seriesId,
    genres:
      fresh.genres && fresh.genres.length > 0 ? fresh.genres : existing?.genres,
  };
}

export async function getCachedBookMetadata(
  bookIds: string[]
): Promise<Map<string, CachedBookMetadata>> {
  const redis = getCacheRedis();
  const result = new Map<string, CachedBookMetadata>();
  if (!redis || bookIds.length === 0) return result;

  const keys = bookIds.map(bookCacheKey);
  const values = await redis.mget<CachedBookMetadata[]>(...keys);

  bookIds.forEach((bookId, index) => {
    const value = values[index];
    if (value) result.set(bookId, value);
  });

  return result;
}

export async function setCachedBookMetadata(
  bookId: string,
  metadata: {
    series: SeriesInfo | null;
    genres: string[];
  }
): Promise<void> {
  const redis = getCacheRedis();
  if (!redis) return;

  const fresh = toCacheEntry(metadata);
  const existing = await redis.get<CachedBookMetadata>(bookCacheKey(bookId));
  const merged = mergeCacheEntries(existing, fresh);
  await redis.set(bookCacheKey(bookId), merged);
}
