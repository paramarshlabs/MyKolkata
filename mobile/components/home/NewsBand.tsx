import { Image } from 'expo-image'
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { CardFallbackGround } from '../kit/Ground'
import { CityIcon } from '../kit/Icon'
import { T } from '../kit/T'
import { colors, fonts, radius, shadow } from '../../lib/theme'
import { displayTitle, isBengali, mediaUrl, newsAge } from './when'

export type NewsCard = {
  id: string
  type: 'NEWSPAPER' | 'CITY' | 'SPORTS'
  title: string
  description: string | null
  image: string | null
  link: string | null
  sourceName: string | null
  publishedAt: string | null
}
export type HomeNews = { newspaper: NewsCard; city: NewsCard; sports: NewsCard }

const KIND: Record<NewsCard['type'], string> = { NEWSPAPER: "Today's paper", CITY: 'The city', SPORTS: 'Sport' }

/* GET /api/news as the web's homeNewsCards: paper first, titles trimmed */
export const newsCards = (news: HomeNews) =>
  [news.newspaper, news.city, news.sports].map((card) => ({ ...card, title: displayTitle(card.title, card.sourceName) }))

function Story({ item, lead, now }: { item: NewsCard; lead?: boolean; now: Date }) {
  const age = newsAge(item.publishedAt, now)
  const image = mediaUrl(item.image)
  return (
    <Pressable
      accessibilityRole={item.link ? 'link' : undefined}
      disabled={!item.link}
      onPress={() => item.link && Linking.openURL(item.link)}
      style={lead ? undefined : s.item}
    >
      {({ pressed }) => (
        <>
          <View style={[lead ? s.leadMedia : s.itemMedia, pressed && { transform: [{ translateY: -4 }] }]}>
            {image ? (
              <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
            ) : (
              <View style={[StyleSheet.absoluteFill, s.fallback]}>
                <CardFallbackGround />
                <CityIcon name="book" size={36} color={colors.ash} />
              </View>
            )}
          </View>
          <View style={[{ flex: 1, minWidth: 0 }, lead && { marginTop: 24 }]}>
            <View style={s.meta}>
              <T variant="meta" noBn color={pressed ? colors.taxi : colors.ash}>{item.sourceName || KIND[item.type]}</T>
              {age ? <T variant="meta" color={pressed ? colors.taxi : 'rgba(175,162,160,0.75)'}>{age}</T> : null}
            </View>
            <T noBn style={lead ? s.leadTitle : s.itemTitle}>{item.title}</T>
            {item.description ? (
              isBengali(item.description)
                ? <T bn noBn size={15} color={colors.pearl} numberOfLines={2} style={s.desc}>{item.description}</T>
                : <T noBn numberOfLines={2} style={[s.desc, s.descText]}>{item.description}</T>
            ) : null}
          </View>
        </>
      )}
    </Pressable>
  )
}

/*  The morning paper and two stories: one lead, two beside it (stacked on a
    phone, photo left of the text). The paper leads because it is the thing
    the city reads first.                                                    */
export function NewsBand({ news, now }: { news: NewsCard[]; now: Date }) {
  if (!news.length) return <T variant="caption" style={{ marginTop: 48 }}>Nothing in the news yet. Check back this evening.</T>
  const [lead, ...rest] = news
  return (
    <View style={s.news}>
      <Story item={lead} lead now={now} />
      <View style={{ gap: 28 }}>
        {rest.map((item) => <Story key={item.id} item={item} now={now} />)}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  news: { marginTop: 48, gap: 32 },
  leadMedia: { aspectRatio: 3 / 2, borderRadius: radius.card, overflow: 'hidden', backgroundColor: colors.ink, ...shadow.card },
  item: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  /* .newsItem at ≤480px: 0.8fr photo, 1fr text */
  itemMedia: { flex: 0.8, aspectRatio: 4 / 3, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.ink, ...shadow.card },
  fallback: { alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', gap: 16, marginBottom: 8 },
  leadTitle: { fontFamily: fonts.display, color: colors.white, fontSize: 26, lineHeight: 29, letterSpacing: -0.52 },
  itemTitle: { fontFamily: fonts.display, color: colors.white, fontSize: 19, lineHeight: 23.75, letterSpacing: -0.19 },
  desc: { marginTop: 8 },
  descText: { fontSize: 15, lineHeight: 23.25, letterSpacing: 0, color: colors.pearl },
})
