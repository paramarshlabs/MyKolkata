import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { Animated, Linking, Modal, PanResponder, Pressable, ScrollView, Share, StyleSheet, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Btn, IconBtn } from '../kit/controls'
import { T } from '../kit/T'
import { colors, edge, fonts } from '../../lib/theme'
import { NAV_HEIGHT } from '../shell/FloatingTop'
import {
  WALK_FACTOR, directionsUrl, formatKm, lineLabel, located, nearestPujos, pujoUrl, tierText, walkMinutes, whereLine,
  type ClientPujo, type Station,
} from './lib'
import { LineMark } from './parts'
import { usePujo } from './PujoProvider'

/* ==========================================================================
   A pujo's page in a bottom sheet, so people read about it without losing
   their place (the web's InfoSheet + PujoFacts). Drag the handle down to
   close, up for the full sheet. Everything in it is real: where it is, the
   nearest Metro and the pujos around it. Ratings and themes from the
   scraper are made up and never appear.
   ========================================================================== */

type Nearby = { slug: string; name: string; famous: boolean; minutes: number }

function Facts({ pujo, areaName, station, nearby, onNearby }: { pujo: ClientPujo; areaName: string | null; station: Station | undefined; nearby: Nearby[]; onNearby: (slug: string) => void }) {
  const walk = pujo.metro ? pujo.metro.km * WALK_FACTOR : null
  return (
    <View style={{ gap: 24 }}>
      {pujo.awards.length > 0 ? <T noBn style={f.awards}>{pujo.awards.join(', ')}</T> : null}
      <View style={{ gap: 16 }}>
        {/* at 420px and below the term sits over its value, as on the web */}
        <View style={f.fact}>
          <T style={f.dt}>Where</T>
          <T noBn style={f.dd}>{whereLine(areaName, pujo.zone)}</T>
          {pujo.place ? <T noBn style={f.sub}>{pujo.place}</T> : null}
        </View>
        <View style={f.fact}>
          <T style={f.dt}>Nearest Metro</T>
          {station && walk !== null ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <LineMark station={station} />
                <T noBn style={f.dd}>{station.name}</T>
              </View>
              <T noBn style={f.sub}>{`${lineLabel(station)}, ${formatKm(walk)} on foot, about ${walkMinutes(walk)} min`}</T>
            </>
          ) : (
            <T style={f.dd}>{pujo.lat === null ? 'Not known until the pujo has a place on the map.' : 'None within a walk. A cab or an auto is quicker.'}</T>
          )}
        </View>
      </View>

      {nearby.length > 0 ? (
        <View>
          <T style={f.heading}>Nearby pujos</T>
          {nearby.map((item) => (
            <Pressable key={item.slug} accessibilityRole="button" onPress={() => onNearby(item.slug)} style={f.nearby}>
              {({ pressed }) => (
                <>
                  <T noBn style={[f.nearbyName, pressed && { color: colors.white }]}>
                    {item.name}
                    {item.famous ? <T style={f.famousTag}>{'  Famous'}</T> : null}
                  </T>
                  <T noBn style={[f.nearbyTime, pressed && { color: colors.taxi }]}>{`${item.minutes} min walk`}</T>
                </>
              )}
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  )
}

export function InfoSheet() {
  const { selected, pujo, station, area, close, open, index } = usePujo()
  const current = pujo(selected)
  const { height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const [tall, setTall] = useState(false)
  const offset = useRef(new Animated.Value(0)).current
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)

  /* a new pujo in the sheet starts at the top */
  useEffect(() => {
    if (current) scroll.current?.scrollTo({ y: 0, animated: false })
    else setTall(false)
  }, [current])

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
    onPanResponderMove: (_, g) => offset.setValue(Math.max(g.dy, -120)),
    onPanResponderRelease: (_, g) => {
      Animated.spring(offset, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start()
      if (g.dy > 90) close()
      else if (g.dy < -40) setTall(true)
      else if (g.dy > 40) setTall(false)
    },
    onPanResponderTerminate: () => Animated.spring(offset, { toValue: 0, useNativeDriver: true }).start(),
  })).current

  if (!current) return null

  const areaName = area(current.area)?.name ?? null
  const nearby = located(current)
    ? nearestPujos(index.pujos, current, { exclude: [current.slug], limit: 5 }).map(({ pujo: near, minutes }) => ({ slug: near.slug, name: near.name, famous: near.famous, minutes }))
    : []

  const share = () => Share.share({ title: current.name, message: `${current.name}, ${areaName ?? 'Kolkata'}\n${pujoUrl(current.slug)}`, url: pujoUrl(current.slug) }).catch(() => {})

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={StyleSheet.absoluteFill}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,13,14,0.5)' }]} onPress={close} accessibilityLabel="Close" />
        <Animated.View
          accessibilityViewIsModal
          style={[
            sh.sheet,
            { maxHeight: tall ? height - insets.top - NAV_HEIGHT - 12 : Math.min(height * 0.7, 640), transform: [{ translateY: offset }] },
          ]}
        >
          <View {...pan.panHandlers} style={sh.handle}><View style={sh.grip} /></View>
          <ScrollView ref={scroll} contentContainerStyle={{ paddingHorizontal: edge, paddingBottom: 32 + insets.bottom }} bounces={false}>
            <View style={sh.head}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T style={sh.tier}>{tierText(current)}</T>
                <T noBn style={sh.name} accessibilityRole="header">{current.name}</T>
                {current.fullName !== current.name ? <T noBn style={sh.fullName}>{current.fullName}</T> : null}
              </View>
              <IconBtn icon="close" label="Close" onPress={close} />
            </View>

            <Facts pujo={current} areaName={areaName} station={station(current.metro?.id)} nearby={nearby} onNearby={open} />

            <View style={sh.actions}>
              {located(current) ? (
                <Btn kind="secondary" small icon="directions" label="Directions" onPress={() => Linking.openURL(directionsUrl(current)).catch(() => {})} />
              ) : (
                <T variant="meta">No map location yet.</T>
              )}
              <Btn kind="secondary" small icon="share" label="Share" onPress={share} />
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  )
}

const sh = StyleSheet.create({
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    borderTopWidth: 1, borderColor: 'rgba(242,241,237,0.12)', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    backgroundColor: colors.ink, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.9, shadowRadius: 30, shadowOffset: { width: 0, height: -24 }, elevation: 24,
  },
  handle: { height: 28, alignItems: 'center', justifyContent: 'center' },
  grip: { width: 40, height: 4, borderRadius: 999, backgroundColor: 'rgba(242,241,237,0.28)' },
  head: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 24 },
  tier: { fontFamily: fonts.text, fontSize: 13, lineHeight: 18, letterSpacing: 0.26, color: colors.ash },
  name: { marginTop: 4, fontFamily: fonts.display, fontSize: 24, lineHeight: 27, letterSpacing: -0.36, color: colors.white },
  fullName: { marginTop: 4, fontFamily: fonts.text, fontSize: 14, lineHeight: 20, color: colors.ash },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 32 },
})

const f = StyleSheet.create({
  awards: { fontFamily: fonts.text, fontSize: 14, lineHeight: 21, color: colors.pearl },
  fact: { gap: 2 },
  dt: { paddingTop: 2, fontFamily: fonts.text, fontSize: 13, lineHeight: 18, letterSpacing: 0.26, color: colors.ash },
  dd: { fontFamily: fonts.text, fontSize: 15, lineHeight: 22.5, color: colors.pearl },
  sub: { fontFamily: fonts.text, fontSize: 13, lineHeight: 19, letterSpacing: 0.26, color: colors.ash },
  heading: { marginBottom: 8, fontFamily: fonts.display, fontSize: 18, lineHeight: 21.6, color: colors.white },
  nearby: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, minHeight: 48, paddingVertical: 12, borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.08)' },
  nearbyName: { flex: 1, fontFamily: fonts.text, fontSize: 15, lineHeight: 21, color: colors.pearl },
  famousTag: { fontFamily: fonts.text, fontSize: 13, letterSpacing: 0.26, color: colors.ash },
  nearbyTime: { fontFamily: fonts.text, fontSize: 13, lineHeight: 18, color: colors.ash, fontVariant: ['tabular-nums'] },
})
