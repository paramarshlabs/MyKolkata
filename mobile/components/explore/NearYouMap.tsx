import { Image } from 'expo-image'
import { memo, useEffect, useRef, useState } from 'react'
import { Platform, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from 'react-native-maps'
import { colors, fonts } from '../../lib/theme'
import { CATEGORY_MARKERS, KOLKATA, type LivePlace } from './places'

/*
 * The native twin of components/explore/NearYouMap.tsx: dark is the primary
 * experience, pins wear a letter on a brand surface (or a round photo when the
 * place has one), the chosen one grows, and "you" is the one yellow thing.
 * Only mount this when lib/maps.ts says maps are available.
 */

export type Bounds = { north: number; south: number; east: number; west: number }
export type Camera = { key: string; center?: { lat: number; lng: number }; radiusKm?: number; fit?: boolean } | null

/* Google's dark style, close to Ola's night tiles (Apple Maps takes userInterfaceStyle) */
const DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#1d2023' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8a8f93' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#121517' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2a2f33' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#33393e' }] },
  { featureType: 'transit.line', elementType: 'geometry', stylers: [{ color: '#2c6ccf' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#14284a' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#1a1d20' }] },
]

const KM_PER_DEG = 111
function regionAround(center: { lat: number; lng: number }, radiusKm: number): Region {
  const latitudeDelta = (radiusKm * 2.4) / KM_PER_DEG
  return { latitude: center.lat, longitude: center.lng, latitudeDelta, longitudeDelta: latitudeDelta / Math.cos((center.lat * Math.PI) / 180) }
}

export function NearYouMap({ places, selectedPlaceId, onSelect, userPosition, camera, onViewportChange, style }: {
  places: LivePlace[]; selectedPlaceId: string | null; onSelect: (id: string) => void
  userPosition: { lat: number; lng: number } | null; camera: Camera; onViewportChange: (bounds: Bounds) => void
  style?: StyleProp<ViewStyle>
}) {
  const ref = useRef<MapView>(null)
  const dragged = useRef(false)

  /* the visitor framed the map themselves — leave it be; otherwise follow the camera */
  useEffect(() => {
    if (!camera || !ref.current) return
    if (camera.fit && places.length) {
      ref.current.fitToCoordinates(
        places.map((p) => ({ latitude: p.coordinates.lat, longitude: p.coordinates.lng })),
        { edgePadding: { top: 160, right: 48, bottom: 140, left: 48 }, animated: true },
      )
    } else if (camera.center) {
      ref.current.animateToRegion(regionAround(camera.center, camera.radiusKm ?? 2), 600)
    }
  }, [camera?.key]) // eslint-disable-line react-hooks/exhaustive-deps

  /* a chosen place comes into view */
  useEffect(() => {
    const place = places.find((p) => p.id === selectedPlaceId)
    if (place && ref.current) {
      ref.current.animateCamera({ center: { latitude: place.coordinates.lat, longitude: place.coordinates.lng } }, { duration: 500 })
    }
  }, [selectedPlaceId]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <MapView
      ref={ref}
      style={[StyleSheet.absoluteFill, style]}
      provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
      customMapStyle={DARK_STYLE}
      userInterfaceStyle="dark"
      initialRegion={regionAround(camera?.center ?? KOLKATA, camera?.radiusKm ?? 3)}
      showsPointsOfInterests={false}
      showsCompass={false}
      toolbarEnabled={false}
      onPanDrag={() => { dragged.current = true }}
      onRegionChangeComplete={(region) => {
        if (!dragged.current) return
        dragged.current = false
        onViewportChange({
          north: region.latitude + region.latitudeDelta / 2,
          south: region.latitude - region.latitudeDelta / 2,
          east: region.longitude + region.longitudeDelta / 2,
          west: region.longitude - region.longitudeDelta / 2,
        })
      }}
    >
      {places.map((place) => (
        <PlacePin key={place.id} place={place} selected={place.id === selectedPlaceId} onSelect={onSelect} />
      ))}
      {userPosition ? (
        <Marker coordinate={{ latitude: userPosition.lat, longitude: userPosition.lng }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} zIndex={1000}>
          <View style={s.userHalo}><View style={s.user} /></View>
        </Marker>
      ) : null}
    </MapView>
  )
}

const PlacePin = memo(function PlacePin({ place, selected, onSelect }: { place: LivePlace; selected: boolean; onSelect: (id: string) => void }) {
  /* custom views are snapshotted; keep tracking until the photo has drawn */
  const [settled, setSettled] = useState(!place.hasRealImage)
  const [failed, setFailed] = useState(false)
  useEffect(() => { setSettled(false); const t = setTimeout(() => setSettled(true), 400); return () => clearTimeout(t) }, [selected])
  const marker = CATEGORY_MARKERS[place.markerCategory] ?? CATEGORY_MARKERS.places
  const size = selected ? 37 : 26
  return (
    <Marker
      coordinate={{ latitude: place.coordinates.lat, longitude: place.coordinates.lng }}
      anchor={{ x: 0.5, y: 0.5 }}
      onPress={() => onSelect(place.id)}
      tracksViewChanges={!settled}
      zIndex={selected ? 999 : 1}
      accessibilityLabel={place.name}
    >
      <View style={[s.pin, { width: size, height: size, borderRadius: size / 2, padding: selected ? 3 : 2 }]}>
        {place.hasRealImage && place.image && !failed ? (
          <Image
            source={{ uri: place.image }}
            style={{ flex: 1, borderRadius: size }}
            contentFit="cover"
            onLoad={() => setTimeout(() => setSettled(true), 50)}
            onError={() => { setFailed(true); setSettled(true) }}
          />
        ) : (
          <View style={[s.pinFace, { backgroundColor: marker.color }]}>
            <Text style={[s.pinLetter, selected && { fontSize: 15 }]}>{marker.label}</Text>
          </View>
        )}
      </View>
    </Marker>
  )
})

const s = StyleSheet.create({
  pin: { backgroundColor: colors.pearl, shadowColor: '#050607', shadowOpacity: 0.6, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
  pinFace: { flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  pinLetter: { fontFamily: fonts.display, fontSize: 11, lineHeight: 13, color: colors.pearl },
  userHalo: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(242,179,61,0.24)', alignItems: 'center', justifyContent: 'center' },
  user: { width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: colors.obsidian, backgroundColor: colors.taxi },
})
