import { useCallback, useEffect, useState } from 'react'
import { api } from '../../lib/api'
import type { CityIconName } from '../kit/Icon'

/*
 * The web's live-place layer (frontend/lib/livePlaces.ts and
 * lib/places/taxonomy.ts), so /places and /near-you ask the API the same
 * questions and present the answers the same way.
 */

export const KOLKATA = Object.freeze({ lat: 22.5726, lng: 88.3639 })

export type Category = { slug: string; name: string; icon: CityIconName; aliases: string[] }

/* the chips every explore surface offers, in the order the city uses them */
export const exploreCategories: Category[] = [
  { slug: 'cafes', name: 'Cafés', icon: 'bhaar', aliases: ['cafe', 'cafes', 'café', 'coffee', 'bakery'] },
  { slug: 'food', name: 'Food', icon: 'phuchka', aliases: ['restaurant', 'restaurants', 'dining', 'street food', 'bar'] },
  { slug: 'places', name: 'Places', icon: 'victoria', aliases: ['place', 'landmark', 'landmarks', 'attraction', 'monument'] },
  { slug: 'culture', name: 'Culture', icon: 'book', aliases: ['art', 'gallery', 'museum', 'library', 'heritage', 'temple'] },
  { slug: 'shopping', name: 'Shopping', icon: 'signboard', aliases: ['shop', 'shops', 'market', 'markets', 'mall'] },
  { slug: 'experiences', name: 'Experiences', icon: 'rickshaw', aliases: ['experience', 'event', 'events', 'nightlife', 'cinema'] },
  { slug: 'outdoors', name: 'Outdoors', icon: 'boat', aliases: ['outdoor', 'park', 'parks', 'garden', 'lake', 'zoo'] },
]

const normalize = (value: unknown) =>
  String(value ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').trim().replace(/\s+/g, ' ').toLowerCase()

export function findCategory(value: unknown): Category | null {
  const text = normalize(value)
  if (!text || text === 'all') return null
  return exploreCategories.find((c) => c.slug === text || normalize(c.name) === text || c.aliases.some((a) => normalize(a) === text)) ?? null
}

/* Brand surfaces, not a rainbow: food and cafés on Bordeaux, the rest on Slate.
   The letter carries the category — colour never does alone. */
export const CATEGORY_MARKERS: Record<string, { color: string; label: string }> = {
  cafes: { color: '#3f0d12', label: 'C' },
  food: { color: '#3f0d12', label: 'F' },
  places: { color: '#1c2225', label: 'P' },
  culture: { color: '#1c2225', label: 'A' },
  shopping: { color: '#1c2225', label: 'S' },
  experiences: { color: '#1c2225', label: 'E' },
  outdoors: { color: '#1c2225', label: 'O' },
}

/* what /api/explore/nearby and /search answer, per place */
type RawPlace = {
  provider?: string | null
  providerPlaceId?: string | null
  slug?: string | null
  id?: string | null
  name: string
  description?: string | null
  address?: string | null
  area?: string | null
  latitude?: number | string | null
  longitude?: number | string | null
  category?: string | null
  categorySlug?: string | null
  rating?: number | string | null
  ratingCount?: number | null
  image?: string | null
  imageSourceUrl?: string | null
  imageAttribution?: string | null
  imageLicense?: string | null
  phone?: string | null
  website?: string | null
  openingHours?: string[] | null
  distanceKm?: number | string | null
}

export type LivePlace = Omit<RawPlace, 'rating' | 'latitude' | 'longitude'> & {
  id: string
  category: string
  area: string
  address: string
  distance: string | null
  image: string | null
  hasRealImage: boolean
  markerCategory: string
  icon: CityIconName
  description: string | null
  rating: number | null
  coordinates: { lat: number; lng: number }
}

export type AreaAnchor = { name: string; latitude: number; longitude: number }
type Payload = { data?: RawPlace[]; meta?: { area?: AreaAnchor | null; provider?: string; source?: string } }

function inferArea(address = '') {
  const parts = String(address).split(',').map((p) => p.trim()).filter(Boolean)
  const at = parts.findIndex((p) => /^kolkata$/i.test(p))
  return at > 0 ? parts[at - 1] : 'Kolkata'
}

export function formatDistance(km: number) {
  if (!Number.isFinite(km)) return null
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`
  return `${km.toFixed(km < 10 ? 1 : 0)} km`
}

const num = (v: unknown) => (v === null || v === undefined || v === '' ? Number.NaN : Number(v))

export function presentLivePlace(place: RawPlace): LivePlace {
  const category = findCategory(place.categorySlug) ?? findCategory(place.category)
  const key = category?.slug ?? 'places'
  const area = place.area || inferArea(place.address ?? '')
  return {
    ...place,
    id: place.providerPlaceId || place.slug || place.id || place.name,
    category: category?.name ?? place.category ?? 'Places',
    area,
    address: place.address || `${area}, Kolkata`,
    distance: formatDistance(num(place.distanceKm)),
    /* never present category artwork as a photo of a specific venue */
    image: place.image || null,
    hasRealImage: Boolean(place.image),
    markerCategory: CATEGORY_MARKERS[key] ? key : 'places',
    icon: category?.icon ?? 'howrah',
    description: place.description || null,
    rating: Number(place.rating) > 0 ? Number(place.rating) : null,
    coordinates: { lat: num(place.latitude), lng: num(place.longitude) },
  }
}

/* The request a live list makes: text search when there is a query, otherwise
   what is around the origin. Paths are relative to /api (lib/api.ts). */
export function exploreRequest({ query = '', category = 'All', origin = KOLKATA, radiusKm = 3, limit = 40 }: {
  query?: string; category?: string; origin?: { lat: number; lng: number }; radiusKm?: number; limit?: number
}) {
  const params = new URLSearchParams({ lat: Number(origin.lat).toFixed(5), lng: Number(origin.lng).toFixed(5), limit: String(limit) })
  if (category && category !== 'All') params.set('category', category)
  const text = query.trim()
  if (text) {
    params.set('q', text)
    return `/explore/search?${params}`
  }
  params.set('radiusKm', String(radiusKm))
  return `/explore/nearby?${params}`
}

export type MapParams = { view?: string; q?: string; category?: string; lat?: string; lng?: string; near?: string; select?: string; locate?: string }

/* A link into the live map that reopens exactly this context (the web's mapHref).
   Every key is sent, empty when unused, so a tab revisit never keeps stale ones. */
export function mapParams({ view = 'map', query, category, origin, label, select, locate }: {
  view?: string; query?: string; category?: string; origin?: { lat: number; lng: number } | null; label?: string; select?: string; locate?: boolean
} = {}): Required<MapParams> {
  return {
    view,
    q: query || '',
    category: category && category !== 'All' ? category : '',
    lat: origin ? Number(origin.lat).toFixed(5) : '',
    lng: origin ? Number(origin.lng).toFixed(5) : '',
    near: label || '',
    select: select || '',
    locate: locate ? '1' : '',
  }
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export type LiveStatus = 'idle' | 'loading' | 'success' | 'error'

/* one live list, keyed by its request — a stale answer never shows as the current one */
export function useLivePlaces(path: string | null) {
  const [state, setState] = useState<{ key: string | null; status: LiveStatus; places: LivePlace[]; meta: Payload['meta'] }>({ key: null, status: 'idle', places: [], meta: {} })
  const [attempt, setAttempt] = useState(0)
  const key = path ? `${path}#${attempt}` : null

  useEffect(() => {
    if (!path || !key) return undefined
    let live = true
    api<Payload>(path)
      .then((payload) => {
        if (!live) return
        const places = (payload?.data ?? []).map(presentLivePlace)
          .filter((p) => Number.isFinite(p.coordinates.lat) && Number.isFinite(p.coordinates.lng))
        setState({ key, status: 'success', places, meta: payload?.meta ?? {} })
      })
      .catch(() => { if (live) setState({ key, status: 'error', places: [], meta: {} }) })
    return () => { live = false }
  }, [path, key])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  const current = state.key === key
  const status: LiveStatus = !path ? 'idle' : current ? state.status : 'loading'
  return { places: current ? state.places : [], meta: current ? state.meta ?? {} : {}, status, retry, key: key ?? '' }
}

/* hours, phone, website and a photo for one place, once it is chosen */
export async function fetchPlaceDetails(place: LivePlace) {
  const params = new URLSearchParams({
    provider: place.provider || '',
    id: place.providerPlaceId || place.id || '',
    name: place.name || '',
    lat: String(place.coordinates.lat),
    lng: String(place.coordinates.lng),
  })
  const payload = await api<{ data: RawPlace | null }>(`/explore/details?${params}`)
  return payload?.data ? presentLivePlace(payload.data) : null
}

/* the sub-line already names the area, so a card keeps just the street */
export function shortAddress(place: LivePlace) {
  const parts = String(place.address || '').split(',').map((p) => p.trim())
    .filter((p) => p && p !== place.area && !/^kolkata$/i.test(p))
  return parts.slice(0, 3).join(', ') || null
}
