import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { getSupabaseConfig } from '@/api/auth';

let client: SupabaseClient | null = null;
let clientPromise: Promise<SupabaseClient | null> | null = null;

export async function getSupabase(): Promise<SupabaseClient | null> {
  if (client) return client;
  if (clientPromise) return clientPromise;

  clientPromise = (async () => {
    try {
      const config = await getSupabaseConfig();
      if (!config.supabaseUrl || !config.supabaseAnonKey) {
        return null;
      }
      client = createClient(config.supabaseUrl, config.supabaseAnonKey);
      return client;
    } catch {
      return null;
    } finally {
      clientPromise = null;
    }
  })();

  return clientPromise;
}
