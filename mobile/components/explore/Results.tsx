import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useT } from '../../lib/i18n'
import { colors, fonts, radius, shadow } from '../../lib/theme'
import { AlponaLoader, Sprig } from '../kit/brand'
import { Btn } from '../kit/controls'
import { CityIcon, UiIcon } from '../kit/Icon'
import { T } from '../kit/T'
import { distanceText, PlaceVisual, type NearOrigin } from './MapChrome'
import type { LivePlace } from './places'
import { Glass, LineSearch, SkelLine, type InputRef } from './ui'

/*
 * Near you as a grid or a list (NearYouClient.tsx's results mode at phone
 * width): back to Explore, the band head, the boxed control deck, then the
 * places as cards.
 */

export type View_ = 'map' | 'grid' | 'list'

export function ResultsHeader({ eyebrow, title, onBack }: { eyebrow: string; title: string; onBack: () => void }) {
  return (
    <View style={{ paddingBottom: 32 }}>
      <Pressable onPress={onBack} accessibilityRole="link" style={({ pressed }) => [s.back, pressed && { opacity: 0.8 }]}>
        <UiIcon name="back" size={18} color={colors.ash} />
        <T style={{ fontSize: 16, letterSpacing: 0.16, color: colors.ash }}>Explore</T>
      </Pressable>
      <View style={s.bandHead}>
        <Sprig size={46} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="caption">{eyebrow}</T>
          <T variant="h1" noBn={title.startsWith('“')}>{title}</T>
        </View>
      </View>
    </View>
  )
}

/* the boxed deck: search + locate, Filters, then the view switch (icons only on a phone) */
export function ResultsDeck({ query, onQuery, onClear, inputRef, filtersOpen, onToggleFilters, filterCount, view, views, onView, onLocate, locating, locationKnown }: {
  query: string; onQuery: (q: string) => void; onClear: () => void; inputRef?: InputRef
  filtersOpen: boolean; onToggleFilters: () => void; filterCount: number
  view: View_; views: View_[]; onView: (v: View_) => void
  onLocate: () => void; locating: boolean; locationKnown: boolean
}) {
  const t = useT()
  return (
    <Glass round={16} opaque style={s.deck}>
      <View style={s.deckTop}>
        <LineSearch value={query} onChangeText={onQuery} onClear={onClear} inputRef={inputRef} placeholder="Search a café, a dish, a para" fontSize={16} minHeight={44} style={{ flex: 1 }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(locating ? 'Finding your location' : locationKnown ? 'Show places near you again' : 'Use my location')}
          accessibilityState={{ selected: locationKnown }}
          disabled={locating}
          onPress={onLocate}
          style={({ pressed }) => [s.locate, pressed && { borderColor: 'rgba(242,241,237,0.4)' }, locating && { opacity: 0.6 }]}
        >
          <UiIcon name="locate" size={20} color={colors.pearl} />
        </Pressable>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: filtersOpen }}
        onPress={onToggleFilters}
        style={({ pressed }) => [s.filterBtn, pressed && { borderColor: 'rgba(242,241,237,0.45)', backgroundColor: 'rgba(242,241,237,0.04)' }]}
      >
        <UiIcon name="filter" size={18} color={colors.pearl} />
        <T style={{ fontSize: 15, letterSpacing: 0.15, color: colors.pearl }}>Filters</T>
        {filterCount > 0 ? <View style={s.count}><T noBn style={{ fontSize: 12, lineHeight: 14, color: colors.obsidian }}>{String(filterCount)}</T></View> : null}
      </Pressable>
      <View style={s.seg} accessibilityRole="radiogroup" accessibilityLabel={t('Choose results view')}>
        {views.map((id) => {
          const on = view === id
          const fg = on ? colors.obsidian : colors.ash
          return (
            <Pressable key={id} accessibilityRole="button" accessibilityLabel={t(id === 'map' ? 'Map' : id === 'grid' ? 'Grid' : 'List')} accessibilityState={{ selected: on }} onPress={() => onView(id)} style={[s.segBtn, on && { backgroundColor: colors.pearl }]}>
              {id === 'map' ? <CityIcon name="howrah" size={18} color={fg} /> : <UiIcon name={id === 'grid' ? 'grid' : 'list'} size={16} color={fg} />}
            </Pressable>
          )
        })}
      </View>
    </Glass>
  )
}

/* NearYou.module.css .placeCard / .placeCardList */
export function ResultCard({ place, layout, origin, onShowMap, onExploreAround }: {
  place: LivePlace; layout: 'grid' | 'list'; origin: NearOrigin; onShowMap?: (id: string) => void; onExploreAround: (p: LivePlace) => void
}) {
  const distance = distanceText(place, origin)
  const list = layout === 'list'
  return (
    <View style={list ? s.listCard : null}>
      <View style={[s.media, list && s.mediaList]}>
        <View style={[StyleSheet.absoluteFill, { borderRadius: list ? radius.sm : radius.card, overflow: 'hidden' }]}><PlaceVisual place={place} /></View>
      </View>
      <View style={list ? s.listBody : { paddingTop: 16 }}>
        <View style={s.cardHead}>
          <View style={{ marginTop: 2 }}><Sprig size={22} /></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <T noBn style={s.cardTitle}>{place.name}</T>
            <T style={s.cardSub}>{`${place.category}${place.rating ? `, rated ${place.rating}` : ''}`}</T>
          </View>
        </View>
        <T noBn style={s.cardAddress}>{place.address}</T>
        {place.description && !list ? <T noBn numberOfLines={3} style={s.cardDesc}>{place.description}</T> : null}
        <View style={s.cardFooter}>
          {distance ? <T noBn style={s.distance}>{distance}</T> : null}
          <View style={s.cardActions}>
            <Btn kind="text" label="What's nearby" onPress={() => onExploreAround(place)} />
            {onShowMap ? <Btn kind="text" label="Show on map" onPress={() => onShowMap(place.id)} /> : null}
          </View>
        </View>
      </View>
    </View>
  )
}

export function ResultsSkeleton({ layout }: { layout: 'grid' | 'list' }) {
  const count = layout === 'grid' ? 6 : 4
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Loading Kolkata places">
      <AlponaLoader label="Loading Kolkata places" style={{ marginBottom: 24 }} />
      <View style={{ gap: layout === 'grid' ? 48 : 16 }}>
        {Array.from({ length: count }, (_, i) => (
          <View key={i} style={layout === 'list' ? { flexDirection: 'row', alignItems: 'center', gap: 16 } : { gap: 16 }}>
            <View style={[{ aspectRatio: 16 / 10, borderRadius: radius.card, backgroundColor: colors.ink }, layout === 'list' && { width: 112 }]} />
            <View style={{ gap: 12, flex: layout === 'list' ? 1 : undefined }}>
              <SkelLine width="62%" height={18} />
              <SkelLine width="40%" />
              <SkelLine width="84%" />
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}

/* a page of more */
export function useResultPaging(key: string, size: number) {
  const [paging, setPaging] = useState({ key: '', count: size })
  const count = paging.key === key ? paging.count : size
  return { count, more: () => setPaging({ key, count: count + size }) }
}

const s = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', minHeight: 44, marginBottom: 16 },
  bandHead: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  deck: { padding: 8, gap: 8 },
  deckTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  locate: {
    width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm,
    borderWidth: 1, borderColor: colors.line, backgroundColor: 'rgba(13,16,18,0.4)',
  },
  filterBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, paddingHorizontal: 16,
    borderRadius: radius.sm, borderWidth: 1, borderColor: colors.lineStrong,
  },
  count: { minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 999, backgroundColor: colors.taxi, alignItems: 'center', justifyContent: 'center' },
  seg: { flexDirection: 'row', gap: 2, padding: 3, borderWidth: 1, borderColor: colors.lineSoft, borderRadius: radius.sm, backgroundColor: 'rgba(13,16,18,0.4)' },
  segBtn: { minHeight: 38, paddingHorizontal: 14, minWidth: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 6 },
  media: { aspectRatio: 16 / 10, borderRadius: radius.card, backgroundColor: colors.ink, ...shadow.card },
  mediaList: { width: 112, borderRadius: radius.sm, shadowOpacity: 0, elevation: 0 },
  listCard: {
    flexDirection: 'row', alignItems: 'center', gap: 16, padding: 12,
    borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)', borderRadius: radius.md, backgroundColor: colors.ink,
  },
  listBody: { flex: 1, minWidth: 0, paddingVertical: 8, paddingRight: 8 },
  cardHead: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  cardTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26.4, letterSpacing: -0.22, color: colors.white },
  cardSub: { marginTop: 2, fontSize: 13, lineHeight: 21, letterSpacing: 0.26, color: colors.ash },
  cardAddress: { marginTop: 12, fontSize: 14, lineHeight: 21, color: colors.ash },
  cardDesc: { marginTop: 8, fontSize: 15, lineHeight: 23, color: colors.pearl },
  cardFooter: { marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  cardActions: { flex: 1, minWidth: 0, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', columnGap: 24 },
  distance: { fontSize: 13, letterSpacing: 0.26, color: colors.taxi },
})
