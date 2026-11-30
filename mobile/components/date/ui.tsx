import { BlurView } from 'expo-blur'
import { Image } from 'expo-image'
import type { ComponentRef, ReactNode, Ref } from 'react'
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View,
  type ScrollViewProps, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { MatchView } from '../../lib/ashtami'
import { colors, fonts, radius, TABBAR_HEIGHT } from '../../lib/theme'
import { Ground } from '../kit/Ground'
import { T } from '../kit/T'
import { FloatingTop, NAV_HEIGHT } from '../shell/FloatingTop'
import { NIGHT_DAYS } from './shared'

/*
 * The page and the small parts of frontend/styles/AshtamiDate.module.css,
 * at a 390px phone. These are stack screens, so no tab bar: the house ground,
 * the floating mark and controls riding at the top (as the web's MainShell
 * shows them on a phone), and content from nav + 14px, as .page has it.
 */

export const line = 'rgba(242,241,237,0.16)' /* --ink-line */
export const lineStrong = 'rgba(242,241,237,0.34)' /* --ink-line-strong */
export const glass = 'rgba(13,16,18,0.62)' /* --glass */
export const SIDE = 24 /* --mk-5, the feature's side margin */

/* Clear Sans Display at a size, with the web's line-height and tracking (em) */
export const disp = (size: number, lh: number, ls: number, color: string = colors.white): TextStyle => ({
  fontFamily: fonts.display, fontSize: size, lineHeight: Math.round(size * lh), letterSpacing: size * ls, color,
})
export const text = (size: number, color: string = colors.pearl, lh = 1.45, ls = 0): TextStyle => ({
  fontFamily: fonts.text, fontSize: size, lineHeight: Math.round(size * lh), letterSpacing: size * ls, color,
})

export function useDateInsets() {
  const insets = useSafeAreaInsets()
  /* bottom clears the tab bar: these pages sit under the tabs, like the web's (main)/experience/swipe */
  return { top: insets.top + NAV_HEIGHT + 14, bottom: insets.bottom + TABBAR_HEIGHT, safeTop: insets.top }
}

type PageProps = ScrollViewProps & { children: ReactNode; bottom?: number; ref?: Ref<ComponentRef<typeof ScrollView>> }

/* a scrolling page of the feature; the floating controls scroll away with it */
export function DatePage({ children, bottom = 64, contentContainerStyle, ref, ...rest }: PageProps) {
  const pad = useDateInsets()
  return (
    <View style={{ flex: 1 }}>
      <Ground />
      <ScrollView
        ref={ref}
        keyboardShouldPersistTaps="handled"
        {...rest}
        contentContainerStyle={[{ flexGrow: 1, paddingTop: pad.top, paddingBottom: pad.bottom + bottom }, contentContainerStyle]}
      >
        {children}
        <FloatingTop />
      </ScrollView>
    </View>
  )
}

/* .center: the loader or a problem, in the middle of the screen */
export function Center({ children }: { children: ReactNode }) {
  return <View style={{ flex: 1, minHeight: 420, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}>{children}</View>
}

/* ------------------------------------------------------------- buttons -- */

type BtnKind = 'primary' | 'secondary' | 'text' | 'quiet'

/* .mk-btn with the feature's sizes (the kit's Btn has no quiet colour or larger size) */
export function DBtn({ label, onPress, kind = 'primary', arrow, small, disabled, minHeight, size, round, style }: {
  label: string; onPress?: () => void; kind?: BtnKind; arrow?: boolean; small?: boolean; disabled?: boolean
  minHeight?: number; size?: number; round?: number; style?: StyleProp<ViewStyle>
}) {
  const fg = kind === 'primary' ? colors.white : kind === 'quiet' ? colors.ash : colors.pearl
  const fs = size ?? (small ? 15 : 16)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        u.btn,
        small && { paddingVertical: 10, paddingHorizontal: 18 },
        kind === 'primary' && { backgroundColor: pressed ? colors.ruby : colors.crimson },
        kind === 'secondary' && { borderColor: pressed ? 'rgba(242,241,237,0.45)' : 'rgba(242,241,237,0.22)', backgroundColor: pressed ? 'rgba(242,241,237,0.04)' : 'transparent' },
        (kind === 'text' || kind === 'quiet') && { paddingHorizontal: 0 },
        minHeight ? { minHeight } : null,
        round ? { borderRadius: round } : null,
        disabled && { opacity: 0.6 },
        style,
      ]}
    >
      {({ pressed }) => (
        <>
          <T style={[text(fs, kind === 'quiet' && pressed ? colors.pearl : fg, 1.2, 0.01)]}>{label}</T>
          {arrow ? <T noBn style={text(fs, fg, 1.2)}>→</T> : null}
        </>
      )}
    </Pressable>
  )
}

/* the deck's header pills: "matches" and "you" */
export function NavPill({ label, onPress, children }: { label: string; onPress: () => void; children?: ReactNode }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [u.pill, pressed && { borderColor: colors.pearl }]}>
      <T style={text(14, colors.pearl, 1.2)}>{label}</T>
      {children}
    </Pressable>
  )
}

/* "← the deck" */
export function BackLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={6} style={u.back}>
      {({ pressed }) => (
        <>
          <T noBn style={text(14, pressed ? colors.white : colors.ash, 1.3)}>←</T>
          <T style={text(14, pressed ? colors.white : colors.ash, 1.3)}>{label}</T>
        </>
      )}
    </Pressable>
  )
}

/* ------------------------------------------------------------- choices -- */

/* .pick: a radio or checkbox drawn as a chip; pearl when chosen */
export function Pick({ label, on, onPress, disabled }: { label: string; on: boolean; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on, disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [u.pick, (pressed || on) && { borderColor: colors.pearl }, on && { backgroundColor: colors.pearl }, disabled && { opacity: 0.38 }]}
    >
      <T style={text(15, on ? colors.obsidian : colors.pearl, 1.3, 0.01)}>{label}</T>
    </Pressable>
  )
}

/* the checkbox of .checkLine: 22px, crimson when ticked (accent-color) */
export function CheckLine({ on, onPress, children }: { on: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress} style={u.checkLine}>
      <View style={[u.box, on && { backgroundColor: colors.crimson, borderColor: colors.crimson }]}>
        {on ? <T noBn style={[text(15, colors.white, 1), { marginTop: -1 }]}>✓</T> : null}
      </View>
      <T style={[text(15, colors.pearl, 1.5), { flex: 1 }]}>{children}</T>
    </Pressable>
  )
}

/* ---------------------------------------------------------------- copy -- */

/* .error: taxi yellow, and only when there's something to say */
export function Problem({ text: said, style }: { text: string | null; style?: StyleProp<ViewStyle> }) {
  if (!said) return null
  return <View style={style} accessibilityRole="alert"><T style={text(14, colors.taxi, 1.45)}>{said}</T></View>
}

/* .empty: an ink card with a display title, a line and the way on */
export function EmptyCard({ title, body, children, style }: { title: string; body?: string | null; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[u.empty, style]}>
      <T style={disp(31, 1, -0.035)}>{title}</T>
      {body ? <T style={text(15, colors.ash, 1.55)}>{body}</T> : null}
      {children}
    </View>
  )
}

/* .matchFace: a round photo, or the first letter */
export function Face({ photo, name, size = 56 }: { photo: string | null; name: string; size?: number }) {
  return (
    <View style={[u.face, { width: size, height: size, borderRadius: size / 2 }]}>
      {photo ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <T noBn style={disp(22, 1.1, 0, colors.ash)}>{name.slice(0, 1)}</T>}
    </View>
  )
}

/* .planCard: the pandal, the night and the time */
export function PlanCard({ match, label, children }: { match: MatchView; label: string; children?: ReactNode }) {
  const day = NIGHT_DAYS[match.plan.night]
  return (
    <View style={u.planCard}>
      <T style={text(12.5, colors.taxi, 1.4, 0.02)}>{label}</T>
      <T noBn style={[disp(27, 1.1, -0.025), { marginTop: 2 }]}>{match.plan.pandal}</T>
      <T noBn style={text(16, colors.pearl, 1.45)}>
        <T bn noBn style={{ fontSize: 16, color: colors.blush, lineHeight: 24 }}>{day.bn}</T> {match.plan.night}, {match.plan.time}
      </T>
      <T style={[text(14, colors.ash, 1.5), { marginTop: 2 }]}>{match.plan.note} {match.plan.areaLabel}.</T>
      {children}
    </View>
  )
}

/* ---------------------------------------------------------------- sheet -- */

/* A sheet that rises from the bottom of the phone (.sheetBack / .sheet). */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={u.sheetBack} onPress={onClose} accessibilityLabel="close">
          <BlurView intensity={12} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(13,16,18,0.72)' }]} />
        </Pressable>
        <View style={[u.sheet, { maxHeight: '90%' }]}>
          <ScrollView contentContainerStyle={{ gap: 16, paddingTop: 32, paddingHorizontal: SIDE, paddingBottom: 32 + insets.bottom }} keyboardShouldPersistTaps="handled">
            <T accessibilityRole="header" style={disp(28, 1.05, -0.03)}>{title}</T>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

export const sheetText = text(15, colors.pearl, 1.55)

export const u = StyleSheet.create({
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'flex-start',
    minHeight: 44, paddingVertical: 12, paddingHorizontal: 26, borderRadius: radius.sm, borderWidth: 1, borderColor: 'transparent',
  },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14,
    borderWidth: 1, borderColor: lineStrong, borderRadius: radius.sm,
  },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, alignSelf: 'flex-start' },
  pick: {
    flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 16,
    borderWidth: 1, borderColor: lineStrong, borderRadius: radius.sm,
  },
  checkLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  box: {
    width: 22, height: 22, marginTop: 1, borderRadius: 4, borderWidth: 1.5, borderColor: colors.ash,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.pearl,
  },
  empty: {
    alignSelf: 'stretch', maxWidth: 440, gap: 12, paddingVertical: 32, paddingHorizontal: 24,
    borderRadius: radius.lg, backgroundColor: colors.ink, borderWidth: 1, borderColor: line, alignItems: 'flex-start',
  },
  face: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.slate },
  planCard: {
    alignSelf: 'stretch', gap: 4, paddingVertical: 16, paddingHorizontal: 24, borderRadius: radius.lg,
    backgroundColor: 'rgba(13,16,18,0.86)', borderWidth: 1, borderColor: line,
  },
  sheetBack: { ...StyleSheet.absoluteFill },
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, backgroundColor: colors.ink,
    borderTopWidth: 1, borderColor: line,
    shadowColor: colors.obsidian, shadowOpacity: 0.9, shadowRadius: 30, shadowOffset: { width: 0, height: -24 }, elevation: 24,
  },
})
