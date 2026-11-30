import { useMemo } from 'react'
import { FlatList, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'
import { T } from '../kit/T'
import { colors, edge, fonts, shadow } from '../../lib/theme'
import { metroLine, tierText, type ClientPujo, type ZoneId } from './lib'
import { SectionHead, ZoneChips, band } from './parts'
import { usePujo } from './PujoProvider'

/* ==========================================================================
   The famous ones: featured by the data, or ranked at the Red Road carnival.
   Arch-topped cards, the chalchitra's silhouette (DESIGN.md §6), on a rail
   that snaps card by card. No photographs: the scraped gallery belongs to
   other people.
   ========================================================================== */

const ARCH = 72
const GAP = 24
const MIN_H = 236
/* iOS casts a shadow from what's drawn, so it follows the arch; elsewhere a box shadow would show the rectangle */
const ARCH_SHADOW = Platform.OS === 'ios' ? shadow.card : null

/* the arch: an elliptical top (rx = half the width, ry = 72) over 12px corners */
function archPath(w: number, h: number, inset = 0, ry = ARCH) {
  const x0 = inset
  const x1 = w - inset
  const rx = (x1 - x0) / 2
  const top = inset + ry
  const r = 12
  return h === 0
    ? `M${x0} ${top} A${rx} ${ry} 0 0 1 ${x1} ${top}`
    : `M${x0} ${top} A${rx} ${ry} 0 0 1 ${x1} ${top} L${x1} ${h - r} Q${x1} ${h} ${x1 - r} ${h} L${x0 + r} ${h} Q${x0} ${h} ${x0} ${h - r} Z`
}

function FamousCard({ pujo, width, height, onLayoutHeight }: { pujo: ClientPujo; width: number; height: number; onLayoutHeight: (h: number) => void }) {
  const { open, area, station } = usePujo()
  const walk = metroLine(pujo.metro, station(pujo.metro?.id))
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => open(pujo.slug)}
      onLayout={(e) => onLayoutHeight(e.nativeEvent.layout.height)}
      style={({ pressed }) => [{ width, minHeight: Math.max(MIN_H, height) }, ARCH_SHADOW, pressed && { transform: [{ translateY: -3 }] }]}
    >
      {({ pressed }) => (
        <>
          <Svg style={StyleSheet.absoluteFill} width={width} height={Math.max(MIN_H, height)}>
            <Defs>
              <LinearGradient id={`fc-${pujo.slug}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.slate} />
                <Stop offset="0.62" stopColor={colors.ink} />
              </LinearGradient>
            </Defs>
            <Path d={archPath(width, Math.max(MIN_H, height), 0.5)} fill={`url(#fc-${pujo.slug})`} stroke={pressed ? 'rgba(242,241,237,0.28)' : 'rgba(242,241,237,0.1)'} strokeWidth={1} />
            {/* two concentric lines: the inner arch, inset 10px, 62px high, open at the bottom */}
            <Path d={archPath(width, 0, 10, 62)} fill="none" stroke="rgba(242,241,237,0.13)" strokeWidth={1} />
          </Svg>
          <View style={c.body}>
            <T style={c.tier}>{tierText(pujo)}</T>
            <T noBn style={c.name}>{pujo.name}</T>
            <T noBn style={[c.where, pressed && { color: colors.taxi }]}>{area(pujo.area)?.name ?? pujo.place ?? 'Kolkata'}</T>
            {walk ? <T noBn style={c.where}>{walk}</T> : null}
          </View>
        </>
      )}
    </Pressable>
  )
}

export function FamousPujos() {
  const { index, slot } = usePujo()
  const { width } = useWindowDimensions()
  const [zone, setZone] = slot<ZoneId | null>('famous.zone', null)
  const [tallest, setTallest] = slot('famous.height', MIN_H)
  const famous = useMemo(
    /* carnival ranks first, in order, then the rest by name */
    () => index.pujos.filter((p) => p.famous).sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || a.name.localeCompare(b.name)),
    [index],
  )
  const zones = useMemo(() => [...new Set(famous.map((p) => p.zone))], [famous])
  const shown = zone ? famous.filter((p) => p.zone === zone) : famous
  /* 74% of the wrap, as grid-auto-columns does on the web */
  const cardW = Math.round((width - 2 * edge) * 0.74)

  return (
    <View style={[band, { paddingHorizontal: 0 }]}>
      <View style={{ paddingHorizontal: edge }}>
        <SectionHead
          title="The famous ones"
          lede={`The ${famous.length} pujos the city queues for: the Red Road carnival's ranked eight, and the ones everyone names.`}
        />
        <ZoneChips zones={zones} value={zone} onChange={setZone} style={{ marginTop: 32 }} />
      </View>
      <FlatList
        horizontal
        data={shown}
        keyExtractor={(p) => p.slug}
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardW + GAP}
        decelerationRate="fast"
        style={{ marginTop: 24 - 8 }}
        contentContainerStyle={{ paddingHorizontal: edge, paddingTop: 8, paddingBottom: 16, gap: GAP }}
        initialNumToRender={3}
        renderItem={({ item }) => (
          /* the cards in a row share the tallest one's height, as grid rows do */
          <FamousCard pujo={item} width={cardW} height={tallest} onLayoutHeight={(h) => { if (h > tallest + 0.5) setTallest(h) }} />
        )}
      />
    </View>
  )
}

const c = StyleSheet.create({
  body: { paddingTop: 64, paddingHorizontal: 24, paddingBottom: 24 },
  tier: { fontFamily: fonts.text, fontSize: 13, lineHeight: 18, letterSpacing: 0.26, color: colors.ash },
  name: { marginTop: 8, fontFamily: fonts.display, fontSize: 22, lineHeight: 26.4, letterSpacing: -0.22, color: colors.white },
  where: { marginTop: 4, fontFamily: fonts.text, fontSize: 13, lineHeight: 18.2, letterSpacing: 0.26, color: colors.ash },
})
