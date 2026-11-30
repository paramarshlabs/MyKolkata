import { Image } from 'expo-image'
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Modal, ScrollView, Share, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'
import type { MatchView } from '../../lib/ashtami'
import { API_URL } from '../../lib/env'
import { colors } from '../../lib/theme'
import { T } from '../kit/T'
import { AlponaBurst } from './marks'
import { firstMoveLine } from './shared'
import { DBtn, disp, PlanCard, SIDE, text } from './ui'

type Props = {
  match: MatchView
  myPhoto: string | null
  onClose: () => void
  onChat: () => void
}

const SPRINGY = Easing.bezier(0.34, 1.56, 0.64, 1)

/* The product's one loud moment: the screen people screenshot (frontend/components/ashtami-date/MatchMoment.tsx). */
export function MatchMoment({ match, myPhoto, onClose, onChat }: Props) {
  const insets = useSafeAreaInsets()
  const [note, setNote] = useState<string | null>(null)
  const stamp = useRef(new Animated.Value(0)).current
  const prints = useRef([new Animated.Value(0), new Animated.Value(0)]).current

  useEffect(() => {
    Animated.parallel([
      Animated.timing(stamp, { toValue: 1, duration: 560, delay: 80, easing: SPRINGY, useNativeDriver: false }),
      ...prints.map((v, i) => Animated.timing(v, { toValue: 1, duration: 620, delay: 220 + i * 100, easing: SPRINGY, useNativeDriver: false })),
    ]).start()
  }, [stamp, prints])

  async function share() {
    const url = `${API_URL}/experience/ashtami-date/${match.shareToken}`
    try {
      await Share.share({ title: 'it’s a match', message: `found my ashtami date. who are you queueing with? ${url}` })
    } catch {
      setNote('that didn’t share. screenshot it instead.')
    }
  }

  const print = (v: Animated.Value) => ({
    opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
    translateY: v.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }),
  })
  const mine = print(prints[0])
  const theirs = print(prints[1])

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={mm.moment}>
        <MomentGround />
        <AlponaBurst />
        <ScrollView contentContainerStyle={[mm.inner, { paddingTop: Math.max(28, insets.top), paddingBottom: 48 + insets.bottom }]}>
          <Animated.View
            style={{
              marginTop: 16,
              opacity: stamp.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
              transform: [
                { rotate: stamp.interpolate({ inputRange: [0, 1], outputRange: ['-9deg', '-3deg'] }) },
                { scale: stamp.interpolate({ inputRange: [0, 1], outputRange: [1.7, 1] }) },
              ],
            }}
          >
            <T accessibilityRole="header" style={[disp(78, 0.86, -0.06), { paddingTop: 6 }]}>it&apos;s a match.</T>
          </Animated.View>
          <T style={disp(29, 1.05, -0.03, colors.blush)}>now pick a pandal.</T>

          <View style={mm.prints}>
            <Animated.View style={[mm.print, { opacity: mine.opacity, transform: [{ translateY: mine.translateY }, { rotate: '-7deg' }] }]}>
              {myPhoto ? <Image source={{ uri: myPhoto }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Blank label="you" />}
            </Animated.View>
            <Animated.View style={[mm.print, { marginLeft: -18, opacity: theirs.opacity, transform: [{ translateY: Animated.add(theirs.translateY, 10) }, { rotate: '6deg' }] }]}>
              {match.them.photo ? <Image source={{ uri: match.them.photo }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Blank label={match.them.firstName.slice(0, 1)} />}
            </Animated.View>
          </View>

          <PlanCard match={match} label={`you and ${match.them.firstName}, the plan`} />

          <T style={[text(16, colors.white, 1.5), { marginTop: 8 }]}>{firstMoveLine(match)}</T>
          {match.handles.locked ? <T style={text(14, colors.ash, 1.45)}>handles unlock with the first message.</T> : null}

          <View style={mm.actions}>
            {match.canWrite
              ? <DBtn label="say hi" arrow onPress={onChat} />
              : <DBtn label="keep swiping" arrow onPress={onClose} />}
            <DBtn label="share the moment" kind="secondary" onPress={() => void share()} />
            {match.canWrite
              ? <DBtn label="keep swiping" kind="quiet" onPress={onClose} />
              : <DBtn label="open the chat" kind="quiet" onPress={onChat} />}
          </View>
          {note ? <T accessibilityRole="alert" style={text(14, colors.taxi, 1.4)}>{note}</T> : null}
        </ScrollView>
      </View>
    </Modal>
  )
}

function Blank({ label }: { label: string }) {
  return <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><T noBn style={disp(48, 1.1, 0, colors.ash)}>{label}</T></View>
}

/* crimson depth from the top, monsoon from below, over bordeaux deep */
function MomentGround() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
      <Defs>
        <RadialGradient id="mm-top" cx="0.5" cy="0" rx="1.2" ry="0.7" fx="0.5" fy="0" gradientUnits="objectBoundingBox">
          <Stop offset="0" stopColor={colors.crimsonDepth} stopOpacity={0.8} />
          <Stop offset="0.72" stopColor={colors.crimsonDepth} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="mm-low" cx="0.5" cy="1.1" rx="0.9" ry="0.6" fx="0.5" fy="1.1" gradientUnits="objectBoundingBox">
          <Stop offset="0" stopColor={colors.monsoon} stopOpacity={0.9} />
          <Stop offset="0.7" stopColor={colors.monsoon} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={colors.bordeauxDeep} />
      <Rect width="100%" height="100%" fill="url(#mm-top)" />
      <Rect width="100%" height="100%" fill="url(#mm-low)" />
    </Svg>
  )
}

const mm = StyleSheet.create({
  moment: { flex: 1, backgroundColor: colors.bordeauxDeep },
  inner: { paddingHorizontal: SIDE, gap: 12, alignItems: 'flex-start' },
  prints: { flexDirection: 'row', alignItems: 'center', marginTop: 12, marginBottom: 8, paddingLeft: 6 },
  /* a print: a pearl border, deeper at the bottom, like an instant photo */
  print: {
    width: 140, aspectRatio: 4 / 5, overflow: 'hidden', borderWidth: 7, borderBottomWidth: 22, borderColor: colors.pearl,
    borderRadius: 4, backgroundColor: colors.slate,
    shadowColor: colors.obsidian, shadowOpacity: 0.9, shadowRadius: 20, shadowOffset: { width: 0, height: 22 }, elevation: 10,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 12 },
})
