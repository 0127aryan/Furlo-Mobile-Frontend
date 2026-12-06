import { useEffect, useState } from 'react'

import {
  peekAnalyticsConsent,
  readAnalyticsConsent,
  subscribeAnalyticsConsent,
  type AnalyticsConsent,
} from '@/lib/analyticsConsent'

export function useAnalyticsConsent() {
  const [consent, setConsent] = useState<AnalyticsConsent | 'loading'>(() => {
    const cached = peekAnalyticsConsent()
    return cached !== undefined ? cached : 'loading'
  })

  useEffect(() => {
    let cancelled = false
    readAnalyticsConsent()
      .then((value) => {
        if (!cancelled) setConsent(value)
      })
      .catch(() => {
        if (!cancelled) setConsent(null)
      })
    const unsubscribe = subscribeAnalyticsConsent((value) => setConsent(value))
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  return consent
}
