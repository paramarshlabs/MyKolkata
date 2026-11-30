import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react'
import { Animated, Easing, PanResponder, StyleSheet, useWindowDimensions, View } from 'react-native'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'
import type { PublicCard } from '../../lib/ashtami'
import { colors, radius } from '../../lib/theme'
import { T } from '../kit/T'
import { ShiuliGlyph, Sticker } from './marks'
import { disp, glass, line, lineStrong, text } from './ui'

/*
 * One person, photo first (frontend/components/ashtami-date/DeckCard.tsx), with
 * the physics of useSwipe.ts: the card follows the finger and leans with it;
 * let go past the line, or flick it, and it flies off at the speed it was
 * thrown; short of it, a spring pulls it home with a little overshoot. A tap
 * on the left or right of the photo steps through the photos.
 */

export type CardHandle = { throwOut: (direction: 1 | -1) => void }

type Props = {
  card: PublicCard
  top: boolean
  /* let go for good: the swipe goes to the server while the card is still flying */
  onLeave: (direction: 1 | -1) => void
  onCommit: (direction: 1 | -1) => void
  ref?: Ref<CardHandle>
}

const SPRING = { stiffness: 320, damping: 21, mass: 1 }
const FLICK_SPEED = 0.65 /* px per ms: the web's 650px/s */
const TAP_SLOP = 6
/* the stack's next card: down a little, smaller, tilted, dimmed */
const NEXT = { y: 14, scale: 0.95, rotate: 3, dim: 0.38 }

export function DeckCard({ card, top, onLeave, onCommit, ref }: Props) {
  const { width: screenW } = useWindowDimensions()
  const [index, setIndex] = useState(0)
  const [size, setSize] = useState({ w: 358, h: 560 })
  const photos = card.photos
  const pan = useRef(new Animated.ValueXY()).current
  /* 0 waiting underneath, 1 on top: it rises with a spring when the card above goes */
  const rise = useRef(new Animated.Value(0)).current
  const leaving = useRef(false)
  /* where the card is now, for a throw or a grab that starts mid-flight */
  const at = useRef({ x: 0, y: 0 })
  useEffect(() => {
    const id = pan.addListener((v) => { at.current = v })
    return () => pan.removeListener(id)
  }, [pan])
  const live = useRef({ onLeave, onCommit, top, size, photos, screenW })
  useEffect(() => { live.current = { onLeave, onCommit, top, size, photos, screenW } })

  useEffect(() => {
    if (!top) return
    Animated.timing(rise, { toValue: 1, duration: 460, easing: Easing.bezier(0.34, 1.56, 0.64, 1), useNativeDriver: false }).start()
  }, [top, rise])

  const threshold = () => Math.min(140, live.current.size.w * 0.3)

  /* off the screen at the speed it was thrown, never slower than 1.9px/ms */
  const throwOut = (direction: 1 | -1, speed = 0) => {
    if (leaving.current) return
    leaving.current = true
    live.current.onLeave(direction)
    const distance = live.current.screenW / 2 + live.current.size.w * 1.2
    const v = Math.max(Math.abs(speed), 1.9)
    const from = Math.abs(at.current.x)
    Animated.timing(pan, {
      toValue: { x: direction * distance, y: 0 },
      duration: Math.max(120, (distance - from) / v),
      easing: Easing.in(Easing.quad),
      useNativeDriver: false,
    }).start(() => live.current.onCommit(direction))
  }

  useImperativeHandle(ref, () => ({ throwOut: (direction) => throwOut(direction) }))

  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => live.current.top && !leaving.current,
    onMoveShouldSetPanResponder: (_e, g) => live.current.top && !leaving.current && Math.abs(g.dx) > 4,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => {
      pan.stopAnimation()
      pan.setOffset(at.current)
      pan.setValue({ x: 0, y: 0 })
    },
    onPanResponderMove: (_e, g) => pan.setValue({ x: g.dx, y: g.dy * 0.3 }),
    onPanResponderRelease: (e, g) => {
      pan.flattenOffset()
      const moved = Math.hypot(g.dx, g.dy * 0.3)
      if (moved < TAP_SLOP) {
        pan.setValue({ x: 0, y: 0 })
        const { photos: shots, size: box } = live.current
        if (shots.length < 2) return
        const x = e.nativeEvent.locationX / Math.max(1, box.w)
        setIndex((i) => (x < 0.35 ? Math.max(0, i - 1) : Math.min(shots.length - 1, i + 1)))
        return
      }
      const far = Math.abs(g.dx) > threshold()
      const flicked = Math.abs(g.vx) > FLICK_SPEED && Math.abs(g.dx) > 30 && Math.sign(g.vx) === Math.sign(g.dx)
      if (far || flicked) throwOut(g.dx > 0 ? 1 : -1, g.vx)
      else Animated.spring(pan, { toValue: { x: 0, y: 0 }, ...SPRING, useNativeDriver: false }).start()
    },
    onPanResponderTerminate: () => {
      pan.flattenOffset()
      Animated.spring(pan, { toValue: { x: 0, y: 0 }, ...SPRING, useNativeDriver: false }).start()
    },
  }), []) // eslint-disable-line react-hooks/exhaustive-deps

  /* the same lean for the same share of the card: 20° across a whole card's width */
  const tilt = pan.x.interpolate({ inputRange: [-size.w, size.w], outputRange: ['-20deg', '20deg'] })
  const t = threshold()
  const likeOn = pan.x.interpolate({ inputRange: [0, t / 1.8], outputRange: [0, 1], extrapolate: 'clamp' })
  const passOn = pan.x.interpolate({ inputRange: [-t / 1.8, 0], outputRange: [1, 0], extrapolate: 'clamp' })

  /* the words give up their extras first on a short card, so they never cover more than half the photo */
  const short = size.h <= 560
  const shorter = size.h <= 460
  const shortest = size.h <= 360

  return (
    <Animated.View
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      accessibilityElementsHidden={!top}
      importantForAccessibility={top ? 'auto' : 'no-hide-descendants'}
      accessibilityLabel={top ? `${card.firstName}, ${card.age}, ${card.area}` : undefined}
      style={[
        c.card,
        { zIndex: top ? 2 : 1 },
        {
          transform: [
            { translateX: pan.x },
            { translateY: Animated.add(pan.y, rise.interpolate({ inputRange: [0, 1], outputRange: [NEXT.y, 0] })) },
            { rotate: rise.interpolate({ inputRange: [0, 1], outputRange: [`${NEXT.rotate}deg`, '0deg'] }) },
            { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [NEXT.scale, 1] }) },
            { rotate: tilt },
          ],
        },
      ]}
      {...(top ? responder.panHandlers : {})}
    >
      <View style={c.photos} pointerEvents="none">
        {photos.length ? photos.map((url, i) => (
          <Image
            key={url}
            source={{ uri: url }}
            style={[StyleSheet.absoluteFill, { opacity: i === index ? 1 : 0 }]}
            contentFit="cover"
            transition={200}
            accessibilityLabel={`${card.firstName}, photo ${i + 1} of ${photos.length}`}
          />
        )) : <PhotoMissing letter={card.firstName.slice(0, 1)} />}

        {photos.length > 1 ? (
          <View style={c.bars}>
            {photos.map((url, i) => <View key={url} style={[c.bar, i === index && { backgroundColor: colors.white }]} />)}
          </View>
        ) : null}

        <View style={c.stickers}>
          {card.pick ? (
            <Sticker tone="taxi" tilt={-9} size={shorter ? 84 : 104}>
              <T bn noBn style={{ fontSize: 13, lineHeight: 17.5, color: colors.obsidian, textAlign: 'center' }}>আজকের স্পেশাল</T>
              <T style={[text(10.5, colors.obsidian, 1.1, 0.02), { textAlign: 'center' }]}>today&apos;s pick</T>
            </Sticker>
          ) : null}
          {card.shiuliFromThem ? (
            <View style={c.shiuliTag}>
              <ShiuliGlyph size={18} color={colors.white} />
              <T style={text(13, colors.white, 1.2)}>sent you a shiuli</T>
            </View>
          ) : null}
        </View>

        <Stamp label="for me" color={colors.taxi} on={likeOn} side="left" />
        <Stamp label="not for me" color={colors.pearl} on={passOn} side="right" />
      </View>

      <View style={[c.info, shorter && { paddingTop: 56 }]} pointerEvents="none">
        <LinearGradient
          style={StyleSheet.absoluteFill}
          colors={['transparent', 'rgba(38,10,14,0.40)', 'rgba(13,16,18,0.84)', 'rgba(13,16,18,0.94)']}
          locations={[0, 0.28, 0.58, 1]}
        />
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
          <T noBn style={disp(shorter ? 36 : 39, 1.05, -0.035)}>{card.firstName}</T>
          <T noBn style={[disp(shorter ? 22 : 24, 1.1, -0.01, colors.pearl), { fontVariant: ['tabular-nums'] }]}>{card.age}</T>
        </View>
        <T style={[text(14, colors.ash, 1.35), { marginTop: 6 }]}>{card.area}{card.archetype ? `, ${card.archetype}` : ''}</T>
        {!shorter ? <T style={[text(13, colors.ash, 1.35, 0.02), { marginTop: 14 }]}>{card.prompt.text}</T> : null}
        <T noBn numberOfLines={shortest ? 1 : short ? 2 : 3} style={[disp(21, 1.25, -0.01, colors.pearl), { marginTop: shorter ? 10 : 2 }]}>{card.prompt.answer}</T>
        {!shortest ? (
          <View style={c.chips}>
            <View style={[c.chip, { borderColor: colors.taxi }]}><T style={text(12.5, colors.taxi, 1.3, 0.01)}>{card.plan}</T></View>
            {card.vibes.map((vibe) => <View key={vibe} style={c.chip}><T style={text(12.5, colors.pearl, 1.3, 0.01)}>{vibe}</T></View>)}
            {/* the row fades out at the edge rather than wrapping over the photo */}
            <LinearGradient style={c.fade} colors={['rgba(13,16,18,0)', 'rgba(13,16,18,0.94)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
          </View>
        ) : null}
        {!short && card.reason ? (
          <View style={c.reason}>
            <View style={c.tick} />
            <T numberOfLines={2} style={[text(14.5, colors.white, 1.4), { flex: 1 }]}>{card.reason}</T>
          </View>
        ) : null}
      </View>

      {/* the card underneath sits dimmed, like the one below in a stack of photos */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity: rise.interpolate({ inputRange: [0, 1], outputRange: [NEXT.dim, 0], extrapolate: 'clamp' }) }]} />
    </Animated.View>
  )
}

/* the stamps ink in as the card is dragged */
function Stamp({ label, color, on, side }: { label: string; color: string; on: Animated.AnimatedInterpolation<number>; side: 'left' | 'right' }) {
  return (
    <Animated.View
      style={[
        c.stampOuter,
        { borderColor: color },
        side === 'left' ? { left: 18 } : { right: 18 },
        {
          opacity: on,
          transform: [
            { rotate: side === 'left' ? '-13deg' : '12deg' },
            { scale: on.interpolate({ inputRange: [0, 1], outputRange: [1.25, 1] }) },
          ],
        },
      ]}
    >
      <View style={[c.stamp, { borderColor: color }]}>
        <T style={disp(35, 1, -0.03, color)}>{label}</T>
      </View>
    </Animated.View>
  )
}

/* no photo: the first letter, huge and faint, on a bordeaux glow */
function PhotoMissing({ letter }: { letter: string }) {
  return (
    <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <RadialGradient id="missing" cx="50%" cy="35%" r="70%" fx="50%" fy="35%">
            <Stop offset="0" stopColor={colors.bordeaux} />
            <Stop offset="1" stopColor={colors.ink} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#missing)" />
      </Svg>
      <T noBn style={disp(160, 1.1, 0, 'rgba(242,241,237,0.14)')}>{letter}</T>
    </View>
  )
}

const c = StyleSheet.create({
  card: {
    ...StyleSheet.absoluteFill, overflow: 'hidden', borderRadius: radius.lg,
    backgroundColor: colors.ink, borderWidth: 1, borderColor: line,
    shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 30, shadowOffset: { width: 0, height: 20 }, elevation: 12,
  },
  photos: { ...StyleSheet.absoluteFill, backgroundColor: colors.slate },
  bars: { position: 'absolute', top: 10, left: 12, right: 12, zIndex: 2, flexDirection: 'row', gap: 5 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: lineStrong },
  stickers: { position: 'absolute', top: 24, left: 12, right: 12, zIndex: 2, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  shiuliTag: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 'auto', paddingVertical: 6, paddingHorizontal: 12,
    borderRadius: 999, backgroundColor: glass, borderWidth: 1, borderColor: 'rgba(242,179,61,0.6)',
  },
  stampOuter: { position: 'absolute', top: '34%', zIndex: 3, padding: 3, borderWidth: 2, borderRadius: 13 },
  stamp: { paddingTop: 6, paddingBottom: 8, paddingHorizontal: 14, borderWidth: 3, borderRadius: 10, backgroundColor: 'rgba(13,16,18,0.28)' },
  info: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 2, paddingTop: 72, paddingHorizontal: 18, paddingBottom: 16 },
  chips: { flexDirection: 'row', flexWrap: 'nowrap', gap: 6, marginTop: 12, overflow: 'hidden' },
  chip: { flexShrink: 0, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: lineStrong, backgroundColor: 'rgba(13,16,18,0.3)' },
  fade: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '16%' },
  reason: { flexDirection: 'row', alignItems: 'stretch', gap: 10, marginTop: 12 },
  tick: { width: 3, borderRadius: 2, backgroundColor: colors.crimson },
})
