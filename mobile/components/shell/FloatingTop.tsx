import { BlurView } from 'expo-blur'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAuth } from '../../lib/auth'
import { useLanguage, useT } from '../../lib/i18n'
import { colors, fonts, nav, shadow } from '../../lib/theme'
import { T } from '../kit/T'

/*
 * A phone: no bar at the top. The page's hero runs edge to edge and the only
 * things over it are the floating mark (top-left) and two glass controls in the
 * top-right — ব, then the account. It scrolls away with the hero: render it
 * inside the page's scroll content (Page does). Web: styles/notchbar.css
 * "@media (max-width: 767px)", components/layout/Navbar.tsx, UserMenu.tsx.
 */

export const NAV_HEIGHT = 52 /* --mk-nav on a phone */
const INSTAGRAM_URL = 'https://www.instagram.com/mykolkata._/'

export function FloatingTop() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  return (
    <View style={[s.row, { paddingTop: insets.top, paddingLeft: Math.max(14, insets.left), paddingRight: Math.max(14, insets.right) }]} pointerEvents="box-none">
      <Pressable style={s.brand} onPress={() => router.navigate('/')} accessibilityRole="link" accessibilityLabel="My Kolkata, home">
        <Image source={require('../../assets/micon.png')} style={s.mark} contentFit="cover" />
        {/* Clear Sans has no bold; the web thickens the wordmark with a hairline stroke — a shadow stands in */}
        <Text style={s.word}>My<Text style={{ color: colors.crimson }}>Kolkata</Text></Text>
      </Pressable>
      <View style={s.end}>
        <LanguageToggle />
        <Account />
      </View>
    </View>
  )
}

function LanguageToggle() {
  const { lang, toggle } = useLanguage()
  const bn = lang === 'bn'
  return (
    <Pressable onPress={toggle} accessibilityRole="button" accessibilityState={{ selected: bn }} accessibilityLabel={bn ? 'Show in English' : 'বাংলায় দেখুন'} style={[s.glass, shadow.float]}>
      <BlurView intensity={24} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: bn ? 'rgba(13,16,18,0.55)' : 'rgba(13,16,18,0.38)' }]} />
      {bn
        ? <Text style={s.langLatin}>A</Text>
        : <Text style={s.langBn}>ব</Text>}
    </Pressable>
  )
}

function Account() {
  const { session, signOut } = useAuth()
  const router = useRouter()
  const t = useT()
  const insets = useSafeAreaInsets()
  const [open, setOpen] = useState(false)
  const meta = (session?.user.user_metadata ?? {}) as Record<string, string | undefined>
  const email = session?.user.email ?? ''
  const name = meta.full_name || meta.name || email
  const image = meta.avatar_url || meta.picture
  const initial = (name.trim()[0] || '·').toUpperCase()

  const go = (path: '/profile' | '/about-creator') => { setOpen(false); router.navigate(path as never) }

  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={t('Account')} style={[s.avatar, shadow.float]}>
        {image ? <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Text style={s.initial}>{initial}</Text>}
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
        <View style={[s.sheet, { top: insets.top + NAV_HEIGHT - 4, right: Math.max(14, insets.right) - 8 }]}>
          {name ? (
            <View style={s.sheetHead}>
              <Text style={s.sheetName} numberOfLines={1}>{name}</Text>
              {email && email !== name ? <Text style={s.sheetMail} numberOfLines={1}>{email}</Text> : null}
            </View>
          ) : null}
          <Option label="Profile" onPress={() => go('/profile')} />
          <Option label="About the creator" onPress={() => go('/about-creator')} />
          <Option label="Follow on Instagram" out onPress={() => { setOpen(false); Linking.openURL(INSTAGRAM_URL) }} />
          <Option label="Sign out" onPress={() => { setOpen(false); void signOut() }} />
        </View>
      </Modal>
    </>
  )
}

function Option({ label, onPress, out }: { label: string; onPress: () => void; out?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.option, pressed && { backgroundColor: 'rgba(13,16,18,0.06)' }]}>
      {({ pressed }) => (
        <>
          <T style={[s.optionText, pressed && { color: nav.fg }]}>{label}</T>
          {out ? <Text style={[s.optionText, { fontSize: 13 }]}>↗</Text> : null}
        </>
      )}
    </Pressable>
  )
}

const s = StyleSheet.create({
  row: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { height: NAV_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 8 },
  mark: { width: 36, height: 36, borderRadius: 18, ...shadow.float },
  word: {
    fontFamily: fonts.text, fontSize: 17, letterSpacing: -0.17, color: '#fff', lineHeight: 20, marginTop: 2,
    textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 },
  },
  end: { height: NAV_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 10 },
  glass: { width: 38, height: 38, borderRadius: 19, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
  langBn: { fontFamily: fonts.bengali, fontSize: 17, color: '#fff', lineHeight: 22, marginTop: 2 },
  langLatin: { fontFamily: fonts.text, fontSize: 14, color: '#fff' },
  avatar: {
    width: 38, height: 38, borderRadius: 19, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
    backgroundColor: nav.bg2, borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)',
  },
  initial: { fontFamily: fonts.display, fontSize: 13, color: nav.fg },
  sheet: {
    position: 'absolute', minWidth: 208, gap: 2, padding: 6,
    backgroundColor: nav.bg, borderWidth: 1, borderColor: nav.line, borderRadius: 12, ...shadow.panel,
  },
  sheetHead: { paddingTop: 8, paddingHorizontal: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: nav.line, marginBottom: 4 },
  sheetName: { fontFamily: fonts.text, fontSize: 14, color: nav.fg },
  sheetMail: { fontFamily: fonts.text, fontSize: 12, color: nav.muted, marginTop: 2, maxWidth: 220 },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12 },
  optionText: { fontFamily: fonts.text, fontSize: 14, color: nav.muted },
})
