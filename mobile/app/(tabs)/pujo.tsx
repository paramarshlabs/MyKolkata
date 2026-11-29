import { useMemo, useState } from 'react'
import { FlatList, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Card, Failure, Loading, Screen, Title } from '../../components/ui'
import { useApi } from '../../components/useApi'
import { colors } from '../../lib/theme'

/*
 * Pujo, natively: every pujo on a real map (the native twin of the web's Ola
 * map, fed by the new GET /api/pujo/index), searchable, with the famous ones
 * marked. The catalogue list (/api/pandals) sits underneath.
 */
const KOLKATA = { latitude: 22.5726, longitude: 88.3639, latitudeDelta: 0.22, longitudeDelta: 0.22 }

export type ClientPujo = {
  slug: string
  name: string
  fullName?: string
  zone?: string
  area?: string | null
  place?: string | null
  lat: number | null
  lng: number | null
  famous: boolean
  rank?: number | null
  awards?: string[]
  metro?: string | null
}

type PujoIndex = {
  pujos: ClientPujo[]
  areas: unknown[]
  stations: { name: string; lat?: number | null; lng?: number | null }[]
  landmarks: unknown[]
  help: unknown[]
}

type Pandal = { id: string; name: string; location: string | null; description: string | null; image: string | null; distance: string | null; rating: number | null }

export default function Pujo() {
  const [query, setQuery] = useState('')
  const [mapOnly, setMapOnly] = useState(false)
  const index = useApi<PujoIndex>('/pujo/index')
  const catalogue = useApi<Pandal[]>('/pandals?limit=100')

  const pujos = useMemo(() => {
    const all = index.data?.pujos ?? []
    const q = query.trim().toLowerCase()
    if (!q) return all
    return all.filter((p) => [p.name, p.fullName, p.area, p.place, p.zone].filter(Boolean).some((t) => String(t).toLowerCase().includes(q)))
  }, [index.data, query])

  const mappable = pujos.filter((p) => p.lat !== null && p.lng !== null)

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>Pujo</Title>
        <View style={styles.searchRow}>
          <TextInput
            style={styles.search}
            value={query}
            onChangeText={setQuery}
            placeholder="Search a pujo, an area, a zone…"
            placeholderTextColor={colors.ash}
          />
          <Pressable onPress={() => setMapOnly((m) => !m)} hitSlop={8}>
            <Text style={styles.toggle}>{mapOnly ? 'List' : 'Map'}</Text>
          </Pressable>
        </View>
        {index.loading && !index.data ? <Loading /> : (
          <>
            <View style={[styles.mapWrap, mapOnly && { flex: 1 }]}>
              <MapView style={styles.map} provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined} initialRegion={KOLKATA}>
                {mappable.map((pujo) => (
                  <Marker
                    key={pujo.slug}
                    coordinate={{ latitude: pujo.lat as number, longitude: pujo.lng as number }}
                    title={pujo.name}
                    description={[pujo.area, pujo.metro ? `Metro: ${pujo.metro}` : null].filter(Boolean).join(' · ') || undefined}
                    pinColor={pujo.famous ? colors.crimson : colors.taxi}
                  />
                ))}
              </MapView>
              <Text style={styles.mapHint}>
                {index.error ? `The map's data didn't load — the list below still works.` : `${mappable.length} pandals on the map · red are the famous ones`}
              </Text>
            </View>
            {!mapOnly ? (
              query || index.data ? (
                <FlatList
                  data={pujos}
                  keyExtractor={(p) => p.slug}
                  ListEmptyComponent={<Text style={styles.empty}>Nothing by that name.</Text>}
                  renderItem={({ item }) => (
                    <View style={styles.pujoRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.pujoName}>{item.name}</Text>
                        <Text style={styles.pujoMeta}>
                          {[item.area, item.metro ? `Metro: ${item.metro}` : null, item.famous ? 'famous' : null, item.awards?.length ? item.awards[0] : null].filter(Boolean).join(' · ')}
                        </Text>
                      </View>
                    </View>
                  )}
                />
              ) : catalogue.loading ? <Loading /> : catalogue.error || !catalogue.data ? (
                <Failure message={catalogue.error ?? 'Nothing yet.'} onRetry={catalogue.reload} />
              ) : (
                <FlatList
                  data={catalogue.data}
                  keyExtractor={(p) => p.id}
                  refreshing={catalogue.loading}
                  onRefresh={catalogue.reload}
                  renderItem={({ item }) => (
                    <Card image={item.image} title={item.name} subtitle={item.location ?? item.description} meta={[item.rating ? `★ ${item.rating}` : null, item.distance].filter(Boolean).join('  ·  ')} />
                  )}
                />
              )
            ) : null}
          </>
        )}
      </SafeAreaView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 10 },
  search: { flex: 1, backgroundColor: colors.slate, color: colors.pop, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  toggle: { color: colors.taxi, fontSize: 15, fontWeight: '600' },
  mapWrap: { marginHorizontal: 16, marginBottom: 12, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.slate },
  map: { width: '100%', height: 280, flex: 1 },
  mapHint: { color: colors.ash, fontSize: 12, padding: 10 },
  empty: { color: colors.ash, fontSize: 14, textAlign: 'center', padding: 24 },
  pujoRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.slate, borderRadius: 14, marginHorizontal: 16, marginBottom: 8, padding: 14 },
  pujoName: { color: colors.pop, fontSize: 16, fontWeight: '600' },
  pujoMeta: { color: colors.ash, fontSize: 13, marginTop: 2 },
})
