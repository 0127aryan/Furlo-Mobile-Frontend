import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'furlo_access_token';
const REFRESH_TOKEN_KEY = 'furlo_refresh_token';
const AUTH_CACHE_KEY = 'furlo_auth_cache';
const OAUTH_PENDING_STATE_KEY = 'furlo_oauth_pending_state';
const OAUTH_PENDING_TTL_MS = 15 * 60 * 1000;

/** Android SecureStore rejects values over ~2048 bytes; JWTs can exceed that. */
const CHUNK_SIZE = 1800;

let memoryAccessToken: string | null | undefined;
let memoryRefreshToken: string | null | undefined;

async function setSecureItem(key: string, value: string): Promise<void> {
  const chunks = Math.ceil(value.length / CHUNK_SIZE) || 1;
  await SecureStore.setItemAsync(`${key}_n`, String(chunks));
  const writes: Promise<void>[] = [];
  for (let i = 0; i < chunks; i += 1) {
    writes.push(
      SecureStore.setItemAsync(`${key}_${i}`, value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE)),
    );
  }
  writes.push(SecureStore.deleteItemAsync(key).catch(() => undefined));
  await Promise.all(writes);
}

async function getSecureItem(key: string): Promise<string | null> {
  const countRaw = await SecureStore.getItemAsync(`${key}_n`);
  if (countRaw) {
    const count = Number(countRaw);
    const reads: Promise<string | null>[] = [];
    for (let i = 0; i < count; i += 1) {
      reads.push(SecureStore.getItemAsync(`${key}_${i}`));
    }
    const parts = await Promise.all(reads);
    const joined = parts.map((p) => p ?? '').join('');
    return joined.length > 0 ? joined : null;
  }
  return SecureStore.getItemAsync(key);
}

async function deleteSecureItem(key: string): Promise<void> {
  const countRaw = await SecureStore.getItemAsync(`${key}_n`);
  const deletes: Promise<unknown>[] = [SecureStore.deleteItemAsync(key).catch(() => undefined)];
  if (countRaw) {
    const count = Number(countRaw);
    deletes.push(SecureStore.deleteItemAsync(`${key}_n`).catch(() => undefined));
    for (let i = 0; i < count; i += 1) {
      deletes.push(SecureStore.deleteItemAsync(`${key}_${i}`).catch(() => undefined));
    }
  }
  await Promise.all(deletes);
}

export async function getAccessToken(): Promise<string | null> {
  if (memoryAccessToken !== undefined) return memoryAccessToken;
  memoryAccessToken = await getSecureItem(ACCESS_TOKEN_KEY);
  return memoryAccessToken;
}

export async function getRefreshToken(): Promise<string | null> {
  if (memoryRefreshToken !== undefined) return memoryRefreshToken;
  memoryRefreshToken = await getSecureItem(REFRESH_TOKEN_KEY);
  return memoryRefreshToken;
}

export async function setTokens(accessToken: string, refreshToken?: string | null): Promise<void> {
  memoryAccessToken = accessToken;
  if (refreshToken) {
    memoryRefreshToken = refreshToken;
  }
  await Promise.all([
    setSecureItem(ACCESS_TOKEN_KEY, accessToken),
    refreshToken ? setSecureItem(REFRESH_TOKEN_KEY, refreshToken) : Promise.resolve(),
  ]);
}

export async function clearTokens(): Promise<void> {
  memoryAccessToken = null;
  memoryRefreshToken = null;
  await Promise.all([
    deleteSecureItem(ACCESS_TOKEN_KEY),
    deleteSecureItem(REFRESH_TOKEN_KEY),
    deleteSecureItem(AUTH_CACHE_KEY),
  ]);
}

export async function setAuthCache(value: string): Promise<void> {
  await setSecureItem(AUTH_CACHE_KEY, value);
}

export async function getAuthCache(): Promise<string | null> {
  return getSecureItem(AUTH_CACHE_KEY);
}

export async function setPendingOAuthState(state: string): Promise<void> {
  await SecureStore.setItemAsync(
    OAUTH_PENDING_STATE_KEY,
    JSON.stringify({ state, at: Date.now() }),
  );
}

export async function consumePendingOAuthState(): Promise<string | null> {
  const raw = await SecureStore.getItemAsync(OAUTH_PENDING_STATE_KEY);
  await SecureStore.deleteItemAsync(OAUTH_PENDING_STATE_KEY).catch(() => undefined);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { state?: string; at?: number };
    if (!parsed.state || !parsed.at || Date.now() - parsed.at > OAUTH_PENDING_TTL_MS) {
      return null;
    }
    return parsed.state;
  } catch {
    return null;
  }
}
