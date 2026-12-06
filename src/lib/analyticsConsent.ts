import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'

export const ANALYTICS_CONSENT_KEY = 'furlo_analytics_consent'

export type AnalyticsConsent = 'granted' | 'denied' | null

type ConsentListener = (value: AnalyticsConsent) => void
const listeners = new Set<ConsentListener>()

let cachedConsent: AnalyticsConsent | undefined
let inflightRead: Promise<AnalyticsConsent> | null = null

function parseConsent(value: string | null | undefined): AnalyticsConsent {
  if (value === 'granted' || value === 'denied') return value
  return null
}

async function readRawStorage(key: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      return globalThis.localStorage?.getItem(key) ?? null
    }
    return await SecureStore.getItemAsync(key)
  } catch {
    return null
  }
}

async function writeRawStorage(key: string, value: string | null): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (value) globalThis.localStorage?.setItem(key, value)
      else globalThis.localStorage?.removeItem(key)
      return
    }
    if (value) {
      await SecureStore.setItemAsync(key, value)
    } else {
      await SecureStore.deleteItemAsync(key)
    }
  } catch {
    // Ignore storage errors; in-memory state still updates for this session.
  }
}

export function peekAnalyticsConsent(): AnalyticsConsent | undefined {
  return cachedConsent
}

export function subscribeAnalyticsConsent(listener: ConsentListener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export async function readAnalyticsConsent(): Promise<AnalyticsConsent> {
  if (cachedConsent !== undefined) return cachedConsent
  if (inflightRead) return inflightRead

  inflightRead = (async () => {
    const raw = await readRawStorage(ANALYTICS_CONSENT_KEY)
    const parsed = parseConsent(raw)
    if (cachedConsent === undefined) {
      cachedConsent = parsed
    }
    return cachedConsent
  })()

  try {
    return await inflightRead
  } finally {
    inflightRead = null
  }
}

export async function writeAnalyticsConsent(value: AnalyticsConsent): Promise<void> {
  cachedConsent = value
  await writeRawStorage(ANALYTICS_CONSENT_KEY, value)
  listeners.forEach((listener) => listener(value))
}

export async function hasAnalyticsConsent(): Promise<boolean> {
  return (await readAnalyticsConsent()) === 'granted'
}
