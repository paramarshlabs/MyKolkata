import * as Location from 'expo-location'
import { useEffect, useState } from 'react'
import { FlatList, Linking, Platform, StyleSheet, Text, View } from 'react-native'
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button, Card, Failure, Loading, Screen, Title } from '../../components/ui'
import { useApi } from '../../components/useApi'
import { colors } from '../../lib/theme'

/*
 * Near you, natively: a real map (react-native-maps, the native twin of the
 * web's Ola map) with every nearby place on it, and the list underneath.
 * GET /api/explore/nearby answers {data, meta}.
 */
const KOLKATA = { lat: 22.5726, lng: 88.3639 }

export type NearbyPlace = {
  id?: string
  slug?: string
  name: string
  image?: string | null
  area?: string | null
  address?: string | null
  category?: string | null
  categorySlug?: string | null
  type?: string | null
  rating?: number | null
  website?: string | null
  latitude?: number | null
  longitude?: number | null
  distanceKm?: number
}

const CATEGORY_LETTERS: Record<string, string> = {
  cafes: 'C', food: 'F', places: 'P', culture: 'A', shopping: 'S', experiences: 'E', outdoors: 'O',
}

export default function NearYou() {
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null)
  const [denied, setDenied] = useState(false)

  async function locate() {
    const { status } = await Location.requestForegroundPermissionsAsync()
    if (status !== 'granted') {
      setDenied(true)
      setOrigin(KOLKATA) /* fall back to the city centre */
      return
    }
    setDenied(false)
    const here = await Location.getCurrentPositionAsync({})
    setOrigin({ lat: here.coords.latitude, lng: here.coords.longitude })
  }

  useEffect(() => {
    locate()
  }, [])

  const { data, error, loading, reload } = useApi<{ data: NearbyPlace[] }>(
    origin ? `/explore/nearby?lat=${origin.lat}&lng=${origin.lng}&radiusKm=5&limit=60` : null,
  )
  const places = data?.data ?? []
  const mappable = places.filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude))

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>Near you</Title>
        {denied ? <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}><Button label="Allow location" onPress={locate} /></View> : null}
        {!origin || (loading && !data) ? <Loading /> : error || !data ? <Failure message={error ?? 'Nothing nearby.'} onRetry={reload} /> : (
          <FlatList
            data={places}
            keyExtractor={(p, i) => p.id ?? p.slug ?? `${p.name}-${i}`}
            refreshing={loading}
            onRefresh={reload}
            ListHeaderComponent={
              <View style={styles.mapWrap}>
                <MapView
                  style={styles.map}
                  provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
                  initialRegion={{
                    latitude: origin.lat,
                    longitude: origin.lng,
                    latitudeDelta: 0.08,
                    longitudeDelta: 0.08,
                  }}
                  showsUserLocation={!denied}
                >
                  {mappable.map((p, i) => (
                    <Marker
                      key={p.id ?? p.slug ?? `${p.name}-${i}`}
                      coordinate={{ latitude: p.latitude as number, longitude: p.longitude as number }}
                      title={p.name}
                      description={p.category ?? p.area ?? undefined}
                      pinColor={p.categorySlug === 'cafes' || p.categorySlug === 'food' ? colors.ruby : colors.taxi}
                    />
                  ))}
                </MapView>
                <Text style={styles.mapHint}>{mappable.length} places around you · tap a pin for its name</Text>
              </View>
            }
            renderItem={({ item }) => (
              <Card
                image={item.image ?? null}
                title={item.name}
                subtitle={item.area ?? item.address}
                meta={[
                  item.category ?? item.type,
                  typeof item.distanceKm === 'number' ? `${item.distanceKm.toFixed(1)} km` : null,
                  item.rating ? `★ ${item.rating}` : null,
                ].filter(Boolean).join('  ·  ')}
                onPress={
                  item.website ? () => Linking.openURL(item.website!)
                    : Number.isFinite(item.latitude) ? () => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`)
                    : undefined
                }
              />
            )}
          />
        )}
      </SafeAreaView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  mapWrap: { marginHorizontal: 16, marginBottom: 14, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.slate },
  map: { width: '100%', height: 260 },
  mapHint: { color: colors.ash, fontSize: 12, padding: 10 },
})
