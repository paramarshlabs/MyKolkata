import { useRouter } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { CityIcon } from '../../components/kit/Icon'
import { AlponaLoader } from '../../components/kit/brand'
import { Btn } from '../../components/kit/controls'
import { T } from '../../components/kit/T'
import { Page } from '../../components/shell/Page'
import { ExploreHero } from '../../components/explore/ExploreHero'
import { NEARBY_RADIUS_KM, NearbyRow, placeSub, type Origin } from '../../components/explore/NearbyRow'
import { KOLKATA, exploreCategories, exploreRequest, mapParams, shortAddress, useLivePlaces, type MapParams } from '../../components/explore/places'
import { CardSkeleton, EmptyPanel, Note, PlaceCard, SectionHead } from '../../components/explore/ui'
import { useLocation } from '../../components/explore/useLocation'
import { API_URL } from '../../lib/env'
import { colors, edge, radius } from '../../lib/theme'

/*
 * Explore (the web's /places, app/(main)/places/PlacesClient.tsx): the banner
 * with search and the live map, kinds of place, then live rows of what is
 * around — central Kolkata, or the visitor once they share where they are.
 * Every list is /api/explore/nearby (or /search with a query), as on the web.
 */

const RESULT_BATCH_SIZE = 8
const CENTRAL_KOLKATA: Origin = { ...KOLKATA, source: 'default' }
const rowCategories = ['cafes', 'food', 'culture', 'outdoors', 'shopping']
  .map((slug) => exploreCategories.find((c) => c.slug === slug)!)
const INSTAGRAM_POST = /https?:\/\/(?:www\.|m\.)?instagram\.com\/(?:[A-Za-z0-9._]+\/)?(p|reels?|tv)\/([A-Za-z0-9_-]{5,40})/

const originPhrase = (origin: Origin) => (origin.source === 'user' ? 'near you' : 'around central Kolkata')
/* links carry the visitor's position, so the map reopens the same list */
const originParam = (origin: Origin) => (origin.source === 'user' ? origin : undefined)

export default function Places() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [paging, setPaging] = useState({ url: '', count: RESULT_BATCH_SIZE })
  const [origin, setOrigin] = useState<Origin>(CENTRAL_KOLKATA)
  const location = useLocation()

  const typed = query.trim().length >= 2 ? query.trim().slice(0, 120) : ''
  useEffect(() => {
    if (typed === debounced) return undefined
    const timer = setTimeout(() => setDebounced(typed), typed ? 320 : 0)
    return () => clearTimeout(timer)
  }, [typed, debounced])

  const openMap = (params: MapParams) => router.navigate({ pathname: '/near-you', params })

  async function locate(quiet = false) {
    const here = await location.request({ quiet })
    if (here) setOrigin({ ...here, source: 'user' })
  }
  /* if the visitor already shares their location, open on what's near them */
  useEffect(() => { locate(true) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const isFiltering = Boolean(typed) || activeCategory !== 'All'
  const resultsUrl = debounced || activeCategory !== 'All'
    ? exploreRequest({ query: debounced, category: activeCategory, origin, radiusKm: NEARBY_RADIUS_KM, limit: debounced ? 40 : 48 })
    : null
  const results = useLivePlaces(resultsUrl)
  const visibleCount = paging.url === resultsUrl ? paging.count : RESULT_BATCH_SIZE
  const status = typed !== debounced ? 'loading' : results.status
  const items = status === 'success' ? results.places : []
  const visible = items.slice(0, visibleCount)
  const remaining = Math.max(0, items.length - visible.length)
  const areaAnchor = status === 'success' && debounced ? results.meta?.area : null
  const resultsTitle = status === 'loading'
    ? 'Finding Kolkata places'
    : debounced
      ? (items.length ? `Results for “${debounced}”` : `Nothing matches “${debounced}” yet`)
      : (items.length ? `${activeCategory} ${originPhrase(origin)}` : `No ${activeCategory.toLowerCase()} ${originPhrase(origin)} yet`)

  /* a pasted Instagram post goes to the place it's about — the web's /share does the reading */
  const changeQuery = (next: string) => {
    const post = next.match(INSTAGRAM_POST)
    if (post && API_URL) {
      const kind = post[1].startsWith('reel') ? 'reel' : post[1]
      Linking.openURL(`${API_URL}/share?url=${encodeURIComponent(`https://www.instagram.com/${kind}/${post[2]}/`)}`)
    }
    setQuery(next)
  }
  const clearSearch = () => { setQuery(''); setDebounced('') }
  const resetDiscovery = () => { clearSearch(); setActiveCategory('All') }

  const locationNote = useMemo(() => ({
    denied: 'Location access wasn’t available, so these are around central Kolkata.',
    timeout: 'Finding you took too long, so these are around central Kolkata. Try again.',
    unsupported: 'This phone can’t share its location, so these are around central Kolkata.',
    far: 'You’re outside Kolkata, so these are around the city centre.',
  } as Record<string, string>)[location.state], [location.state])

  return (
    <Page hero keyboardShouldPersistTaps="handled">
      <ExploreHero
        query={query}
        onQuery={changeQuery}
        onClear={clearSearch}
        onOpenMap={() => openMap(mapParams({ locate: true }))}
      />

      <View style={{ paddingHorizontal: edge }}>
        {!query.trim() ? (
          <View style={{ paddingTop: 48 }}>
            <SectionHead title="Explore by category" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.catScroll} contentContainerStyle={s.catRow}>
              {exploreCategories.map((category) => {
                const on = activeCategory === category.name
                return (
                  <Pressable
                    key={category.slug}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => setActiveCategory(on ? 'All' : category.name)}
                    style={({ pressed }) => [s.catBtn, on && { borderColor: colors.taxi }, pressed && !on && { borderColor: 'rgba(242,241,237,0.4)' }]}
                  >
                    <CityIcon name={category.icon} size={24} color={on ? colors.white : colors.ash} />
                    <T style={[s.catLabel, { color: on ? colors.white : colors.ash }]}>{category.name}</T>
                  </Pressable>
                )
              })}
            </ScrollView>
          </View>
        ) : null}

        {isFiltering ? (
          <View style={{ paddingTop: activeCategory !== 'All' && !query.trim() ? 48 : 40 }}>
            <SectionHead title={resultsTitle} action={<Btn kind="text" label="Clear filters" onPress={resetDiscovery} />} />
            {areaAnchor ? (
              <Btn
                kind="secondary"
                label={`Explore around ${areaAnchor.name}`}
                style={{ marginTop: 32 }}
                onPress={() => openMap(mapParams({ origin: { lat: areaAnchor.latitude, lng: areaAnchor.longitude }, label: areaAnchor.name }))}
              />
            ) : null}
            {status === 'loading' ? (
              <>
                <AlponaLoader label="Looking across the city" style={{ marginTop: 32, marginBottom: 24 }} />
                <View style={s.grid}>{[0, 1, 2].map((i) => <CardSkeleton key={i} />)}</View>
              </>
            ) : status === 'error' ? (
              <EmptyPanel
                style={{ marginTop: 32 }}
                title="Kolkata places didn't load."
                body="Check your connection, then try the search again."
                action={<Btn kind="secondary" label="Try again" onPress={results.retry} />}
              />
            ) : items.length ? (
              <>
                <View style={[s.grid, { marginTop: 32 }]}>
                  {visible.map((item) => (
                    <PlaceCard
                      key={item.id}
                      image={item.image}
                      icon={item.icon}
                      fallbackLabel={item.category}
                      title={item.name}
                      sub={placeSub(item, origin)}
                      desc={shortAddress(item)}
                      onPress={() => openMap(mapParams({ query: debounced, category: activeCategory, origin: originParam(origin), select: item.id }))}
                    />
                  ))}
                </View>
                <View style={s.resultActions}>
                  {remaining > 0 ? (
                    <Btn
                      kind="secondary"
                      block
                      label={`Show ${Math.min(RESULT_BATCH_SIZE, remaining)} more`}
                      onPress={() => setPaging({ url: resultsUrl ?? '', count: visibleCount + RESULT_BATCH_SIZE })}
                    />
                  ) : null}
                  <Btn
                    kind="text"
                    block
                    label="View all on map"
                    onPress={() => openMap(mapParams({ query: debounced, category: activeCategory, origin: originParam(origin) }))}
                  />
                </View>
              </>
            ) : (
              <EmptyPanel
                style={{ marginTop: 32 }}
                title={debounced ? 'Nothing in Kolkata matches that yet.' : `No ${activeCategory.toLowerCase()} mapped close by.`}
                body={debounced ? 'Check the spelling, or search a para, a street or a landmark.' : 'Open the map and look a little further out.'}
                action={<Btn kind="secondary" label="Start over" onPress={resetDiscovery} />}
              />
            )}
          </View>
        ) : (
          <View style={{ paddingTop: 64 }}>
            <SectionHead
              title={origin.source === 'user' ? 'Near you' : 'Around central Kolkata'}
              lede={origin.source === 'user'
                ? 'Live from the map, closest first.'
                : 'Live from the map. Share your location to start from where you are.'}
              action={origin.source === 'user' ? (
                <Btn kind="text" label="See them on the map" onPress={() => openMap(mapParams({ origin, locate: true }))} />
              ) : (
                <Btn
                  kind="text"
                  label={location.state === 'loading' ? 'Finding you…' : 'Use my location'}
                  disabled={location.state === 'loading'}
                  onPress={() => locate()}
                />
              )}
            />
            {locationNote ? <Note style={{ marginTop: 24 }}>{locationNote}</Note> : null}
            {rowCategories.map((category, i) => (
              <NearbyRow
                key={category.slug}
                first={i === 0}
                category={category}
                origin={origin}
                onSeeAll={() => openMap(mapParams({ view: 'grid', category: category.name, origin: originParam(origin) }))}
                onOpen={(place) => openMap(mapParams({ category: category.name, origin: originParam(origin), select: place.id }))}
              />
            ))}
          </View>
        )}
      </View>
    </Page>
  )
}

const s = StyleSheet.create({
  catScroll: { marginHorizontal: -edge, marginTop: 32 },
  catRow: { gap: 12, paddingHorizontal: edge, paddingTop: 2, paddingBottom: 8 },
  catBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 60, paddingHorizontal: 24,
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm,
  },
  catLabel: { fontSize: 16, letterSpacing: 0.16 },
  /* .resultGrid is one column below 420px */
  grid: { gap: 32 },
  resultActions: { marginTop: 48, gap: 12 },
})
