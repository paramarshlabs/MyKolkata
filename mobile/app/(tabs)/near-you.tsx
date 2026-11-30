import { useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react'
import { StyleSheet, TextInput, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Btn } from '../../components/kit/controls'
import { T } from '../../components/kit/T'
import { Page, usePageInsets } from '../../components/shell/Page'
import { NAV_HEIGHT } from '../../components/shell/FloatingTop'
import { FilterStack, MapDeck, MapLegend, MapNotice, PlaceDetails, ResultsRail, type NearOrigin } from '../../components/explore/MapChrome'
import { NearYouMap, type Bounds } from '../../components/explore/NearYouMap'
import { ResultCard, ResultsDeck, ResultsHeader, ResultsSkeleton, useResultPaging, type View_ } from '../../components/explore/Results'
import { KOLKATA, exploreRequest, fetchPlaceDetails, findCategory, haversineKm, useLivePlaces, type LivePlace, type MapParams } from '../../components/explore/places'
import { EmptyPanel, Note } from '../../components/explore/ui'
import { useLocation } from '../../components/explore/useLocation'
import { mapsAvailable } from '../../lib/maps'
import { colors, edge } from '../../lib/theme'

/*
 * Near you (the web's /near-you, app/(main)/near-you/NearYouClient.tsx): the
 * live map with a rail of what's on it, or the same places as a grid or a
 * list. ?view, ?q, ?category, ?lat/lng/near, ?select and ?locate reopen a
 * context the way the web's URL does. Where Android has no maps key yet
 * (lib/maps.ts) the map view gives way to the grid.
 */

const DEFAULT_ORIGIN: NearOrigin = Object.freeze({ ...KOLKATA, label: 'central Kolkata', source: 'default', radiusKm: 3 })
/* how far "near" reaches around a person, a searched area and a chosen place */
const NEAR_YOU_RADIUS_KM = 2.5
const AREA_RADIUS_KM = 1.5
const NEARBY_LIMIT = 120
const SEARCH_LIMIT = 40
const PAGE_SIZE = 24
/* the map overlay sits ~13px below the island row, as the web places its glass search bar (measured off the reference) */
const SHELL_OFFSET = 13
const RAIL_SIZE = 40

/* how a count of each kind reads: "12 places to eat", not "12 food" */
const CATEGORY_NOUNS: Record<string, string> = {
  All: 'places', 'Cafés': 'cafés', Food: 'places to eat', Places: 'landmarks', Culture: 'cultural places',
  Shopping: 'places to shop', Experiences: 'things to do', Outdoors: 'parks and open spaces',
}

function originPhrase(origin: NearOrigin) {
  if (origin.source === 'user') return 'near you'
  if (origin.source === 'map') return 'in this part of the map'
  if (origin.source === 'default') return 'around central Kolkata'
  return `around ${origin.label}`
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

function initialOrigin(p: MapParams): NearOrigin {
  const lat = Number(p.lat)
  const lng = Number(p.lng)
  const label = (p.near || '').trim().slice(0, 80)
  if (!p.lat || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return DEFAULT_ORIGIN
  /* Explore already resolved "near you" — reuse those coords without asking again */
  if (p.locate === '1' && !label) return { lat, lng, label: 'you', source: 'user', radiusKm: NEAR_YOU_RADIUS_KM }
  return label
    ? { lat, lng, label, source: 'area', radiusKm: AREA_RADIUS_KM }
    : { lat, lng, label: 'this part of the map', source: 'map', radiusKm: DEFAULT_ORIGIN.radiusKm }
}

/* a tab stays mounted, so a new set of params starts the screen afresh */
export default function NearYouRoute() {
  const raw = useLocalSearchParams()
  const params: MapParams = {
    view: one(raw.view), q: one(raw.q), category: one(raw.category), lat: one(raw.lat), lng: one(raw.lng),
    near: one(raw.near), select: one(raw.select), locate: one(raw.locate),
  }
  const key = Object.entries(params).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join('&')
  return <NearYou key={key} params={params} />
}

function mergeEnrichment(place: LivePlace, data: LivePlace | null): LivePlace {
  if (!data) return place
  const merged: LivePlace = { ...place }
  for (const k of ['image', 'imageSourceUrl', 'imageAttribution', 'imageLicense', 'phone', 'website', 'openingHours', 'rating', 'ratingCount', 'description'] as const) {
    const value = data[k]
    if (value !== null && value !== undefined && !(Array.isArray(value) && !value.length)) (merged as Record<string, unknown>)[k] = value
  }
  merged.hasRealImage = Boolean(merged.image)
  return merged
}

function NearYou({ params }: { params: MapParams }) {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const pad = usePageInsets()
  const { height } = useWindowDimensions()
  const searchRef = useRef<ComponentRef<typeof TextInput>>(null)

  const views: View_[] = mapsAvailable ? ['map', 'grid', 'list'] : ['grid', 'list']
  const wanted = (['map', 'grid', 'list'] as View_[]).includes(params.view as View_) ? (params.view as View_) : 'map'
  const [view, setView] = useState<View_>(views.includes(wanted) ? wanted : 'grid')
  const [query, setQuery] = useState(() => (params.q || '').slice(0, 120))
  const [debounced, setDebounced] = useState(() => {
    const text = (params.q || '').trim().slice(0, 120)
    return text.length >= 2 ? text : ''
  })
  const [category, setCategory] = useState(() => findCategory(params.category)?.name ?? 'All')
  const [area, setArea] = useState('All areas')
  const [origin, setOrigin] = useState<NearOrigin>(() => initialOrigin(params))
  const [userPosition, setUserPosition] = useState(() => (origin.source === 'user' ? { lat: origin.lat, lng: origin.lng } : null))
  const location = useLocation(origin.source === 'user' ? 'ready' : params.locate === '1' ? 'loading' : 'idle')
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null)
  const [pendingSelectId, setPendingSelectId] = useState<string | null>(params.select || null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [legendOpen, setLegendOpen] = useState(false)
  const [pendingViewport, setPendingViewport] = useState<Bounds | null>(null)
  const [enrichment, setEnrichment] = useState<{ placeId: string | null; status: 'idle' | 'loading' | 'success' | 'unavailable'; data: LivePlace | null }>({ placeId: null, status: 'idle', data: null })

  /* ---------------------------------------------------------- location -- */
  const requestLocation = useCallback(async () => {
    const here = await location.request()
    if (!here) return
    setUserPosition(here)
    setOrigin({ ...here, label: 'you', source: 'user', radiusKm: NEAR_YOU_RADIUS_KM })
    setArea('All areas')
    setPendingViewport(null)
  }, [location])

  useEffect(() => {
    if (params.locate === '1' && !userPosition) requestLocation()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* ------------------------------------------------------------ search -- */
  useEffect(() => {
    const text = query.trim().slice(0, 120)
    const next = text.length >= 2 ? text : ''
    if (next === debounced) return undefined
    const timer = setTimeout(() => setDebounced(next), next ? 320 : 0)
    return () => clearTimeout(timer)
  }, [debounced, query])

  const searchText = debounced
  /* wait for a location the visitor asked for, rather than flashing the centre first */
  const holdForLocation = location.state === 'loading' && origin.source === 'default' && !searchText
  const requestUrl = holdForLocation ? null : exploreRequest({
    query: searchText, category, origin, radiusKm: origin.radiusKm, limit: searchText ? SEARCH_LIMIT : NEARBY_LIMIT,
  })
  const result = useLivePlaces(requestUrl)
  const typing = (query.trim().length >= 2 ? query.trim().slice(0, 120) : '') !== debounced
  const dataStatus = holdForLocation || typing ? 'loading' : result.status === 'idle' ? 'loading' : result.status
  const settled = dataStatus !== 'loading'
  const paging = useResultPaging(result.key, PAGE_SIZE)

  /* while a new list loads, the map keeps the last one, dimmed */
  const lastPlaces = useRef<LivePlace[]>([])
  if (result.status === 'success') lastPlaces.current = result.places
  const places = result.status === 'success' ? result.places : lastPlaces.current

  const areas = useMemo(() => {
    const counts = new Map<string, number>()
    for (const place of places) if (place.area && place.area !== 'Kolkata') counts.set(place.area, (counts.get(place.area) || 0) + 1)
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([name]) => name)
    return top.length > 1 ? ['All areas', ...top] : []
  }, [places])
  const visiblePlaces = useMemo(() => (area === 'All areas' ? places : places.filter((p) => p.area === area)), [area, places])

  /* a place linked from Explore opens selected once its results arrive */
  const selectedBase = visiblePlaces.find((p) => p.id === (selectedPlaceId ?? pendingSelectId)) || null
  const enrichmentStatus = !selectedBase ? 'idle' : enrichment.placeId === selectedBase.id ? enrichment.status : 'loading'
  const selectedPlace = selectedBase && enrichment.placeId === selectedBase.id ? mergeEnrichment(selectedBase, enrichment.data) : selectedBase

  useEffect(() => {
    if (!selectedBase) return undefined
    let live = true
    const id = selectedBase.id
    fetchPlaceDetails(selectedBase)
      .then((data) => { if (live) setEnrichment({ placeId: id, status: data ? 'success' : 'unavailable', data }) })
      .catch(() => { if (live) setEnrichment({ placeId: id, status: 'unavailable', data: null }) })
    return () => { live = false }
  }, [selectedBase?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ----------------------------------------------------------- actions -- */
  const filterCount = Number(category !== 'All') + Number(area !== 'All areas') + Number(Boolean(query.trim()))

  const selectPlace = useCallback((id: string) => {
    setSelectedPlaceId(id)
    setPendingSelectId(null)
    setFiltersOpen(false)
    setLegendOpen(false)
  }, [])
  const closeDetails = () => { setSelectedPlaceId(null); setPendingSelectId(null) }
  const markMapMoved = useCallback((bounds: Bounds) => setPendingViewport(bounds), [])
  const changeQuery = (next: string) => { setQuery(next); setArea('All areas') }
  const clearSearch = () => { setQuery(''); setDebounced(''); setArea('All areas'); searchRef.current?.focus() }
  const changeCategory = (next: string) => { setCategory(next); setArea('All areas') }
  const homeOrigin = (): NearOrigin => userPosition ? { ...userPosition, label: 'you', source: 'user', radiusKm: NEAR_YOU_RADIUS_KM } : DEFAULT_ORIGIN

  const clearFilters = () => {
    setQuery(''); setDebounced(''); setCategory('All'); setArea('All areas')
    setOrigin(homeOrigin()); setPendingViewport(null); setFiltersOpen(false)
  }
  const exploreAround = (place: LivePlace) => {
    closeDetails()
    setOrigin({ lat: place.coordinates.lat, lng: place.coordinates.lng, label: place.name, source: 'place', radiusKm: AREA_RADIUS_KM })
    setQuery(''); setDebounced(''); setArea('All areas'); setPendingViewport(null); setFiltersOpen(false)
  }
  const exploreArea = (anchor: { name: string; latitude: number; longitude: number }) => {
    setOrigin({ lat: anchor.latitude, lng: anchor.longitude, label: anchor.name, source: 'area', radiusKm: AREA_RADIUS_KM })
    setQuery(''); setDebounced(''); setArea('All areas'); setPendingViewport(null)
  }
  const searchThisArea = () => {
    if (!pendingViewport) return
    const centre = { lat: (pendingViewport.north + pendingViewport.south) / 2, lng: (pendingViewport.east + pendingViewport.west) / 2 }
    const corner = haversineKm(centre, { lat: pendingViewport.north, lng: pendingViewport.east })
    setOrigin({ ...centre, label: 'this part of the map', source: 'map', radiusKm: Math.min(Math.max(corner, 0.4), 15) })
    setArea('All areas')
    setPendingViewport(null)
  }
  const locate = () => {
    if (userPosition) {
      setOrigin(homeOrigin())
      setPendingViewport(null)
      return
    }
    requestLocation()
  }
  const showOnMap = (id: string) => { selectPlace(id); setView('map') }
  const changeView = (next: View_) => { setFiltersOpen(false); setView(next) }
  const back = () => router.navigate('/places')

  const camera = useMemo(() => {
    if (searchText) return settled && result.status === 'success' ? { key: `search:${result.key}`, fit: true } : null
    /* the visitor framed this view themselves — leave it be */
    if (origin.source === 'map') return null
    return { key: `origin:${origin.source}:${origin.lat}:${origin.lng}:${origin.radiusKm}`, center: origin, radiusKm: origin.radiusKm }
  }, [origin, result.key, result.status, searchText, settled])

  const areaAnchor = searchText && settled ? result.meta?.area : null
  const dataCredit = result.meta?.provider === 'ola' || result.meta?.source === 'ola' ? 'Place data from Ola Maps.' : null
  const noun = visiblePlaces.length === 1 ? 'place' : (CATEGORY_NOUNS[category] ?? 'places')
  const summary = searchText ? `for “${searchText}”` : originPhrase(origin)
  const locationMessage = location.state === 'denied'
    ? 'Location access wasn’t available. Search a para or move the map instead.'
    : location.state === 'timeout'
      ? 'Finding you took too long. Tap locate to try again, or search a para.'
      : location.state === 'far'
        ? 'You’re outside Kolkata, so the map stays on the city.'
        : 'This phone can’t share its location. Turn on location services, or search a para instead.'
  const showLocationNotice = ['denied', 'unsupported', 'far', 'timeout'].includes(location.state)

  const filters = filtersOpen ? (
    <FilterStack
      inline={view !== 'map'}
      maxHeight={view === 'map' ? Math.min(height * 0.58, 480) : undefined}
      category={category}
      onCategory={changeCategory}
      area={area}
      areas={areas}
      onArea={setArea}
      resultCount={visiblePlaces.length}
      filterCount={filterCount}
      onClearFilters={clearFilters}
      onClose={() => setFiltersOpen(false)}
    />
  ) : null

  const emptyCopy = () => {
    if (searchText) return { title: `Nothing in Kolkata matches “${searchText}”.`, body: 'Check the spelling, or search a para, a street or a landmark.', action: <Btn kind="secondary" small label="Clear search" onPress={clearSearch} /> }
    if (category !== 'All') return { title: `No ${CATEGORY_NOUNS[category] ?? 'places'} ${originPhrase(origin)}.`, body: 'Zoom out and search this area, or try another kind of place.', action: <Btn kind="secondary" small label="Show every kind of place" onPress={() => changeCategory('All')} /> }
    return { title: `Nothing is mapped ${originPhrase(origin)} yet.`, body: 'Zoom out, then search this area.', action: undefined }
  }

  /* --------------------------------------------------------------- map -- */
  if (view === 'map') {
    const top = insets.top + NAV_HEIGHT + SHELL_OFFSET
    const empty = dataStatus === 'success' && !visiblePlaces.length ? emptyCopy() : null
    return (
      <Page scroll={false}>
        <View style={[s.workspace, { marginBottom: pad.tabbar }]}>
          <NearYouMap
            places={visiblePlaces}
            selectedPlaceId={selectedPlace?.id ?? null}
            onSelect={selectPlace}
            userPosition={userPosition}
            onViewportChange={markMapMoved}
            camera={camera}
          />

          <View style={[s.overlay, { top: top + 4 }]} pointerEvents="box-none">
            <MapDeck
              query={query}
              onQuery={changeQuery}
              onClear={clearSearch}
              inputRef={searchRef}
              onBack={back}
              filtersOpen={filtersOpen}
              onToggleFilters={() => { setFiltersOpen((v) => !v); setLegendOpen(false) }}
              filterCount={filterCount}
              onList={() => changeView('list')}
              onLocate={locate}
              locating={location.state === 'loading'}
              locationKnown={Boolean(userPosition)}
            />
            {filters}
          </View>

          {areaAnchor || pendingViewport ? (
            <View style={[s.statusBar, { top: top + 100 }]} pointerEvents="box-none">
              {areaAnchor ? <Btn kind="secondary" small label={`Explore around ${areaAnchor.name}`} onPress={() => exploreArea(areaAnchor)} style={s.onMap} /> : null}
              {pendingViewport ? <Btn small label="Search this area" onPress={searchThisArea} /> : null}
            </View>
          ) : null}

          {!selectedPlace && !filtersOpen ? (
            <MapLegend
              style={{ top: top + 56 }}
              open={legendOpen}
              onToggle={() => { setLegendOpen((v) => !v); setFiltersOpen(false) }}
              category={category}
              onCategory={changeCategory}
            />
          ) : null}

          {showLocationNotice ? <MapNotice style={{ top: top + 148 }}>{locationMessage}</MapNotice> : null}

          {dataStatus === 'error' ? (
            <MapNotice style={{ bottom: 96 }} action={<Btn kind="secondary" small label="Try again" onPress={result.retry} />}>
              Kolkata places couldn’t be loaded.
            </MapNotice>
          ) : null}

          {selectedPlace ? (
            <PlaceDetails
              style={{ bottom: 40 }}
              maxHeight={height - top - 180 - pad.tabbar}
              place={selectedPlace}
              origin={origin}
              enrichment={enrichmentStatus}
              onExploreAround={exploreAround}
              onClose={closeDetails}
            />
          ) : empty ? (
            <EmptyPanel compact style={s.mapEmpty} title={empty.title} body={empty.body} action={empty.action} />
          ) : visiblePlaces.length ? (
            <ResultsRail
              style={s.rail}
              places={visiblePlaces.slice(0, RAIL_SIZE)}
              origin={origin}
              stale={!settled}
              onSelect={selectPlace}
            />
          ) : null}
        </View>
      </Page>
    )
  }

  /* ------------------------------------------------------ grid and list -- */
  const empty = dataStatus === 'success' && !visiblePlaces.length ? emptyCopy() : null
  return (
    <Page keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: edge, paddingTop: pad.top }}>
      <ResultsHeader
        onBack={back}
        eyebrow={category === 'All' ? 'Every kind of place' : category}
        title={searchText
          ? `“${searchText}”`
          : origin.source === 'user'
            ? 'Near you'
            : origin.source === 'area' || origin.source === 'place'
              ? `Around ${origin.label}`
              : 'Explore Kolkata'}
      />
      <View style={{ paddingBottom: 32 }}>
        <ResultsDeck
          query={query}
          onQuery={changeQuery}
          onClear={clearSearch}
          inputRef={searchRef}
          filtersOpen={filtersOpen}
          onToggleFilters={() => setFiltersOpen((v) => !v)}
          filterCount={filterCount}
          view={view}
          views={views}
          onView={changeView}
          onLocate={locate}
          locating={location.state === 'loading'}
          locationKnown={Boolean(userPosition)}
        />
        {filters}

        <T style={s.summary} noBn={dataStatus === 'success'}>
          {dataStatus === 'loading'
            ? (holdForLocation ? 'Finding your location…' : 'Finding places…')
            : dataStatus === 'error'
              ? 'Places are unavailable for now.'
              : <><T noBn style={[s.summary, { color: colors.white }]}>{String(visiblePlaces.length)}</T>{` ${noun} ${summary}.${dataCredit ? ` ${dataCredit}` : ''}`}</>}
        </T>

        {areaAnchor ? <Btn kind="secondary" label={`Explore around ${areaAnchor.name}`} onPress={() => exploreArea(areaAnchor)} style={{ marginBottom: 32 }} /> : null}
        {showLocationNotice ? <Note style={{ marginBottom: 24 }}>{locationMessage}</Note> : null}

        {dataStatus === 'loading' ? (
          <ResultsSkeleton layout={view} />
        ) : dataStatus === 'error' ? (
          <EmptyPanel
            title="We couldn’t load Kolkata places."
            body="Check your connection, then try again."
            action={<Btn kind="secondary" label="Try again" onPress={result.retry} />}
          />
        ) : empty ? (
          <EmptyPanel title={empty.title} body={empty.body} action={empty.action} />
        ) : (
          <>
            <View style={{ gap: view === 'grid' ? 48 : 16 }}>
              {visiblePlaces.slice(0, paging.count).map((place) => (
                <ResultCard
                  key={place.id}
                  place={place}
                  layout={view}
                  origin={origin}
                  onShowMap={mapsAvailable ? showOnMap : undefined}
                  onExploreAround={exploreAround}
                />
              ))}
            </View>
            {visiblePlaces.length > paging.count ? (
              <Btn
                kind="secondary"
                style={{ marginTop: 48 }}
                label={`Show ${Math.min(PAGE_SIZE, visiblePlaces.length - paging.count)} more places`}
                onPress={paging.more}
              />
            ) : null}
          </>
        )}
      </View>
    </Page>
  )
}

const s = StyleSheet.create({
  workspace: { flex: 1, overflow: 'hidden', backgroundColor: colors.ink },
  overlay: { position: 'absolute', left: 12, right: 12, zIndex: 40 },
  statusBar: { position: 'absolute', left: edge, right: edge, zIndex: 30, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  onMap: { backgroundColor: colors.ink },
  rail: { position: 'absolute', left: 8, right: 8, bottom: 40, zIndex: 30 },
  mapEmpty: { position: 'absolute', left: 12, right: 12, bottom: 40, zIndex: 30 },
  summary: { marginTop: 32, marginBottom: 16, fontSize: 14, lineHeight: 21, letterSpacing: 0.21, color: colors.ash },
})
