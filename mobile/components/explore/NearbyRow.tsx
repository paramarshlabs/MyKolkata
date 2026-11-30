import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { colors, edge, fonts } from '../../lib/theme'
import { Btn } from '../kit/controls'
import { CityIcon } from '../kit/Icon'
import { T } from '../kit/T'
import { exploreRequest, shortAddress, useLivePlaces, type Category, type LivePlace } from './places'
import { CardSkeleton, PlaceCard } from './ui'

export const NEARBY_RADIUS_KM = 3
const ROW_SIZE = 10

export type Origin = { lat: number; lng: number; source: 'default' | 'user' }

export function placeSub(place: LivePlace, origin: Origin) {
  if (origin.source === 'user' && place.distance) return `${place.distance} away, ${place.area}`
  return place.area
}

/* a .mk-row at phone width: 78% cards that snap, bleeding to the screen edge */
export function useRowCard() {
  const { width } = useWindowDimensions()
  const card = Math.round((width - 2 * edge) * 0.78)
  return { card, snap: card + 24 }
}

/* one row per kind of place, closest first — each a live list, not a pick */
export function NearbyRow({ category, origin, first, onSeeAll, onOpen }: {
  category: Category; origin: Origin; first?: boolean
  onSeeAll: () => void; onOpen: (place: LivePlace) => void
}) {
  const url = exploreRequest({ category: category.name, origin, radiusKm: NEARBY_RADIUS_KM, limit: ROW_SIZE })
  const { places, status, retry } = useLivePlaces(url)
  const { card, snap } = useRowCard()

  return (
    <View style={[s.section, !first && s.divided]}>
      <View style={s.head}>
        <View style={s.title}>
          <CityIcon name={category.icon} size={26} color={colors.white} />
          <T style={s.titleText}>{category.name}</T>
        </View>
        <Btn kind="text" label="See all" onPress={onSeeAll} />
      </View>
      {status === 'loading' || status === 'idle' ? (
        <ScrollView horizontal scrollEnabled={false} style={s.rowScroll} showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
          {[0, 1].map((i) => <CardSkeleton key={i} style={{ width: card }} />)}
        </ScrollView>
      ) : status === 'error' ? (
        <View style={s.note}>
          <T variant="note">{`${category.name} didn't load.`}</T>
          <Btn kind="text" label="Try again" onPress={retry} />
        </View>
      ) : places.length ? (
        <ScrollView
          horizontal
          style={s.rowScroll}
          showsHorizontalScrollIndicator={false}
          snapToInterval={snap}
          decelerationRate="fast"
          contentContainerStyle={s.row}
        >
          {places.map((place) => (
            <PlaceCard
              key={place.id}
              style={{ width: card }}
              image={place.image}
              icon={place.icon}
              fallbackLabel={place.category}
              title={place.name}
              sub={placeSub(place, origin)}
              desc={shortAddress(place)}
              onPress={() => onOpen(place)}
            />
          ))}
        </ScrollView>
      ) : (
        <T variant="caption" style={{ marginTop: 16 }}>{`No ${category.name.toLowerCase()} mapped within ${NEARBY_RADIUS_KM} km yet.`}</T>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  section: { paddingTop: 40 },
  divided: { marginTop: 24, borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.08)' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 },
  titleText: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26.4, letterSpacing: -0.22, color: colors.white },
  rowScroll: { marginHorizontal: -edge, marginTop: 32 },
  row: { gap: 24, paddingHorizontal: edge, paddingTop: 8, paddingBottom: 16 },
  note: { marginTop: 16, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
})
