import { memo, useEffect, useRef, useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import { colors, shadow } from '../../lib/theme'
import { KOLKATA_CENTRE, located, type ClientPujo, type LatLng } from './lib'

/* ==========================================================================
   The pujo map, natively (the web's Ola map, components/pujo/PujoMap.tsx):
   every pujo as a dot, not a pin. Para pujos small and dim, famous ones
   bright with a ring; the selected one gets the one Crimson ring on screen.
   The list beside it works without it — the caller only mounts this when
   maps are available (lib/maps.ts).
   ========================================================================== */

/* a new key moves the camera once; the same key never moves it again */
export type MapFrame = { key: string; points: LatLng[] }

/* Google's style, dark like the web's Ola style; Apple Maps takes the dark interface instead */
const DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#141819' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#afa2a0' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0d1012' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1c2225' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#132a2e' }] },
]

const Dot = memo(function Dot({ pujo, selected, onSelect }: { pujo: ClientPujo & LatLng; selected: boolean; onSelect: (slug: string) => void }) {
  /* a custom view re-rasterises on every change unless told not to; flip it on briefly when the look changes */
  const [tracks, setTracks] = useState(true)
  useEffect(() => {
    setTracks(true)
    const t = setTimeout(() => setTracks(false), 250)
    return () => clearTimeout(t)
  }, [selected])
  return (
    <Marker
      coordinate={{ latitude: pujo.lat, longitude: pujo.lng }}
      onPress={() => onSelect(pujo.slug)}
      tracksViewChanges={tracks}
      anchor={{ x: 0.5, y: 0.5 }}
      accessibilityLabel={pujo.name}
    >
      {/* 28px: a 5px dot is too small for a thumb */}
      <View style={m.hit}>
        {selected ? <View style={m.selected} /> : null}
        {pujo.famous ? (
          <View style={m.ring}><View style={m.famous} /></View>
        ) : (
          <View style={m.para} />
        )}
      </View>
    </Marker>
  )
})

export function PujoMap({ pujos, selected, onSelect, you, frame, style }: {
  pujos: readonly ClientPujo[]
  selected: string | null
  onSelect: (slug: string) => void
  you: LatLng | null
  frame: MapFrame
  style?: object
}) {
  const map = useRef<MapView>(null)
  const [ready, setReady] = useState(false)
  const applied = useRef('')

  useEffect(() => {
    if (!ready || frame.key === applied.current || !frame.points.length) return
    applied.current = frame.key
    map.current?.fitToCoordinates(
      frame.points.map((p) => ({ latitude: p.lat, longitude: p.lng })),
      { edgePadding: { top: 56, bottom: 56, left: 28, right: 28 }, animated: true },
    )
  }, [frame, ready])

  /* a newly selected pujo slides into view */
  useEffect(() => {
    const pujo = selected ? pujos.find((p) => p.slug === selected) : null
    if (!ready || !pujo || !located(pujo)) return
    map.current?.animateCamera({ center: { latitude: pujo.lat, longitude: pujo.lng } }, { duration: 380 })
  }, [selected, pujos, ready])

  const dots = pujos.filter(located)

  return (
    <View style={[m.frame, style]}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        customMapStyle={DARK_STYLE}
        userInterfaceStyle="dark"
        initialRegion={{ latitude: KOLKATA_CENTRE.lat, longitude: KOLKATA_CENTRE.lng, latitudeDelta: 0.2, longitudeDelta: 0.2 }}
        onMapReady={() => setReady(true)}
        showsPointsOfInterests={false}
        toolbarEnabled={false}
        accessibilityLabel="Map of the pujos"
      >
        {dots.map((pujo) => <Dot key={pujo.slug} pujo={pujo} selected={pujo.slug === selected} onSelect={onSelect} />)}
        {you ? (
          <Marker coordinate={{ latitude: you.lat, longitude: you.lng }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} accessibilityLabel="You are here">
            <View style={m.youHalo}><View style={m.you} /></View>
          </Marker>
        ) : null}
      </MapView>
    </View>
  )
}

const m = StyleSheet.create({
  frame: { overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)', borderRadius: 20, backgroundColor: colors.ink, ...shadow.card },
  hit: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  para: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: 'rgba(242,241,237,0.5)' },
  ring: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(252,251,248,0.55)', alignItems: 'center', justifyContent: 'center' },
  famous: { width: 9, height: 9, borderRadius: 4.5, backgroundColor: colors.white },
  selected: { position: 'absolute', width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: colors.crimson },
  /* you: a Pop White dot with a soft halo */
  youHalo: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(252,251,248,0.12)', alignItems: 'center', justifyContent: 'center' },
  you: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: colors.obsidian, backgroundColor: colors.white },
})
