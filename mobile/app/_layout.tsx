import { useFonts } from 'expo-font'
import { Stack, useRouter, useSegments } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { Platform, View } from 'react-native'
import { AuthProvider, useAuth } from '../lib/auth'
import { LanguageProvider } from '../lib/i18n'
import { colors, fonts } from '../lib/theme'

/* The sign-in wall, the native twin of frontend/proxy.ts: signed out means /login. */
function Gate() {
  const { session, loading } = useAuth()
  const segments = useSegments()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    const onLogin = segments[0] === 'login'
    /* app/auth/callback is mid sign-in: let it finish the code exchange before gating */
    if (segments[0] === 'auth') return
    /* the browser preview used to check screens against the web (dev builds only, never shipped) */
    if (__DEV__ && Platform.OS === 'web' && process.env.EXPO_PUBLIC_PREVIEW_NO_AUTH === '1') return
    if (!session && !onLogin) router.replace('/login')
    else if (session && onLogin) router.replace('/')
  }, [session, loading, segments, router])

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.obsidian }, animation: 'fade' }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="login" />
      <Stack.Screen name="auth/callback" />
    </Stack>
  )
}

export default function RootLayout() {
  /* Embedded at build time by the expo-font plugin (app.json); loading them here
     too makes Expo Go and dev builds match. Clear Sans is Regular only. */
  const [loaded, failed] = useFonts({
    [fonts.display]: require('../assets/fonts/ClearSansDisplay.ttf'),
    [fonts.text]: require('../assets/fonts/ClearSansText.ttf'),
    [fonts.bengali]: require('../assets/fonts/NotoSansBengali-Regular.ttf'),
    [fonts.bengaliStrong]: require('../assets/fonts/NotoSansBengali-SemiBold.ttf'),
  })
  if (!loaded && !failed) return <View style={{ flex: 1, backgroundColor: colors.obsidian }} />

  return (
    <LanguageProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <Gate />
      </AuthProvider>
    </LanguageProvider>
  )
}
