import { Linking, FlatList } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Card, Failure, Loading, Screen, Title } from '../../components/ui'
import { useApi } from '../../components/useApi'

export type Place = { id: string; name: string; image: string | null; area: string | null; address: string | null; type: string | null; rating: number | null; website: string | null }

/* GET /api/places */
export default function Places() {
  const { data, error, loading, reload } = useApi<Place[]>('/places?limit=100')
  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>Places</Title>
        {loading ? <Loading /> : error || !data ? <Failure message={error ?? 'Nothing yet.'} onRetry={reload} /> : (
          <FlatList
            data={data}
            keyExtractor={(p) => p.id}
            refreshing={loading}
            onRefresh={reload}
            renderItem={({ item }) => (
              <Card
                image={item.image}
                title={item.name}
                subtitle={item.area ?? item.address}
                meta={[item.type, item.rating ? `★ ${item.rating}` : null].filter(Boolean).join('  ·  ')}
                onPress={item.website ? () => Linking.openURL(item.website!) : undefined}
              />
            )}
          />
        )}
      </SafeAreaView>
    </Screen>
  )
}
