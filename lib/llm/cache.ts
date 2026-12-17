// Bounded in-memory cache of AI-written sentences (NFR5.6, NFR5.8, NFR5.11, NFR5.12).
// An entry is the expiry time and the sentences by product id, nothing else: no analysis
// text, no address. The key is an HMAC-SHA256 made with a random secret that lives only in
// this process, so it cannot be rebuilt from outside and is not a plain hash of user text.

import { createHmac, randomBytes } from 'node:crypto';

export const CACHE_TTL_MS = 10 * 60 * 1000;
export const CACHE_MAX_ENTRIES = 100;

// 32 random bytes, created once when the module loads.
const SECRET = randomBytes(32);

/** Cache key for the cleaned analysis text and the budget tier ('' for none). */
export function makeCacheKey(analysisText: string, tier: string): string {
  return createHmac('sha256', SECRET).update(`${analysisText}|${tier}`).digest('hex');
}

/** Sentences keyed by product id. */
export type WhyMap = Record<string, string>;

interface Entry {
  expiresAt: number;
  why: WhyMap;
}

export interface WhyCache {
  get(key: string): WhyMap | undefined;
  set(key: string, why: WhyMap): void;
  size(): number;
  /** For tests: what the cache holds. */
  inspect(): { key: string; entry: Entry }[];
}

export function createWhyCache(options: { now: () => number }): WhyCache {
  const entries = new Map<string, Entry>();
  return {
    get(key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      if (options.now() >= entry.expiresAt) {
        entries.delete(key);
        return undefined;
      }
      return { ...entry.why };
    },
    set(key, why) {
      // Re-setting a key makes it the newest, so the oldest is always the first in the Map.
      entries.delete(key);
      entries.set(key, { expiresAt: options.now() + CACHE_TTL_MS, why: { ...why } });
      while (entries.size > CACHE_MAX_ENTRIES) {
        const oldest = entries.keys().next().value;
        if (oldest === undefined) break;
        entries.delete(oldest);
      }
    },
    size: () => entries.size,
    inspect: () => [...entries].map(([key, entry]) => ({ key, entry })),
  };
}
