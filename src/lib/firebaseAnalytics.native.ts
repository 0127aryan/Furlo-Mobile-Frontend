type FirebaseAppModule = typeof import('@react-native-firebase/app')
type FirebaseAnalyticsModule = typeof import('@react-native-firebase/analytics')

function loadFirebase(): {
  getApp: FirebaseAppModule['getApp']
  getAnalytics: FirebaseAnalyticsModule['getAnalytics']
  logScreenView: FirebaseAnalyticsModule['logScreenView']
  setAnalyticsCollectionEnabled: FirebaseAnalyticsModule['setAnalyticsCollectionEnabled']
} | null {
  try {
    // Native binary may be missing RNFB (stale Expo Go / old dev client).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const app = require('@react-native-firebase/app') as FirebaseAppModule
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const analytics = require('@react-native-firebase/analytics') as FirebaseAnalyticsModule
    return {
      getApp: app.getApp,
      getAnalytics: analytics.getAnalytics,
      logScreenView: analytics.logScreenView,
      setAnalyticsCollectionEnabled: analytics.setAnalyticsCollectionEnabled,
    }
  } catch (error) {
    console.warn('[firebase-analytics] native module unavailable', error)
    return null
  }
}

const firebase = loadFirebase()

export async function setFirebaseAnalyticsEnabled(enabled: boolean) {
  if (!firebase) return
  try {
    await firebase.setAnalyticsCollectionEnabled(firebase.getAnalytics(firebase.getApp()), enabled)
  } catch (error) {
    console.warn('[firebase-analytics] collection toggle failed', error)
  }
}

export async function logFirebaseScreen(pathname: string) {
  if (!firebase) return
  try {
    const analytics = firebase.getAnalytics(firebase.getApp())
    await firebase.setAnalyticsCollectionEnabled(analytics, true)
    await firebase.logScreenView(analytics, {
      screen_name: pathname,
      screen_class: pathname,
    })
  } catch (error) {
    console.warn('[firebase-analytics] screen view failed', error)
  }
}
