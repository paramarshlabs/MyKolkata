import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { Linking, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'
import { GoogleButton } from '../components/auth/GoogleButton'
import { Medallion } from '../components/kit/brand'
import { Seg } from '../components/kit/controls'
import { T } from '../components/kit/T'
import { useAuth } from '../lib/auth'
import { API_URL, configured } from '../lib/env'
import { colors, edge, radius, shadow } from '../lib/theme'

/*
 * Sign in, the twin of frontend/app/(auth)/login (AuthStage + LoginForm,
 * styles/auth.css at phone width): the photograph as a short band on top, then
 * the medallion lockup, the sign-in / create-account switch and one Google
 * button on an Ink card. Both modes are the same Google sign-in; the switch only
 * changes the words, as on the web. Outside the signed-in shell: no floating
 * controls, no tab bar.
 */

export default function Login() {
  const { signInWithGoogle } = useAuth()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function go() {
    setBusy(true)
    setError(null)
    setError(await signInWithGoogle())
    setBusy(false)
  }

  /* the web's legal pages live on the site this app talks to */
  const open = (path: string) => API_URL && Linking.openURL(`${API_URL}${path}`)
  /* clamp(200px, 52vw, 360px), plus the status bar the photo runs under */
  const photoHeight = Math.min(360, Math.max(200, width * 0.52)) + insets.top

  return (
    <View style={{ flex: 1, backgroundColor: colors.obsidian }}>
      <MainGround />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} bounces={false}>
        <View style={[s.photo, { height: photoHeight }]}>
          <Image
            source={require('../assets/auth/login-bg.jpg')}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition={{ left: '50%', top: '40%' }}
            accessibilityLabel="Kolkata from above under a monsoon sky, the Howrah Bridge crossing the Hooghly in the haze"
          />
          {/* black passes through Bordeaux on its way down — never flat alpha over the image */}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(19,42,46,0.22)' }]} />
          <LinearGradient
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            colors={['rgba(13,16,18,0.55)', 'rgba(13,16,18,0)']}
            locations={[0, 0.3]}
          />
          <LinearGradient
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 1 }}
            end={{ x: 0, y: 0 }}
            colors={['rgba(10,13,14,0.86)', 'rgba(38,10,14,0.26)', 'rgba(38,10,14,0)']}
            locations={[0, 0.36, 0.6]}
          />
        </View>

        <View style={[s.main, { paddingBottom: insets.bottom + 24 }]}>
          <View style={s.column}>
            <View style={s.lockup}>
              <Medallion size={88} />
              <View>
                <T noBn style={s.latin}>MY KOLKATA</T>
                <T bn size={14} style={s.bn}>আমার কলকাতা</T>
              </View>
            </View>

            <T variant="bodyLg" style={s.lede}>Sign in and pick up where you left the city.</T>

            <Seg
              style={{ alignSelf: 'center', marginBottom: 24 }}
              value={mode}
              onChange={setMode}
              options={[{ value: 'in', label: 'Sign in' }, { value: 'up', label: 'Create account' }]}
            />

            <View style={s.card}>
              <GoogleButton
                label={busy ? 'Opening Google' : mode === 'up' ? 'Create account with Google' : 'Sign in with Google'}
                onPress={go}
                disabled={busy || !configured}
              />
              {!configured ? <T variant="caption" noBn color={colors.taxi}>App not configured: set the EXPO_PUBLIC_* values (see .env.example).</T> : null}
              {/* Taxi Yellow, not Crimson — error text is small (design.md §3.6) */}
              {error ? <T variant="caption" color={colors.taxi} accessibilityRole="alert">{error}</T> : null}
            </View>

            <T variant="caption" style={s.legal}>
              {'By continuing, you agree to our '}
              <T variant="caption" style={s.legalLink} onPress={() => open('/terms')}>Terms of Use</T>
              {' and '}
              <T variant="caption" style={s.legalLink} onPress={() => open('/privacy')}>Privacy Policy</T>
              .
            </T>
          </View>

          <View style={s.credit}>
            <T variant="meta" noBn>Created with {'<3'} by Paramarsh Labs</T>
            <View style={s.links}>
              <T variant="meta" style={s.link} onPress={() => open('/privacy')}>Privacy</T>
              <T variant="meta" style={s.link} onPress={() => open('/terms')}>Terms</T>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  )
}

/* .mk-auth-main: Obsidian with a Monsoon glow rising from the bottom-left */
function MainGround() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <RadialGradient id="auth-glow" cx="0" cy="1" rx="1.8" ry="0.55" fx="0" fy="1" gradientUnits="objectBoundingBox">
          <Stop offset="0" stopColor={colors.monsoon} stopOpacity={0.5} />
          <Stop offset="0.62" stopColor={colors.monsoon} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#auth-glow)" />
    </Svg>
  )
}

const s = StyleSheet.create({
  photo: { overflow: 'hidden', backgroundColor: colors.ink },
  main: { flexGrow: 1, paddingTop: 48, paddingHorizontal: edge, alignItems: 'center' },
  column: { width: '100%', maxWidth: 440, alignItems: 'center' },
  lockup: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  latin: { fontFamily: 'ClearSansDisplay', fontSize: 26, letterSpacing: 26 * 0.14, lineHeight: 29, color: colors.white },
  bn: { marginTop: 4, color: colors.ash },
  lede: { marginVertical: 32, maxWidth: 340, textAlign: 'center' },
  card: {
    alignSelf: 'stretch', gap: 16, padding: 32,
    backgroundColor: colors.ink, borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)', borderRadius: radius.lg, ...shadow.panel,
  },
  legal: { marginTop: 24, maxWidth: 340, textAlign: 'center' },
  legalLink: { color: colors.pearl, textDecorationLine: 'underline' },
  /* the credit line, at the foot of the form half */
  credit: { marginTop: 'auto', paddingTop: 40, alignItems: 'center', gap: 4 },
  links: { flexDirection: 'row', gap: 24 },
  link: { color: colors.pearl, minHeight: 44, lineHeight: 44 },
})
