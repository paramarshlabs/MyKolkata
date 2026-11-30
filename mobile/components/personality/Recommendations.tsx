import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { RECOMMENDATIONS, listenUrl, mapsUrl, type Diet, type Pick, type Route } from '../../lib/personality/recommendations'
import type { ArchetypeId } from '../../lib/personality/types'
import { colors, fonts } from '../../lib/theme'
import { Chip } from '../kit/controls'
import { UiIcon } from '../kit/Icon'
import { T } from '../kit/T'
import { Note } from './bits'
import { PHOTOS, RECOMMENDATION_SCENES } from './scenes'

/* The curated recommendations for one archetype (frontend/components/pujo-personality/Recommendations.tsx):
   three routes, eight pandals, three plates, a few things to try, and the playlist. */

const DIET_LABEL: Record<Diet, string> = { veg: 'Veg', egg: 'Egg', nonveg: 'Non-veg' }

/* what each diet answer can eat */
const ALLOWED: Record<string, Diet[]> = { veg: ['veg'], jain: ['veg'], egg: ['veg', 'egg'] }

const ROUTE_OPENERS: Record<ArchetypeId, string> = {
  night_owl: 'First night',
  pandal_hunter: 'First day',
  para_kid: 'Start at home',
  pujo_romantic: 'First evening',
  pet_pujari: 'From lunch onward',
  art_kid: 'First afternoon',
  addabaaz: 'First night',
  dhunuchi: 'First evening',
  shiuli: 'First morning',
}

/* Dashami 2026 (lib/pujo.ts PUJO_DAYS), plus the night it runs into */
const LAST_PUJO_MS = Date.parse('2026-10-21T00:00:00+05:30') + 30 * 3600 * 1000
const routeMoment = (id: ArchetypeId) => (Date.now() < LAST_PUJO_MS ? ROUTE_OPENERS[id] : 'For next Pujo')

const open = (name: string, area?: string) => Linking.openURL(mapsUrl(name, area))

function RouteStops({ route }: { route: Route }) {
  const last = route.stops.length - 1
  return (
    <View style={s.stops}>
      {/* the line through the stops, ending in yellow */}
      <LinearGradient style={s.rail} colors={[line(0.24), line(0.24), colors.taxi]} locations={[0, 0.7, 1]} />
      {route.stops.map((stop, i) => (
        <View key={stop.name} style={s.stop}>
          <View style={[s.stopNumber, i === last && { borderColor: colors.taxi }]}>
            <T noBn style={[s.stopNumberText, i === last && { color: colors.taxi }]}>{i + 1}</T>
          </View>
          <View style={[s.stopContent, i === last && { borderBottomWidth: 0 }]}>
            {i === 0 || i === last ? <T style={[s.stopStage, i === last && { color: colors.taxi }]}>{i === 0 ? 'Start here' : 'Finish here'}</T> : null}
            <Pressable onPress={() => open(stop.name, stop.area)} accessibilityRole="link">
              {({ pressed }) => (
                <View style={s.stopLink}>
                  <T noBn style={[s.stopName, pressed && { textDecorationLine: 'underline', textDecorationColor: colors.crimson }]}>{stop.name}</T>
                  <T noBn style={s.stopArea}>{stop.area}</T>
                </View>
              )}
            </Pressable>
            <T style={s.stopNote}>{stop.note}</T>
          </View>
        </View>
      ))}
    </View>
  )
}

function MoreRoute({ route }: { route: Route }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <View style={s.moreRoute}>
      <Pressable onPress={() => setExpanded((e) => !e)} accessibilityRole="button" accessibilityState={{ expanded }} style={s.moreSummary}>
        <View style={{ flex: 1, gap: 4 }}>
          <T noBn style={s.moreTitle}>{route.title}</T>
          <T style={s.moreWhen}>{route.when}</T>
        </View>
        <View style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}><UiIcon name="chevron" size={18} color={colors.ash} /></View>
      </Pressable>
      {expanded ? (
        <View style={{ marginBottom: 24 }}>
          <T style={s.routeWhen}>{route.why}</T>
          <RouteStops route={route} />
        </View>
      ) : null}
    </View>
  )
}

function PandalPick({ pick, onRoute, your }: { pick: Pick; onRoute: boolean; your: string }) {
  return (
    <Pressable onPress={() => open(pick.name, pick.area)} accessibilityRole="link" style={s.pick}>
      {({ pressed }) => (
        <>
          {onRoute ? <T style={s.pickContext}>On {your} first route</T> : null}
          <T noBn style={s.pickName}>{pick.name}</T>
          <T noBn style={[s.pickArea, pressed && { color: colors.taxi }]}>{pick.area}</T>
          <T style={s.pickNote}>{pick.note}</T>
        </>
      )}
    </Pressable>
  )
}

type Props = { id: ArchetypeId; diet?: string; voice?: 'you' | 'they'; showPlaylist?: boolean }

export function Recommendations({ id, diet, voice = 'you', showPlaylist = true }: Props) {
  const recs = RECOMMENDATIONS[id]
  const [first, ...rest] = recs.routes
  const allowed = diet ? ALLOWED[diet] : undefined
  const plates = recs.plates.filter((p) => !allowed || allowed.includes(p.diet)).slice(0, 3)
  const your = voice === 'you' ? 'your' : 'their'
  const firstNames = new Set(first.stops.map((stop) => stop.name.toLocaleLowerCase('en-IN')))
  const onRoute = (p: Pick) => firstNames.has(p.name.toLocaleLowerCase('en-IN'))
  const pandals = [...recs.pandals].sort((a, b) => Number(onRoute(a)) - Number(onRoute(b)))
  const [morePicks, setMorePicks] = useState(false)
  const otherIdeas = recs.alsoTry.filter((item) => !item.practical)
  const practicalIdeas = recs.alsoTry.filter((item) => item.practical)
  const scene = RECOMMENDATION_SCENES[id]
  const photo = PHOTOS[scene.photo]
  const them = voice === 'you' ? 'you' : 'them'

  return (
    <View style={s.recs}>
      <View>
        <T style={s.kicker}>{routeMoment(id)}</T>
        <T variant="h2" noBn>{first.title}</T>
        <T style={s.routeTime}>{first.when}</T>
        <T style={s.routeWhy}>{first.why}</T>
        <T style={s.routeCount}>{first.stops.length} stops, in the order we would walk them.</T>
        <T style={[s.label, { marginTop: 32 }]}>The route, stop by stop</T>
        <RouteStops route={first} />
        <T style={s.routeCaption}>Stop order, not travel times. Open any place in Maps.</T>
        <T style={s.safety}>Walk it together. Share your plan. 112 if you need it.</T>
        <View style={{ marginTop: 48 }}>
          <T style={[s.label, { marginBottom: 12 }]}>
            {id === 'night_owl' || id === 'addabaaz' ? 'Another night?' : id === 'shiuli' ? 'Another morning?' : 'Another route?'}
          </T>
          {rest.map((route) => <MoreRoute key={route.id} route={route} />)}
        </View>
      </View>

      <View>
        <T variant="h3">Pandals for {them}</T>
        <T style={s.recIntro}>{scene.pandalIntro}</T>
        <View style={{ marginTop: 24 }}>
          <View style={s.scene}>
            <Image source={photo.image} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={'position' in photo ? photo.position : { left: '50%', top: '55%' }} accessibilityLabel={photo.alt} />
          </View>
          <T style={s.sceneCaption}>{scene.caption}</T>
        </View>
        <View style={{ marginTop: 24 }}>
          {pandals.slice(0, 3).map((p) => <PandalPick key={p.name} pick={p} onRoute={onRoute(p)} your={your} />)}
          <View style={s.morePicks}>
            <Pressable onPress={() => setMorePicks((m) => !m)} accessibilityRole="button" accessibilityState={{ expanded: morePicks }} style={s.morePicksSummary}>
              <T style={{ fontSize: 15, color: colors.pearl }}>See the other {pandals.length - 3} pandals</T>
              <View style={{ transform: [{ rotate: morePicks ? '180deg' : '0deg' }] }}><UiIcon name="chevron" size={18} color={colors.ash} /></View>
            </Pressable>
            {morePicks ? (
              <View style={{ marginTop: 8 }}>
                {pandals.slice(3).map((p) => <PandalPick key={p.name} pick={p} onRoute={onRoute(p)} your={your} />)}
              </View>
            ) : null}
          </View>
        </View>
      </View>

      <View>
        <T variant="h3">Plates for {them}</T>
        <T style={s.recIntro}>
          {id === 'night_owl' && !plates.some((plate) => plate.moment === '2 am') ? 'A warm cup, then breakfast as the city wakes.' : scene.plateIntro}
        </T>
        {plates.length ? (
          <View style={{ marginTop: 32 }}>
            {plates.map((plate) => (
              <View key={plate.name} style={s.plate}>
                <View style={s.plateTop}>
                  <T noBn style={s.plateMoment}>{plate.moment}</T>
                  <T style={s.plateKind}>{DIET_LABEL[plate.diet]}</T>
                </View>
                <T noBn style={[s.pickName, { fontSize: 19, lineHeight: 24 }]}>{plate.name}</T>
                <T noBn style={s.pickArea}>{plate.area}</T>
                <T style={s.pickNote}>{plate.note}</T>
              </View>
            ))}
          </View>
        ) : (
          <T variant="caption" style={{ marginTop: 32 }}>Nothing on this list fits how you eat yet. The bhog line is always veg.</T>
        )}
      </View>

      {otherIdeas.length > 0 ? (
        <View style={s.aside}>
          <T style={s.asideTitle}>Beyond the route</T>
          <View style={{ marginTop: 16 }}>
            {otherIdeas.map((item) => <T key={item.text} style={s.also}>{item.text}</T>)}
          </View>
        </View>
      ) : null}

      {practicalIdeas.length > 0 ? (
        <View style={s.practical}>
          <T style={[s.practicalText, { color: colors.white }]}>Before you go</T>
          <View>{practicalIdeas.map((item) => <T key={item.text} style={s.practicalText}>{item.text}</T>)}</View>
        </View>
      ) : null}

      {showPlaylist ? (
        <View>
          <T variant="h3">The playlist: {recs.playlist.name}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
            {recs.playlist.anchors.map((anchor) => <Chip key={anchor} label={anchor} onPress={() => Linking.openURL(listenUrl(anchor))} />)}
          </View>
        </View>
      ) : null}

      <Note style={{ marginTop: 8 }}>
        Picked by our editors, not by an algorithm. Pujo 2026 themes and timings are announced pandal by pandal, so check before you go. Every stop opens in Google Maps.
      </Note>
    </View>
  )
}

const line = (a: number) => `rgba(242,241,237,${a})`

const s = StyleSheet.create({
  recs: { marginTop: 48, gap: 48 },
  kicker: { marginBottom: 12, fontSize: 14, lineHeight: 19.6, letterSpacing: 0.21, color: colors.taxi },
  routeTime: { marginTop: 16, fontFamily: fonts.display, fontSize: 21, lineHeight: 28.35, color: colors.white },
  routeWhy: { marginTop: 12, fontSize: 17, lineHeight: 27.2, color: colors.pearl },
  routeCount: { marginTop: 24, paddingTop: 16, borderTopWidth: 1, borderTopColor: line(0.16), fontSize: 14, lineHeight: 21, color: colors.ash },
  label: { fontSize: 14, lineHeight: 21, color: colors.ash },
  stops: { marginTop: 16 },
  rail: { position: 'absolute', top: 22, bottom: 22, left: 17, width: 2 },
  stop: { flexDirection: 'row', gap: 12, paddingVertical: 11 },
  stopNumber: {
    width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: line(0.42), backgroundColor: colors.obsidian,
    alignItems: 'center', justifyContent: 'center',
  },
  stopNumberText: { fontFamily: fonts.display, fontSize: 15, lineHeight: 18, color: colors.pearl },
  stopContent: { flex: 1, minWidth: 0, paddingTop: 4, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: line(0.1) },
  stopStage: { marginBottom: 4, fontSize: 12, lineHeight: 16.8, color: colors.ash },
  stopLink: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', rowGap: 2, columnGap: 12 },
  stopName: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: colors.white },
  stopArea: { fontSize: 13, letterSpacing: 0.26, color: colors.ash },
  stopNote: { marginTop: 3, fontSize: 15, lineHeight: 22.5, color: colors.pearl },
  routeCaption: { marginTop: 12, marginLeft: 48, fontSize: 13, lineHeight: 19.5, color: colors.ash },
  safety: { marginTop: 32, paddingVertical: 16, borderTopWidth: 1, borderTopColor: line(0.12), fontSize: 14, lineHeight: 21, color: colors.ash },
  moreRoute: { borderTopWidth: 1, borderTopColor: line(0.16) },
  moreSummary: { minHeight: 72, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', gap: 16 },
  moreTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26.4, color: colors.white },
  moreWhen: { fontSize: 14, lineHeight: 19.6, color: colors.ash },
  routeWhen: { marginTop: 16, fontSize: 16, lineHeight: 25.6, color: colors.pearl },
  recIntro: { marginTop: 12, fontSize: 15, lineHeight: 22.5, color: colors.ash },
  scene: { aspectRatio: 16 / 10, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.ink },
  sceneCaption: { marginTop: 12, fontSize: 12, lineHeight: 18, color: colors.ash },
  pick: { gap: 3, paddingVertical: 16, borderTopWidth: 1, borderTopColor: line(0.14) },
  pickContext: { fontSize: 12, lineHeight: 16.8, color: colors.ash },
  pickName: { fontFamily: fonts.display, fontSize: 22, lineHeight: 27.5, color: colors.white },
  pickArea: { fontSize: 13, lineHeight: 18, letterSpacing: 0.26, color: colors.ash },
  pickNote: { marginTop: 4, fontSize: 15, lineHeight: 22.5, color: colors.pearl },
  morePicks: { borderTopWidth: 1, borderTopColor: line(0.14) },
  morePicksSummary: { flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'flex-start', minHeight: 56 },
  plate: { alignItems: 'flex-start', paddingTop: 16, paddingBottom: 24, borderTopWidth: 1, borderTopColor: line(0.2) },
  plateTop: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, width: '100%', minHeight: 45 },
  plateMoment: { fontFamily: fonts.display, fontSize: 23, lineHeight: 25.3, color: colors.white },
  plateKind: { fontSize: 12, lineHeight: 16.8, color: colors.ash },
  aside: { paddingTop: 24, borderTopWidth: 1, borderTopColor: line(0.16) },
  asideTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26.4, color: colors.white },
  also: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: line(0.1), fontSize: 16, lineHeight: 24.8, color: colors.pearl },
  practical: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12, columnGap: 32, paddingVertical: 16, borderTopWidth: 1, borderTopColor: line(0.16) },
  practicalText: { fontSize: 14, lineHeight: 21, color: colors.ash },
})
