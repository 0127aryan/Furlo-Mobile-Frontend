import { getFeed, getTrendingHashtags } from '@/api/posts';
import { PAGE_SIZE } from '@/lib/pagination';
import { feedCacheKey, hashtagsCacheKey, writeQueryCache } from '@/lib/queryCache';
import { getSupabase } from '@/lib/supabase';

let inFlight: Promise<void> | null = null;
let inFlightPetId: string | undefined;

/** Warm the home feed, hashtags, and realtime client while session restore finishes. */
export function prefetchHome(petId?: string): Promise<void> {
  if (inFlight && inFlightPetId === petId) return inFlight;

  inFlightPetId = petId;
  inFlight = Promise.allSettled([
    getFeed(petId, undefined, { page: 1, limit: PAGE_SIZE }).then((page) => {
      writeQueryCache(feedCacheKey(petId), page);
    }),
    getTrendingHashtags().then((tags) => {
      if (Array.isArray(tags)) writeQueryCache(hashtagsCacheKey(), tags);
    }),
    getSupabase(),
  ]).then(() => undefined).finally(() => {
    if (inFlightPetId === petId) {
      inFlight = null;
    }
  });

  return inFlight;
}
