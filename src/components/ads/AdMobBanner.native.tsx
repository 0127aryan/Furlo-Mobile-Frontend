import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'

import { palette } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'
import { useAnalyticsConsent } from '@/lib/useAnalyticsConsent'

type AdsModule = typeof import('react-native-google-mobile-ads')

function loadAds(): AdsModule | null {
  try {
    // Native binary may be missing the module (stale Expo Go / old dev client).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-google-mobile-ads') as AdsModule
  } catch (error) {
    console.warn('[ads] react-native-google-mobile-ads unavailable', error)
    return null
  }
}

const ads = loadAds()

let dismissedThisSession = false

function bannerUnitId() {
  if (!ads) return undefined
  if (__DEV__) return ads.TestIds.BANNER
  return Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS
    : process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID
}

export function AdMobBanner() {
  const theme = useTheme()
  const consent = useAnalyticsConsent()
  const unitId = bannerUnitId()
  const [dismissed, setDismissed] = useState(dismissedThisSession)

  useEffect(() => {
    if (!ads || consent !== 'granted' || !unitId || dismissed) return
    ads
      .default()
      .initialize()
      .catch(() => undefined)
  }, [consent, unitId, dismissed])

  if (!ads || consent !== 'granted' || !unitId || dismissed) return null

  const { BannerAd, BannerAdSize } = ads

  function close() {
    dismissedThisSession = true
    setDismissed(true)
  }

  return (
    <View style={[styles.wrap, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
      <Pressable
        onPress={close}
        hitSlop={8}
        style={styles.close}
        accessibilityRole="button"
        accessibilityLabel="Close ad">
        <Ionicons name="close" size={16} color={palette.muted} />
      </Pressable>
      <BannerAd unitId={unitId} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: 1,
    alignItems: 'flex-end',
  },
  close: {
    width: 28,
    height: 28,
    marginTop: 6,
    marginRight: 8,
    marginBottom: 4,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EDE8E1',
  },
})
