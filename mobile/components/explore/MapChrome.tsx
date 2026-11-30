import { Image } from 'expo-image'
import { useState, type ReactNode } from 'react'
import { FlatList, Linking, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native'
import { useT } from '../../lib/i18n'
import { colors, fonts, radius, shadow } from '../../lib/theme'
import { Btn } from '../kit/controls'
import { CardFallbackGround } from '../kit/Ground'
import { CityIcon, UiIcon, type UiIconName } from '../kit/Icon'
import { T } from '../kit/T'
import { CATEGORY_MARKERS, exploreCategories, type LivePlace } from './places'
import { Glass, LineSearch, SmallChip, type InputRef } from './ui'

/*
 * What floats over the live map (styles/NearYou.module.css at phone width):
 * the slim glass deck, the filters under it, the legend pill, the rail of
 * what's on the map, and the sheet for one place.
 */

export type NearOrigin = { lat: number; lng: number; label: string; source: 'default' | 'user' | 'map' | 'area' | 'place'; radiusKm: number }

export const nearCategories = ['All', ...exploreCategories.map((c) => c.name)]

/* distance is only worth saying when it is measured from somewhere meaningful */
export function distanceText(place: LivePlace, origin: NearOrigin) {
  if (!place.distance) return null
  if (origin.source === 'user') return `${place.distance} away`
  if (origin.source === 'area' || origin.source === 'place') return `${place.distance} from ${origin.label}`
  return null
}

/* the photo, or the category's line icon on the fallback ground */
export function PlaceVisual({ place }: { place: LivePlace }) {
  const [failed, setFailed] = useState(false)
  if (place.hasRealImage && place.image && !failed) {
    return <Image source={{ uri: place.image }} style={StyleSheet.absoluteFill as StyleProp<ImageStyle>} contentFit="cover" transition={200} onError={() => setFailed(true)} accessibilityLabel={`${place.name} venue photo`} />
  }
  return (
    <View style={[StyleSheet.absoluteFill, s.visualFallback]}>
      <CardFallbackGround />
      <CityIcon name={place.icon || 'victoria'} size={36} color={colors.pearl} />
      <T variant="meta" numberOfLines={1}>{place.category}</T>
    </View>
  )
}

/* ------------------------------------------------------------ the deck -- */
function DeckIcon({ icon, label, onPress, on, disabled, badge }: { icon: UiIconName; label: string; onPress: () => void; on?: boolean; disabled?: boolean; badge?: number }) {
  const t = useT()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(label)}
      accessibilityState={{ selected: !!on, disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.deckIcon, pressed && { backgroundColor: 'rgba(242,241,237,0.08)' }, disabled && { opacity: 0.6 }]}
    >
      <UiIcon name={icon} size={18} color={on ? colors.taxi : colors.pearl} />
      {badge ? <View style={s.deckBadge}><T noBn style={s.badgeText}>{String(badge)}</T></View> : null}
    </Pressable>
  )
}

/* on the map the deck is one slim pill: back, search, and three quiet icons */
export function MapDeck({ query, onQuery, onClear, inputRef, onBack, filtersOpen, onToggleFilters, filterCount, onList, onLocate, locating, locationKnown }: {
  query: string; onQuery: (q: string) => void; onClear: () => void; inputRef?: InputRef; onBack: () => void
  filtersOpen: boolean; onToggleFilters: () => void; filterCount: number; onList?: () => void
  onLocate: () => void; locating: boolean; locationKnown: boolean
}) {
  return (
    <Glass round={999} style={s.deck}>
      <DeckIcon icon="back" label={locationKnown ? 'Back to Explore from Near you' : 'Back to Explore from Kolkata map'} onPress={onBack} />
      <LineSearch
        value={query}
        onChangeText={onQuery}
        onClear={onClear}
        inputRef={inputRef}
        placeholder="Search Kolkata"
        iconSize={16}
        fontSize={16}
        minHeight={38}
        bare
        style={{ flex: 1, paddingLeft: 8, paddingRight: 4, gap: 8 }}
      />
      <DeckIcon icon="filter" label="Filters" onPress={onToggleFilters} on={filtersOpen} badge={filterCount} />
      {onList ? <DeckIcon icon="list" label="Show places as a list" onPress={onList} /> : null}
      <DeckIcon
        icon="locate"
        label={locating ? 'Finding your location' : locationKnown ? 'Show places near you again' : 'Use my location'}
        onPress={onLocate}
        on={locationKnown}
        disabled={locating}
      />
    </Glass>
  )
}

/* ----------------------------------------------------------- filters -- */
export function FilterStack({ category, onCategory, area, areas, onArea, resultCount, filterCount, onClearFilters, onClose, inline, maxHeight }: {
  category: string; onCategory: (c: string) => void; area: string; areas: string[]; onArea: (a: string) => void
  resultCount: number; filterCount: number; onClearFilters: () => void; onClose: () => void; inline?: boolean; maxHeight?: number
}) {
  return (
    <Glass round={radius.lg} opaque={inline} style={[inline ? { marginTop: 12 } : { marginTop: 8 }, maxHeight ? { maxHeight } : null]}>
      <ScrollView contentContainerStyle={s.filterBody} nestedScrollEnabled keyboardShouldPersistTaps="handled">
        <View style={s.filterHeading}>
          <View style={{ flex: 1 }}>
            <T variant="meta">Refine the map</T>
            <T noBn style={s.filterTitle}>{`${resultCount} ${resultCount === 1 ? 'place' : 'places'} showing`}</T>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close filters" onPress={onClose} style={s.closeBare} hitSlop={6}>
            <UiIcon name="close" size={20} color={colors.pearl} />
          </Pressable>
        </View>
        <View style={s.filterGroup}>
          <T variant="meta">What</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips} nestedScrollEnabled>
            {nearCategories.map((item) => <SmallChip key={item} label={item} active={category === item} onPress={() => onCategory(item)} />)}
          </ScrollView>
        </View>
        {areas.length > 1 ? (
          <View style={s.filterGroup}>
            <T variant="meta">Where, among these results</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips} nestedScrollEnabled>
              {areas.map((item) => <SmallChip key={item} noBn={item !== 'All areas'} label={item} active={area === item} onPress={() => onArea(item)} />)}
            </ScrollView>
          </View>
        ) : null}
        {filterCount > 0 ? <Btn kind="text" label="Clear all filters" onPress={onClearFilters} /> : null}
      </ScrollView>
    </Glass>
  )
}

/* ------------------------------------------------------------ legend -- */
/* the map's key — the same letters and surfaces the pins wear; a row filters */
export function MapLegend({ open, onToggle, category, onCategory, style }: { open: boolean; onToggle: () => void; category: string; onCategory: (c: string) => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.legend, style]} pointerEvents="box-none">
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Glass round={999} intensity={24} style={[s.legendToggle, open && { borderColor: 'rgba(242,241,237,0.34)' }]}>
          <View style={s.legendDots}>
            <View style={[s.legendDot, { backgroundColor: CATEGORY_MARKERS.food.color }]} />
            <View style={[s.legendDot, { backgroundColor: CATEGORY_MARKERS.places.color, marginLeft: -4 }]} />
          </View>
          <T style={s.legendLabel}>{category === 'All' ? 'Legend' : category}</T>
        </Glass>
      </Pressable>
      {open ? (
        <Glass round={radius.md} intensity={24} style={s.legendPanel}>
          <LegendRow label="All places" on={category === 'All'} onPress={() => onCategory('All')} />
          {exploreCategories.map(({ slug, name }) => {
            const marker = CATEGORY_MARKERS[slug] ?? CATEGORY_MARKERS.places
            return <LegendRow key={slug} label={name} letter={marker.label} color={marker.color} on={category === name} onPress={() => onCategory(category === name ? 'All' : name)} />
          })}
          <View style={s.legendNote}><T style={{ fontSize: 12, lineHeight: 17, color: colors.ash }}>Round photos are the place itself.</T></View>
        </Glass>
      ) : null}
    </View>
  )
}

function LegendRow({ label, letter, color, on, onPress }: { label: string; letter?: string; color?: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={({ pressed }) => [s.legendRow, on ? { backgroundColor: 'rgba(242,241,237,0.1)' } : pressed && { backgroundColor: 'rgba(242,241,237,0.06)' }]}
    >
      <View style={[s.swatch, color ? { backgroundColor: color } : null]}>
        <T noBn style={letter ? s.swatchLetter : { fontSize: 18, lineHeight: 20, color: colors.pearl }}>{letter ?? '•'}</T>
      </View>
      <T style={{ flex: 1, fontSize: 14, color: on ? colors.white : colors.pearl }}>{label}</T>
      {on ? <View style={s.legendOn} /> : null}
    </Pressable>
  )
}

/* -------------------------------------------------------------- rail -- */
/* what's on the map, as a row you can scroll — tap one to find it */
export function ResultsRail({ places, origin, stale, onSelect, style }: { places: LivePlace[]; origin: NearOrigin; stale: boolean; onSelect: (id: string) => void; style?: StyleProp<ViewStyle> }) {
  /* the web's minmax(200px, 78%) resolves to its floor in the rail's scroller */
  const item = 200
  return (
    <FlatList
      horizontal
      data={places}
      keyExtractor={(p) => p.id}
      style={[{ opacity: stale ? 0.55 : 1, flexGrow: 0 }, style]}
      contentContainerStyle={{ padding: 4, gap: 8 }}
      showsHorizontalScrollIndicator={false}
      snapToInterval={item + 8}
      decelerationRate="fast"
      keyboardShouldPersistTaps="handled"
      renderItem={({ item: place }) => {
        const distance = distanceText(place, origin)
        return (
          <Pressable onPress={() => onSelect(place.id)} accessibilityRole="button" style={{ width: item }}>
            {({ pressed }) => (
              <Glass round={radius.md} intensity={20} style={[s.railItem, pressed && { backgroundColor: colors.ink }]}>
                <View style={s.railIcon}><CityIcon name={place.icon || 'victoria'} size={22} color={colors.pearl} /></View>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <T noBn numberOfLines={1} style={s.railTitle}>{place.name}</T>
                  <T noBn numberOfLines={1} style={[s.railMeta, pressed && { color: colors.taxi }]}>
                    {[place.category, distance ? place.distance : place.area].filter(Boolean).join(' · ')}
                  </T>
                </View>
              </Glass>
            )}
          </Pressable>
        )
      }}
    />
  )
}

/* ------------------------------------------------------------- sheet -- */
function safeUrl(value?: string | null) {
  try {
    const url = new URL(String(value))
    return ['http:', 'https:'].includes(url.protocol) ? url.toString() : null
  } catch {
    return null
  }
}

export function PlaceDetails({ place, origin, onClose, onExploreAround, enrichment, maxHeight, style }: {
  place: LivePlace; origin: NearOrigin; onClose: () => void; onExploreAround: (p: LivePlace) => void
  enrichment: 'idle' | 'loading' | 'success' | 'unavailable'; maxHeight: number; style?: StyleProp<ViewStyle>
}) {
  const { width } = useWindowDimensions()
  const [hoursOpen, setHoursOpen] = useState(false)
  const narrow = width <= 390
  const website = safeUrl(place.website)
  const imageSource = safeUrl(place.imageSourceUrl)
  const hours = Array.isArray(place.openingHours) ? place.openingHours.filter((l) => typeof l === 'string') : []
  const distance = distanceText(place, origin)
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.coordinates.lat},${place.coordinates.lng}`)}`

  return (
    <View style={[s.sheet, { maxHeight }, style]} accessibilityLabel={`${place.name} details`}>
      <ScrollView contentContainerStyle={{ flexDirection: 'row', minHeight: 180 }}>
        <View style={[s.sheetMedia, { width: narrow ? 88 : 108 }]}><PlaceVisual place={place} /></View>
        <View style={s.sheetBody}>
          <View style={s.sheetMeta}>
            <T style={s.metaText}>{place.category}</T>
            {place.rating ? <T noBn style={s.metaText}>{`Rated ${place.rating}${place.ratingCount ? ` by ${place.ratingCount}` : ''}`}</T> : null}
            {distance
              ? <T noBn style={[s.metaText, { color: colors.taxi }]}>{distance}</T>
              : place.area && place.area !== 'Kolkata' ? <T noBn style={s.metaText}>{place.area}</T> : null}
          </View>
          <T noBn style={s.sheetTitle}>{place.name}</T>
          {!narrow ? <T noBn style={s.sheetAddress}>{place.address}</T> : null}
          {enrichment === 'loading' ? <T style={s.enrich}>Checking hours and contact details…</T> : null}
          {hours.length ? (
            <View style={{ marginTop: 12 }}>
              <Pressable onPress={() => setHoursOpen((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: hoursOpen }}>
                <T style={{ fontSize: 13, color: colors.pearl }}>{`${hoursOpen ? '▾' : '▸'} `}<T style={{ fontSize: 13, color: colors.pearl }}>Opening hours</T></T>
              </Pressable>
              {hoursOpen ? <View style={{ marginTop: 8, gap: 2 }}>{hours.map((line) => <T noBn key={line} style={{ fontSize: 13, color: colors.ash }}>{line}</T>)}</View> : null}
            </View>
          ) : null}
          {place.phone || website ? (
            <View style={s.contact}>
              {place.phone ? <Btn kind="secondary" small label="Call" onPress={() => Linking.openURL(`tel:${String(place.phone).replace(/[^+\d]/g, '')}`)} /> : null}
              {website ? <Btn kind="secondary" small label="Website" onPress={() => Linking.openURL(website)} /> : null}
            </View>
          ) : null}
          {place.imageAttribution ? (
            <T style={s.credit} onPress={imageSource ? () => Linking.openURL(imageSource) : undefined}>
              {'Photo by '}<T noBn style={[s.credit, imageSource && { textDecorationLine: 'underline' }]}>{place.imageAttribution}</T>{place.imageLicense ? `, ${place.imageLicense}` : ''}
            </T>
          ) : null}
          <View style={s.sheetFooter}>
            <Btn kind="text" label="What's nearby" onPress={() => onExploreAround(place)} />
            <Btn kind="text" label="Directions" onPress={() => Linking.openURL(maps)} />
          </View>
        </View>
      </ScrollView>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={`Close ${place.name} details`} style={s.closeDetails}>
        <UiIcon name="close" size={20} color={colors.pearl} />
      </Pressable>
    </View>
  )
}

/* a short notice over the map (location, data) */
export function MapNotice({ children, action, style }: { children: string; action?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.notice, style]}>
      <T style={{ flex: 1, fontSize: 14, lineHeight: 21, color: colors.pearl }}>{children}</T>
      {action}
    </View>
  )
}

const s = StyleSheet.create({
  visualFallback: { alignItems: 'flex-start', justifyContent: 'flex-end', gap: 8, padding: 16 },
  deck: { minHeight: 44, paddingVertical: 2, paddingLeft: 2, paddingRight: 4, flexDirection: 'row', alignItems: 'center' },
  deckIcon: { width: 38, height: 38, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  deckBadge: { position: 'absolute', top: 2, right: 0, minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 999, backgroundColor: colors.taxi, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 10, lineHeight: 12, color: colors.obsidian },
  filterBody: { padding: 24, gap: 16 },
  filterHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 },
  filterTitle: { marginTop: 2, fontFamily: fonts.display, fontSize: 22, lineHeight: 26.4, letterSpacing: -0.22, color: colors.white },
  closeBare: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginTop: -8, marginRight: -8 },
  filterGroup: { gap: 8, minWidth: 0 },
  chips: { gap: 8, paddingHorizontal: 2, paddingTop: 2, paddingBottom: 8 },
  legend: { position: 'absolute', right: 12, alignItems: 'flex-end', gap: 8, zIndex: 35 },
  legendToggle: { minHeight: 36, paddingLeft: 10, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDots: { flexDirection: 'row' },
  legendDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: colors.pearl },
  legendLabel: { fontSize: 13, letterSpacing: 0.26, color: colors.pearl },
  legendPanel: { width: 200, padding: 6, gap: 2 },
  legendRow: { minHeight: 40, paddingLeft: 6, paddingRight: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radius.sm },
  swatch: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: colors.pearl, alignItems: 'center', justifyContent: 'center' },
  swatchLetter: { fontFamily: fonts.display, fontSize: 12, lineHeight: 14, color: colors.pearl },
  legendOn: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.taxi },
  legendNote: { marginTop: 4, marginHorizontal: 6, marginBottom: 2, paddingTop: 6, borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.08)' },
  railItem: { minHeight: 64, paddingVertical: 10, paddingLeft: 10, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  railIcon: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.slate, alignItems: 'center', justifyContent: 'center' },
  railTitle: { fontFamily: fonts.display, fontSize: 16, lineHeight: 20, color: colors.white },
  railMeta: { fontSize: 12, lineHeight: 16, letterSpacing: 0.24, color: colors.ash },
  sheet: {
    position: 'absolute', left: 12, right: 12, zIndex: 45, overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(242,241,237,0.1)', borderRadius: radius.lg, backgroundColor: colors.ink, ...shadow.panel,
  },
  sheetMedia: { position: 'relative', minHeight: 180, backgroundColor: colors.slate },
  sheetBody: { flex: 1, minWidth: 0, padding: 16 },
  sheetMeta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 2, paddingRight: 40 },
  metaText: { fontSize: 13, lineHeight: 18, letterSpacing: 0.26, color: colors.ash },
  sheetTitle: { marginTop: 8, fontFamily: fonts.display, fontSize: 24, lineHeight: 27.6, letterSpacing: -0.24, color: colors.white },
  sheetAddress: { marginTop: 8, fontSize: 14, lineHeight: 21, color: colors.ash },
  enrich: { marginTop: 8, fontSize: 13, lineHeight: 18, color: colors.ash },
  contact: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  credit: { marginTop: 12, fontSize: 12, lineHeight: 17, color: colors.ash },
  sheetFooter: { marginTop: 12, paddingTop: 8, flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.08)' },
  closeDetails: {
    position: 'absolute', top: 8, right: 8, width: 40, height: 40, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.ink,
  },
  notice: {
    position: 'absolute', left: 12, right: 12, zIndex: 32, flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 12, paddingHorizontal: 16, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(242,241,237,0.13)',
    backgroundColor: colors.ink, ...shadow.card,
  },
})
