import { Linking, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Card, Failure, Loading, Screen, Title } from '../../components/ui'
import { useApi } from '../../components/useApi'

type NewsCard = { id: string; title: string; description: string | null; image: string | null; link: string | null; sourceName: string | null }
type HomeNews = { newspaper: NewsCard; city: NewsCard; sports: NewsCard }

/* GET /api/news: the Home "In the news" cards */
export default function Home() {
  const { data, error, loading, reload } = useApi<HomeNews>('/news')
  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>In the news</Title>
        {loading ? <Loading /> : error || !data ? <Failure message={error ?? 'No news.'} onRetry={reload} /> : (
          <ScrollView>
            {[data.newspaper, data.city, data.sports].map((n) => (
              <Card key={n.id} image={n.image} title={n.title} subtitle={n.description} meta={n.sourceName} onPress={n.link ? () => Linking.openURL(n.link!) : undefined} />
            ))}
          </ScrollView>
        )}
      </SafeAreaView>
    </Screen>
  )
}
