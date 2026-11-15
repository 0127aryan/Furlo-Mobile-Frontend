import { useRouter } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppFonts, palette } from '@/constants/theme'
import { writeAnalyticsConsent } from '@/lib/analyticsConsent'
import { useAnalyticsConsent } from '@/lib/useAnalyticsConsent'

export function AnalyticsConsentPrompt() {
  const consent = useAnalyticsConsent()
  const insets = useSafeAreaInsets()
  const router = useRouter()

  if (consent !== null) {
    return null
  }

  const accept = () => {
    void writeAnalyticsConsent('granted')
  }

  const decline = () => {
    void writeAnalyticsConsent('denied')
  }

  return (
    <View
      style={[styles.banner, { paddingBottom: Math.max(insets.bottom, 16) }]}
      accessibilityRole="summary"
      accessibilityLabel="Cookie consent"
    >
      <Text style={styles.body}>
        We use Google Analytics and PostHog to understand how Furlo is used, and Google ads to support
        the app. Error reports go to Sentry. See our{' '}
        <Text style={styles.link} onPress={() => router.push('/privacy')}>
          Privacy Policy
        </Text>
        .
      </Text>
      <View style={styles.actions}>
        <Pressable style={styles.declineBtn} onPress={decline} accessibilityRole="button">
          <Text style={styles.declineText}>Decline</Text>
        </Pressable>
        <Pressable style={styles.acceptBtn} onPress={accept} accessibilityRole="button">
          <Text style={styles.acceptText}>Accept</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
    backgroundColor: palette.cream,
    borderTopWidth: 1,
    borderTopColor: palette.cardLine,
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 12,
    shadowColor: palette.ink,
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 12,
  },
  body: {
    fontFamily: AppFonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: palette.muted,
  },
  link: {
    fontFamily: AppFonts.bodyMedium,
    color: palette.brown,
    textDecorationLine: 'underline',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  declineBtn: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.cardLine,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  declineText: {
    fontFamily: AppFonts.bodyMedium,
    fontSize: 13,
    color: palette.muted,
  },
  acceptBtn: {
    borderRadius: 999,
    backgroundColor: palette.brown,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  acceptText: {
    fontFamily: AppFonts.bodyMedium,
    fontSize: 13,
    color: '#fff',
  },
})
