import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Btn } from '../kit/controls'
import { CityIcon } from '../kit/Icon'
import { T } from '../kit/T'
import { colors, fonts, radius, shadow } from '../../lib/theme'
import { SectionHead } from './Heads'
import { mediaUrl } from './when'

export type Stall = {
  id: string
  _id?: string
  title: string
  location?: string | null
  price?: string | null
  image?: string | null
  link?: string | null
}

const HEAD = { title: 'Marketplace', lede: 'Sarees, sweets and small-batch things, and where to find them.' }

function StallCard({ stall, width }: { stall: Stall; width: number }) {
  const image = mediaUrl(stall.image)
  return (
    <Pressable
      accessibilityRole={stall.link ? 'link' : undefined}
      disabled={!stall.link}
      onPress={() => stall.link && Linking.openURL(stall.link)}
      style={[s.stall, { width }]}
    >
      {({ pressed }) => (
        <>
          <View style={[s.media, pressed && { transform: [{ translateY: -4 }] }]}>
            {image ? <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : <CityIcon name="signboard" size={36} color={colors.ash} />}
          </View>
          <T noBn style={s.title}>{stall.title}</T>
          {stall.location ? <T variant="meta" noBn color={pressed ? colors.taxi : colors.ash}>{stall.location}</T> : null}
          {stall.price ? <T noBn style={s.price}>{stall.price}</T> : null}
        </>
      )}
    </Pressable>
  )
}

/*  The marketplace as a shelf of stalls that scrolls sideways, ending in a
    way to the markets on the map. A phone has no arrows (the web hides them
    under 900px); the shelf is swiped.                                       */
export function MarketShelf({ stalls, wrap, failed, onRetry }: { stalls: Stall[] | null; wrap: number; failed?: boolean; onRetry?: () => void }) {
  const router = useRouter()
  if (failed) {
    return (
      <View style={s.panel} accessibilityRole="alert">
        <T variant="h3">The market didn&apos;t load.</T>
        {/* the web says to refresh the page; here the refresh is a button */}
        <T variant="body">The connection to our listings dropped.</T>
        <Btn kind="secondary" small label="Try again" onPress={onRetry} />
      </View>
    )
  }
  const width = Math.round(wrap * 0.62)
  return (
    <View style={{ paddingBottom: 64 }}>
      <SectionHead {...HEAD} />
      {!stalls ? null : stalls.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={width + 24}
          style={{ marginTop: 48 }}
          contentContainerStyle={{ gap: 24, paddingTop: 8, paddingBottom: 16 }}
        >
          {stalls.map((stall) => <StallCard key={stall._id || stall.id} stall={stall} width={width} />)}
          <Pressable accessibilityRole="link" onPress={() => router.navigate('/near-you')} style={[s.stall, { width }]}>
            {({ pressed }) => (
              <>
                {/* the last stall is a way out, not a product: an open frame, not a photograph */}
                <View style={[s.more, pressed && { borderColor: 'rgba(242,241,237,0.5)' }]}>
                  <CityIcon name="signboard" size={44} color={colors.pearl} />
                </View>
                <T style={s.title}>Every market on the map</T>
                <T variant="meta" color={pressed ? colors.taxi : colors.ash}>New Market, Gariahat, Hatibagan and the lanes between</T>
              </>
            )}
          </Pressable>
        </ScrollView>
      ) : (
        <T variant="caption" style={{ marginTop: 32 }}>Nothing listed yet. The stalls open soon.</T>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  stall: { gap: 2 },
  media: {
    aspectRatio: 4 / 5, borderRadius: radius.md, marginBottom: 16, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.slate, ...shadow.card,
  },
  title: { fontFamily: fonts.display, color: colors.white, fontSize: 20, lineHeight: 25, letterSpacing: -0.2 },
  price: { marginTop: 4, fontSize: 15, lineHeight: 22, letterSpacing: 0, color: colors.pearl, fontVariant: ['tabular-nums'] },
  more: {
    aspectRatio: 4 / 5, marginBottom: 16, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(242,241,237,0.24)', backgroundColor: 'rgba(19,42,46,0.25)',
  },
  panel: { marginBottom: 64, padding: 24, gap: 12, borderRadius: radius.lg, backgroundColor: colors.ink, borderWidth: 1, borderColor: colors.lineSoft },
})
