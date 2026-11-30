import { useMemo } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { useApi } from '../../components/useApi'
import { AlponaLoader } from '../../components/kit/brand'
import { Page } from '../../components/shell/Page'
import { Adda, type AddaFeed, type TodayStory } from '../../components/home/Adda'
import { Closing } from '../../components/home/Closing'
import { SectionHead } from '../../components/home/Heads'
import { Hero } from '../../components/home/Hero'
import { MarketShelf, type Stall } from '../../components/home/MarketShelf'
import { NewsBand, newsCards, type HomeNews } from '../../components/home/NewsBand'
import { OnInstagram } from '../../components/home/OnInstagram'
import { Searching, type SearchingFeed } from '../../components/home/Searching'
import { edge } from '../../lib/theme'

/*
 * Home — frontend/app/(main)/home (components/home/HomeView) at phone width:
 * the hero, the news, what the paras are saying, what the city is searching,
 * Instagram, the market, and the closing band.
 *
 * The live feeds (Reddit threads, Google Trends) come from GET /api/live, the
 * same snapshot the web's HomeView reads server-side. With no feed yet each
 * section falls back as the web's does; the adda still shows stories posted here.
 */

type LiveSnapshot = Record<string, { payload: unknown; fetchedAt: string } | undefined>
export default function Home() {
  const { width } = useWindowDimensions()
  const wrap = width - 2 * edge
  const now = useMemo(() => new Date(), [])
  const news = useApi<HomeNews>('/news')
  const stories = useApi<{ stories: TodayStory[] }>('/stories')
  const market = useApi<Stall[]>('/marketplace?limit=20')
  const live = useApi<LiveSnapshot>('/live')
  const feed = <F,>(key: string) => (live.data?.[key]?.payload as F | undefined) ?? null

  return (
    <Page hero>
      <Hero width={width} />

      <View style={{ paddingVertical: 64, paddingHorizontal: edge }}>
        <SectionHead title="In the news" lede="Papers, fairs and fixtures the city is following." />
        {news.data ? <NewsBand news={newsCards(news.data)} now={now} />
          : news.loading ? <AlponaLoader label="Loading the news" style={{ marginTop: 48 }} />
          : <NewsBand news={[]} now={now} />}
      </View>

      <View style={{ paddingHorizontal: edge }}>
        <Adda feed={feed<AddaFeed>('adda')} stories={(stories.data?.stories ?? []).slice(0, 4)} now={now} />
        <Searching feed={feed<SearchingFeed>('searching')} />
        <OnInstagram wrap={wrap} />
        <MarketShelf stalls={market.data} wrap={wrap} failed={Boolean(market.error)} onRetry={market.reload} />
      </View>

      <Closing />
    </Page>
  )
}
