import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, edge } from '../../lib/theme'
import { Sprig } from '../kit/brand'
import { Btn } from '../kit/controls'
import { T } from '../kit/T'
import { NAV_HEIGHT } from '../shell/FloatingTop'
import { LineSearch } from './ui'

/*
 * The Explore banner (.mk-banner at phone width): blue-hour Kolkata after rain,
 * the copy anchored bottom-left over a left + bottom scrim, then the search
 * line and the one crimson button. The hero chips hide below 900px on the web.
 */
export function ExploreHero({ query, onQuery, onClear, onOpenMap }: { query: string; onQuery: (q: string) => void; onClear: () => void; onOpenMap: () => void }) {
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  return (
    <View style={[s.banner, { minHeight: Math.min(760, width * 1.25) }]}>
      <Image
        source={require('./explore-hero.webp')}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition={{ left: '56%', top: '58%' }}
        accessibilityLabel="Kolkata at blue hour after rain, a yellow taxi on the wet street and the Howrah Bridge lit up beyond"
      />
      {/* .mk-banner-scrim: never an even darkening — from the left, from the bottom, a monsoon tint */}
      <LinearGradient style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        colors={['rgba(10,13,14,0.93)', 'rgba(10,13,14,0.54)', 'rgba(10,13,14,0)']} locations={[0, 0.46, 0.78]} />
      <LinearGradient style={StyleSheet.absoluteFill} start={{ x: 0, y: 1 }} end={{ x: 0, y: 0 }}
        colors={['rgba(10,13,14,0.94)', 'rgba(38,10,14,0.28)', 'rgba(38,10,14,0)']} locations={[0, 0.32, 0.56]} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(19,42,46,0.26)' }]} />

      <View style={[s.content, { paddingTop: insets.top + NAV_HEIGHT + 48 }]}>
        <Sprig size={38} />
        <T variant="display" style={{ marginTop: 8, lineHeight: 36 }}>Find your next Kolkata plan.</T>
        <T style={s.lede}>Good food, quiet corners and stories worth leaving home for.</T>
        <View style={s.actions}>
          <LineSearch
            value={query}
            onChangeText={onQuery}
            onClear={onClear}
            placeholder="Search a café, a para, or paste an Insta link"
            numberOfLines={1}
          />
          <Btn label="Open the live map" arrow block onPress={onOpenMap} />
        </View>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  banner: { position: 'relative', overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: colors.ink },
  content: { paddingHorizontal: edge, paddingBottom: 40 },
  lede: { fontSize: 16, lineHeight: 25.6, color: colors.pearl, marginTop: 16 },
  actions: { marginTop: 32, gap: 24 },
})
