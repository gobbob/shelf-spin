import { getCacheRedis } from "./bookCache";
import type { DiscoverResponse } from "./types";

const CACHE_PREFIX = "shelf-spin:discover:v5:";
const TTL_SECONDS = 24 * 60 * 60;

export function discoverCacheKey(hash: string): string {
  return `${CACHE_PREFIX}${hash}`;
}

export function hashDiscoverParams(params: {
  userId: string;
  tasteShelves: string[];
  constellations: string[];
  dismissed: string[];
  limit: number;
}): string {
  const payload = [
    params.userId,
    params.tasteShelves.join("|"),
    params.constellations.join("|"),
    params.dismissed.join("|"),
    params.limit,
  ].join(":");
  let hash = 0;
  for (let i = 0; i < payload.length; i++) {
    hash = (hash << 5) - hash + payload.charCodeAt(i);
    hash |= 0;
  }
  return String(hash);
}

export async function getCachedDiscover(
  hash: string
): Promise<DiscoverResponse | null> {
  const redis = getCacheRedis();
  if (!redis) return null;
  return redis.get<DiscoverResponse>(discoverCacheKey(hash));
}

export async function setCachedDiscover(
  hash: string,
  response: DiscoverResponse
): Promise<void> {
  const redis = getCacheRedis();
  if (!redis) return;
  await redis.set(discoverCacheKey(hash), response, { ex: TTL_SECONDS });
}
