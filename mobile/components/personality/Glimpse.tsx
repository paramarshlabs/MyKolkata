import { Image } from 'expo-image'
import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Linking, Pressable, StyleSheet, View } from 'react-native'
import { QUESTION_INDEX } from '../../lib/personality/config'
import { CONTENT, becauseLine } from '../../lib/personality/content'
import { RECOMMENDATIONS, listenUrl } from '../../lib/personality/recommendations'
import { quoteFor, type Saved } from '../../lib/personality/store'
import type { ArchetypeId, PujoResult } from '../../lib/personality/types'
import { colors, edge, fonts } from '../../lib/theme'
import { T } from '../kit/T'
import { Balanced } from './bits'
import { SCENES, storyScenesFor, type SceneFrame } from './scenes'

/*
 * "A glimpse of your Pujo": the stacked photo deck, the line, and (on a
 * result) what in the answers led here and a soundtrack for the walk.
 * frontend/components/pujo-personality/{ResultGlimpse,ArchetypeGlimpse,SceneCarousel}.tsx,
 * styles/ResultGlimpse.module.css at max-width 760px.
 */

const SOUNDTRACK_LEADS: Record<string, string> = {
  a: 'Mahishasuramardini',
  b: 'Fossils',
  c: 'Amake Amar Moto Thakte Dao, Anupam Roy',
  d: 'Dola Re Dola',
  e: 'Cizzy',
  f: 'Coffee House, Manna Dey',
}

/* front, back-right, back-left: the web's 3D stack, flattened (z -55 at a 900px perspective ≈ 0.94) */
const SLOTS = [
  { x: 0, y: 0, rot: 0, scale: 1, dim: 0 },
  { x: 20, y: -20, rot: 1.7, scale: 0.96, dim: 0.25 },
  { x: -20, y: -20, rot: -1.7, scale: 0.96, dim: 0.32 },
]

function useSlot(initial: number) {
  const v = useRef({
    x: new Animated.Value(SLOTS[initial].x), y: new Animated.Value(SLOTS[initial].y),
    rot: new Animated.Value(SLOTS[initial].rot), scale: new Animated.Value(SLOTS[initial].scale), dim: new Animated.Value(SLOTS[initial].dim),
  }).current
  return v
}

function Frame({ frame, slot }: { frame: SceneFrame; slot: number }) {
  const v = useSlot(slot)
  useEffect(() => {
    const to = SLOTS[slot]
    const cfg = { duration: 1050, easing: Easing.bezier(0.65, 0, 0.35, 1), useNativeDriver: true }
    Animated.parallel((['x', 'y', 'rot', 'scale', 'dim'] as const).map((k) => Animated.timing(v[k], { ...cfg, toValue: to[k] }))).start()
  }, [slot, v])
  return (
    <Animated.View
      pointerEvents="none"
      style={[s.frame, {
        zIndex: slot === 0 ? 3 : 3 - slot,
        transform: [
          { translateX: v.x }, { translateY: v.y },
          { rotate: v.rot.interpolate({ inputRange: [-10, 10], outputRange: ['-10deg', '10deg'] }) },
          { scale: v.scale },
        ],
      }]}
    >
      <Image source={frame.image} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={frame.position ?? 'center'} accessibilityLabel={frame.alt} />
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.obsidian, opacity: v.dim }]} />
    </Animated.View>
  )
}

export function SceneCarousel({ frames }: { frames: readonly SceneFrame[] }) {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [still, setStill] = useState(false)

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {})
  }, [])
  useEffect(() => {
    if (paused || still || frames.length < 2) return
    const timer = setInterval(() => setActive((n) => (n + 1) % frames.length), 6200)
    return () => clearInterval(timer)
  }, [paused, still, frames.length])

  const move = (d: -1 | 1) => setActive((n) => (n + d + frames.length) % frames.length)
  const slotOf = (i: number) => (i === active ? 0 : i === (active + 1) % frames.length ? 1 : 2)

  return (
    <View style={{ marginHorizontal: 22 }}>
      <View style={s.stage}>
        {frames.map((frame, i) => <Frame key={i} frame={frame} slot={slotOf(i)} />)}
      </View>
      <View style={s.footer}>
        <T style={s.caption}>{frames[active].caption}</T>
        <View style={s.controls}>
          <RoundBtn label="Previous scene" glyph="←" onPress={() => move(-1)} />
          {!still ? (
            <Pressable onPress={() => setPaused((p) => !p)} accessibilityRole="button" accessibilityLabel={paused ? 'Play scenes' : 'Pause scenes'} style={s.pause}>
              <T style={{ fontSize: 13, color: colors.ash }}>{paused ? 'Play' : 'Pause'}</T>
            </Pressable>
          ) : null}
          <RoundBtn label="Next scene" glyph="→" onPress={() => move(1)} />
        </View>
      </View>
    </View>
  )
}

function RoundBtn({ label, glyph, onPress }: { label: string; glyph: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [s.round, pressed && { borderColor: colors.taxi }]}>
      {({ pressed }) => <T noBn style={{ fontSize: 21, lineHeight: 24, color: pressed ? colors.taxi : colors.pearl }}>{glyph}</T>}
    </Pressable>
  )
}

function PlanLink({ label, onPress }: { label: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={s.planLink} accessibilityRole="link">
      {({ pressed }) => (
        <>
          <T style={{ fontSize: 15, color: pressed ? colors.taxi : colors.pearl }}>{label}</T>
          <T noBn style={{ fontSize: 15, color: pressed ? colors.taxi : colors.pearl }}>↓</T>
        </>
      )}
    </Pressable>
  )
}

/* the public page's glimpse: their Pujo, no answers to quote */
export function ArchetypeGlimpse({ id, onPlan }: { id: ArchetypeId; onPlan?: () => void }) {
  return (
    <View style={s.section}>
      <SceneCarousel frames={storyScenesFor(id)} />
      <View style={s.copy}>
        <T style={s.eyebrow}>A glimpse of their Pujo</T>
        <Balanced style={s.title}>{SCENES[id].line}</Balanced>
        <T style={s.intro}>{CONTENT[id].oneLine}</T>
        <T style={s.note}>A playful Pujo identity, not a psychological test.</T>
        <PlanLink label="Explore their Pujo plan" onPress={onPlan} />
      </View>
    </View>
  )
}

export function ResultGlimpse({ result, saved, onPlan }: { result: PujoResult; saved: Saved; onPlan?: () => void }) {
  const id = result.primary
  const picks = RECOMMENDATIONS[id].playlist
  const soundtrack = QUESTION_INDEX.get('q_soundtrack')
  const chosen = saved.answers.q_soundtrack ?? []
  const choices = chosen.map((c) => soundtrack?.options.find((o) => o.id === c)?.text).filter((c): c is string => Boolean(c))
  const tracks = [...chosen.map((c) => SOUNDTRACK_LEADS[c]).filter(Boolean), ...picks.anchors]
    .filter((anchor, i, all) => all.indexOf(anchor) === i)
    .slice(0, 3)
  const observations = result.because.slice(0, 3)
  const quote = observations.map((o) => quoteFor(o.dim, o.value, saved.answers)).find(Boolean)?.trim()

  return (
    <View style={s.section}>
      <SceneCarousel frames={storyScenesFor(id)} />
      <View style={s.copy}>
        <T style={s.eyebrow}>A glimpse of your Pujo</T>
        <Balanced style={s.title}>{SCENES[id].line}</Balanced>
        <T style={s.intro}>{CONTENT[id].oneLine}</T>
        <View style={s.evidence}>
          <T style={s.eyebrow}>We saw it in your answers</T>
          <View style={{ marginTop: 16 }}>
            {observations.map((o) => <T key={o.dim} style={s.evidenceLine}>{becauseLine(o.dim, o.value)}</T>)}
          </View>
          {quote ? <T style={s.quote}>You said “{quote}”</T> : null}
        </View>
        <T style={s.note}>A playful Pujo identity, not a psychological test.</T>
        <PlanLink label="See your Pujo plan" onPress={onPlan} />
      </View>
      <View style={s.sound}>
        <T style={s.eyebrow}>For your walk</T>
        <T noBn style={s.soundTitle}>{picks.name}</T>
        <View style={{ marginTop: 22 }}>
          {choices.length ? <T style={s.yourPick}>Your quiz picks: {choices.join(' / ')}</T> : null}
          {tracks.map((anchor) => (
            <Pressable key={anchor} onPress={() => Linking.openURL(listenUrl(anchor))} style={s.track} accessibilityRole="link">
              {({ pressed }) => (
                <>
                  <T noBn style={[s.trackText, pressed && { color: colors.taxi }]}>{anchor}</T>
                  <T noBn style={[s.trackText, { color: colors.taxi }]}>↗</T>
                </>
              )}
            </Pressable>
          ))}
          <T style={s.listenNote}>Editorial picks. Each opens a YouTube Music search.</T>
        </View>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  section: { backgroundColor: colors.ink, paddingBottom: 48 },
  stage: { aspectRatio: 4 / 5, width: '100%' },
  frame: {
    position: 'absolute', top: 26, left: 24, right: 24, bottom: 0, overflow: 'hidden',
    borderRadius: 12, borderWidth: 1, borderColor: 'rgba(242,241,237,0.18)', backgroundColor: colors.slate,
    shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 16, shadowOffset: { width: 0, height: 12 }, elevation: 6,
  },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, minHeight: 56, marginTop: 10 },
  caption: { flex: 1, fontSize: 14, lineHeight: 19.6, color: colors.ash },
  controls: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  round: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(242,241,237,0.3)', alignItems: 'center', justifyContent: 'center' },
  pause: { minWidth: 58, height: 44, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  copy: { paddingTop: 30, paddingHorizontal: edge },
  eyebrow: { fontSize: 14, lineHeight: 19.6, color: colors.ash },
  title: { marginTop: 12, fontFamily: fonts.display, fontSize: 34, lineHeight: 36.7, letterSpacing: -1.19, color: colors.white },
  intro: { marginTop: 18, fontSize: 17, lineHeight: 26.35, color: colors.pearl },
  evidence: { marginTop: 30, paddingTop: 22, borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.2)' },
  evidenceLine: { paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: 'rgba(242,241,237,0.11)', fontSize: 16, lineHeight: 22.4, color: colors.pearl },
  quote: { marginTop: 18, fontSize: 15, lineHeight: 23.25, color: colors.blush },
  note: { marginTop: 22, fontSize: 13, lineHeight: 19.5, color: colors.ash },
  planLink: {
    flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'flex-start', marginTop: 25, paddingBottom: 6,
    borderBottomWidth: 1, borderBottomColor: colors.taxi,
  },
  sound: { marginTop: 48, paddingTop: 26, paddingHorizontal: edge, borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.2)' },
  soundTitle: { marginTop: 3, fontFamily: fonts.display, fontSize: 24, lineHeight: 28.8, color: colors.white },
  yourPick: { marginBottom: 16, fontSize: 14, lineHeight: 21, color: colors.ash },
  track: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(242,241,237,0.14)' },
  trackText: { fontSize: 15, lineHeight: 21.75, color: colors.pearl },
  listenNote: { marginTop: 12, fontSize: 13, lineHeight: 18.2, color: colors.ash },
})
