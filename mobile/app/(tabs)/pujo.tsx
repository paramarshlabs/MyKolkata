import { FlatList } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Card, Failure, Loading, Screen, Title } from '../../components/ui'
import { useApi } from '../../components/useApi'

type Pandal = { id: string; name: string; location: string | null; description: string | null; image: string | null; distance: string | null; rating: number | null }

/* GET /api/pandals */
export default function Pujo() {
  const { data, error, loading, reload } = useApi<Pandal[]>('/pandals?limit=100')
  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>Pujo</Title>
        {loading ? <Loading /> : error || !data ? <Failure message={error ?? 'Nothing yet.'} onRetry={reload} /> : (
          <FlatList
            data={data}
            keyExtractor={(p) => p.id}
            refreshing={loading}
            onRefresh={reload}
            renderItem={({ item }) => (
              <Card image={item.image} title={item.name} subtitle={item.location ?? item.description} meta={[item.rating ? `★ ${item.rating}` : null, item.distance].filter(Boolean).join('  ·  ')} />
            )}
          />
        )}
      </SafeAreaView>
    </Screen>
  )
}
