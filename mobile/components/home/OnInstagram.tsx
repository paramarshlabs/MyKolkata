import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { T } from '../kit/T'
import { colors, fonts, radius, shadow } from '../../lib/theme'
import { LiveHead } from './Heads'

/* frontend/lib/home/instagram_feed.ts, picked by hand — keep the two in step */
type CuratedGram = string | { url: string; title: string }
const INSTAGRAM_FEED: CuratedGram[] = [
  { url: 'https://www.instagram.com/p/DbOMx8kzWcB', title: 'That’s how কলকাতা sounds to me 🤌❤️ . . . Follow @ig.sandyy19 for more such contents ❤️ . . . #kolkata #fyp #explore #relatable #instagram  . . . [ Kolkata , Howrah Bridge , Victoria Memorial , Calcutta , Bengali song , Dev Song , Nostalgic, Aesthetic , Sunset , Rain , North Kolkata , Couple , Love , Explore , Fyp ]' },
  { url: 'https://www.instagram.com/p/DcNnQ82B7hb/?hl=en', title: 'The feeling of Maa coming home..❤️‍🩹🙏🏻' },
  { url: 'https://www.instagram.com/p/DZ-gZ33PHMy', title: 'Kolkata at night hits different 🔥😍 . Follow @your_shortswala for more ❤️‍🔥 . #kolkata #cityofjoy #kolkatanightlife #kolkatadiaries #viralreels   [ Late night drive, Kolkata, Kolkata at night, bike ride ar Kolkata, Ride on the bike, Kolkata night drone footage, Viral, Viral Reels ]   What do you prefer??' },
  { url: 'https://www.instagram.com/p/DbXVDIRTrdp', title: 'May every birth find me where the dhaak echoes, the dhunuchi sways, and Maa Durga arrives home. Because some cultures are celebrated, but Durga Puja is  #DurgaPuja #Bengali #Dhaak #Dhunuchi #PujoEmotion MaaDurga BengaliSoul Sharodiya TraditionAndEmotion PujoFeels KolkataVibes BengaliHeritage' },
]

/* instagram.com/p/CODE, /reel/CODE, /tv/CODE (optionally under a username) — lib/stories/media.ts */
const POST = /^https?:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\/([A-Za-z0-9_-]{5,40})/

/* the first `max` links that are posts or reels, once each (OnInstagram.tsx pickGrams) */
function pickGrams(posts: CuratedGram[], max = 6) {
  const picked: { url: string; code: string; title: string; reel: boolean }[] = []
  for (const post of posts) {
    const url = typeof post === 'string' ? post : post.url
    const match = url.match(POST)
    if (picked.length >= max || !match || picked.some((kept) => kept.code === match[2])) continue
    picked.push({ url, code: match[2], title: typeof post === 'string' ? '' : post.title.trim(), reel: match[1] === 'reel' })
  }
  return picked
}

/*  Kolkata on Instagram: the hand-picked posts as a row to swipe, laid out
    like the web's (4:5 tile, the title under it, a fifth of the next card
    peeking in, dimmed into the page). The web puts Instagram's own embed in
    the tile; the app has no web view, so the tile stays the bare ink surface and the
    whole card opens the post in Instagram.                                  */
export function OnInstagram({ wrap }: { wrap: number }) {
  const shown = pickGrams(INSTAGRAM_FEED)
  const [atEnd, setAtEnd] = useState(false)
  const card = Math.round(wrap * 0.78)
  if (!shown.length) return null
  return (
    <View style={{ paddingBottom: 64 }}>
      <LiveHead title="Kolkata on Instagram" source="Posts and reels from around the city, picked by hand." />
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={card + 24}
          onScroll={(e) => {
            const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent
            setAtEnd(contentOffset.x + layoutMeasurement.width >= contentSize.width - 8)
          }}
          scrollEventThrottle={64}
          contentContainerStyle={{ gap: 24, paddingBottom: 16 }}
        >
          {shown.map((post) => (
            <Pressable key={post.code} accessibilityRole="link" onPress={() => Linking.openURL(post.url)} style={[s.card, { width: card }]}>
              {({ pressed }) => (
                <>
                  <View style={s.tile} />
                  {post.title ? <T noBn numberOfLines={2} style={s.title}>{post.title}</T> : null}
                  <T variant="meta" color={pressed ? colors.taxi : colors.ash}>{post.reel ? 'Reel on Instagram' : 'Post on Instagram'}</T>
                </>
              )}
            </Pressable>
          ))}
        </ScrollView>
        {/* .gramRow's mask: the last 16% fades into the page, lifted at the row's end */}
        {shown.length > 3 && !atEnd ? (
          <LinearGradient
            pointerEvents="none"
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            colors={['rgba(11,14,15,0)', 'rgba(11,14,15,0.8)']}
            style={s.fade}
          />
        ) : null}
      </View>
    </View>
  )
}

/* a card is 78% of the page's wrap, as .videos on a phone */
const s = StyleSheet.create({
  card: { gap: 4 },
  tile: { aspectRatio: 4 / 5, marginBottom: 12, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.ink, ...shadow.card },
  title: { fontFamily: fonts.display, color: colors.white, fontSize: 18, lineHeight: 23.4, letterSpacing: -0.18 },
  fade: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '16%' },
})
