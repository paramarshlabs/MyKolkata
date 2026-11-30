import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, Easing, StyleSheet, View } from 'react-native'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'
import { BADGE_LABELS, CONTENT, PALETTES, STATUS_LABELS, streakLine, type Badge, type Status } from '../../lib/personality/content'
import type { ArchetypeId } from '../../lib/personality/types'
import { colors, edge, fonts, shadow } from '../../lib/theme'
import { T } from '../kit/T'
import { Tagline } from './bits'
import { OPEN_NAV, useOpenInsets } from './OpenPage'
import type { SceneFrame } from './scenes'

type Card = { secondary: ArchetypeId | null; status: Status | null; badges: Badge[]; pure?: boolean; close?: boolean }

type Props = {
  id: ArchetypeId
  photo: SceneFrame
  /* the result page's tighter hero (PujoPersonality.module.css ".result .hero", max-width 760px) */
  result?: boolean
  /* the one unrequested moment: letterbox, then the name, then the rest */
  reveal?: boolean
  voice?: 'you' | 'they' | 'none'
  card?: Card
  children?: ReactNode
}

/* the house ground's warmth, on the dark archetype grounds only */
function HeroGround({ ground, warm }: { ground: string; warm: boolean }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="pp-hero-a" cx="0.86" cy="0" rx="1.3" ry="0.55" fx="0.86" fy="0" gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor={colors.ruby} stopOpacity={0.16} />
            <Stop offset="0.62" stopColor={colors.ruby} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="pp-hero-b" cx="0.04" cy="1" rx="1.1" ry="0.55" fx="0.04" fy="1" gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor={colors.monsoon} stopOpacity={0.45} />
            <Stop offset="0.62" stopColor={colors.monsoon} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={ground} />
        {warm ? <Rect width="100%" height="100%" fill="url(#pp-hero-a)" /> : null}
        {warm ? <Rect width="100%" height="100%" fill="url(#pp-hero-b)" /> : null}
      </Svg>
    </View>
  )
}

/* The profile card as a band (frontend/components/pujo-personality/ArchetypeHero.tsx):
   the archetype's ground, the photo, the Bengali name leading, the Latin name following. */
export function ArchetypeHero({ id, photo, result = false, reveal = false, voice = 'none', card, children }: Props) {
  const content = CONTENT[id]
  const palette = PALETTES[id]
  const pad = useOpenInsets()
  const hourRest = voice === 'you' ? ' is your hour.' : voice === 'they' ? ' is their hour.' : ' is the hour.'

  /* the reveal, cheaply: the letterbox opens, the name rises, the rest fades in */
  const box = useRef(new Animated.Value(reveal ? 1 : 0)).current
  const name = useRef(new Animated.Value(reveal ? 0 : 1)).current
  const rest = useRef(new Animated.Value(reveal ? 0 : 1)).current
  useEffect(() => {
    if (!reveal) return
    const ease = Easing.bezier(0.16, 1, 0.3, 1)
    Animated.sequence([
      Animated.timing(box, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      Animated.timing(name, { toValue: 1, duration: 600, easing: ease, useNativeDriver: true }),
      Animated.timing(rest, { toValue: 1, duration: 600, delay: 600, easing: ease, useNativeDriver: true }),
    ]).start()
  }, [reveal, box, name, rest])
  const rise = { opacity: name, transform: [{ translateY: name.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }

  return (
    <View style={[s.hero, { paddingTop: pad.safeTop + OPEN_NAV + (result ? 16 : 40), paddingBottom: result ? 40 : 56 }]}>
      <HeroGround ground={palette.ground} warm={palette.tone !== 'paper'} />
      <View style={[s.photo, { aspectRatio: result ? 3 / 2 : 16 / 9, marginBottom: result ? 18 : 24 }]}>
        <Image source={photo.image} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={photo.position ?? 'center'} accessibilityLabel={photo.alt} />
        <LinearGradient style={[StyleSheet.absoluteFill, { top: '45%' }]} colors={['rgba(13,16,18,0)', 'rgba(13,16,18,0.78)']} />
        <T style={s.caption}>{photo.caption}</T>
      </View>
      <Animated.View style={rise}>
        <T bn noBn style={[s.bn, result && { fontSize: 39, lineHeight: 52 }, { color: palette.text }]}>{content.bn}</T>
        <T noBn style={[s.name, result && { fontSize: 32, lineHeight: 33, letterSpacing: -1.1 }, { color: palette.text }]}>{content.name}</T>
      </Animated.View>
      <Animated.View style={{ opacity: rest }}>
        <Tagline id={id} palette={palette} indent={false} style={{ marginTop: result ? 18 : 32 }} />
        <View style={[s.meta, { marginTop: result ? 16 : 24 }, result && s.metaRow]}>
          {card?.secondary && !card.pure ? (
            <T style={[s.metaText, { color: palette.body }]}>
              {card.close ? `Close to the ${CONTENT[card.secondary].name}, too.` : `${streakLine(card.secondary).replace(/^w/, 'W')}.`}
            </T>
          ) : null}
          {card?.pure ? <T style={[s.metaText, { color: palette.body }]}>{`A pure ${content.name}. No streak.`}</T> : null}
          <T style={[s.metaText, { color: palette.body }]}>
            <T noBn style={[s.metaText, { color: palette.accent }]}>{content.hour}</T>{hourRest}
          </T>
          {card?.status ? <T style={[s.metaText, { color: palette.muted }, result && { width: '100%' }]}>{STATUS_LABELS[card.status]}</T> : null}
        </View>
        {card && card.badges.length > 0 ? (
          <View style={s.badges}>
            {card.badges.map((b) => (
              <View key={b} style={[s.badge, { borderColor: palette.tone === 'paper' ? 'rgba(13,16,18,0.26)' : 'rgba(242,241,237,0.26)' }]}>
                <T style={[s.badgeText, { color: palette.body }]}>{BADGE_LABELS[b]}</T>
              </View>
            ))}
          </View>
        ) : null}
        {children ? <View style={[s.actions, result && { marginTop: 22, columnGap: 16 }]}>{children}</View> : null}
      </Animated.View>
      {reveal ? (
        <>
          <Animated.View pointerEvents="none" style={[s.letterbox, { top: 0, transform: [{ scaleY: box }], transformOrigin: 'top' }]} />
          <Animated.View pointerEvents="none" style={[s.letterbox, { bottom: 0, transform: [{ scaleY: box }], transformOrigin: 'bottom' }]} />
        </>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  hero: { overflow: 'hidden', paddingHorizontal: edge, alignItems: 'stretch' },
  photo: {
    width: '100%', overflow: 'hidden', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(242,241,237,0.14)',
    backgroundColor: colors.slate, ...shadow.card,
  },
  caption: {
    position: 'absolute', bottom: 16, left: 18, right: 18, fontSize: 14, lineHeight: 19.6, color: colors.pearl,
    textShadowColor: 'rgba(13,16,18,0.8)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 },
  },
  /* the Bengali name leads, by weight; the Latin name follows */
  bn: { fontFamily: fonts.bengaliStrong, fontSize: 46, lineHeight: 69 },
  name: { fontFamily: fonts.display, fontSize: 34, lineHeight: 35, letterSpacing: -1.19 },
  meta: { gap: 4 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 },
  metaText: { fontSize: 16, lineHeight: 24.8, letterSpacing: 0.16 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  badge: { paddingVertical: 4, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1 },
  badgeText: { fontSize: 13, lineHeight: 19.5, letterSpacing: 0.26 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 12, columnGap: 24, marginTop: 32 },
  letterbox: { position: 'absolute', left: 0, right: 0, height: '14%', backgroundColor: colors.obsidian },
})
