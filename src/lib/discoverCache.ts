import { Redis } from "@upstash/redis";
import type { DiscoverResponse } from "./types";
import { isBookCacheConfigured } from "./bookCache";

const CACHE_PREFIX = "shelf-spin:discover:";
const TTL_SECONDS = 24 * 60 * 60;

function getRedis(): Redis | null {
  if (!isBookCacheConfigured()) return null;
  try {
    return Redis.fromEnv();
  } catch {
    return null;
  }
}

export function discoverCacheKey(hash: string): string {
  return `${CACHE_PREFIX}${hash}`;
}

export function hashDiscoverParams(params: {
  userId: string;
  tasteShelves: string[];
  constellations: string[];
  dismissed: string[];
}): string {
  const payload = [
    params.userId,
    params.tasteShelves.join("|"),
    params.constellations.join("|"),
    params.dismissed.join("|"),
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
  const redis = getRedis();
  if (!redis) return null;
  return redis.get<DiscoverResponse>(discoverCacheKey(hash));
}

export async function setCachedDiscover(
  hash: string,
  response: DiscoverResponse
): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.set(discoverCacheKey(hash), response, { ex: TTL_SECONDS });
}
