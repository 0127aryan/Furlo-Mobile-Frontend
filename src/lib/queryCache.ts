type CacheEntry<T> = {
  value: T;
  storedAt: number;
};

const memory = new Map<string, CacheEntry<unknown>>();

export function readQueryCache<T>(key: string, maxAgeMs = 60_000): T | null {
  const entry = memory.get(key);
  if (!entry) return null;
  if (Date.now() - entry.storedAt > maxAgeMs) return null;
  return entry.value as T;
}

export function writeQueryCache<T>(key: string, value: T): void {
  memory.set(key, { value, storedAt: Date.now() });
}

export function feedCacheKey(petId?: string, hashtag?: string | null) {
  return `feed:${petId || 'none'}:${hashtag || 'all'}`;
}

export function hashtagsCacheKey() {
  return 'trending-hashtags';
}
