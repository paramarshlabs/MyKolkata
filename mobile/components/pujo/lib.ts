/* ==========================================================================
   The Pujo index on the phone: the shape GET /api/pujo/index serves, and the
   small rules that read it. One-for-one with the web's lib/pujo/{client,
   geo,format,sectors,pois,links}.ts and lib/pujo.ts (dates and the panjika),
   so a pujo reads the same in the app as on the site.
   ========================================================================== */

/* ------------------------------------------------------------- shape -- */

export const ZONES = [
  { id: 'north', label: 'North', long: 'North Kolkata' },
  { id: 'central', label: 'Central', long: 'Central Kolkata' },
  { id: 'south', label: 'South', long: 'South Kolkata' },
  { id: 'east', label: 'East', long: 'East Kolkata' },
  { id: 'howrah', label: 'Howrah', long: 'Howrah' },
  { id: 'suburbs', label: 'Suburbs', long: 'the suburbs' },
] as const

export type ZoneId = (typeof ZONES)[number]['id']
export const zoneOf = (id: ZoneId) => (ZONES.find((zone) => zone.id === id) ?? ZONES[0])

export type LatLng = { lat: number; lng: number }

export const METRO_LINES = {
  /* official line colours: the one approved exception to the palette */
  blue: { name: 'Blue Line', colour: '#2f6fd0' },
  green: { name: 'Green Line', colour: '#1f9a58' },
  purple: { name: 'Purple Line', colour: '#8a4fb8' },
  yellow: { name: 'Yellow Line', colour: '#e8c21c' },
  orange: { name: 'Orange Line', colour: '#ec7d22' },
} as const
export type MetroLineId = keyof typeof METRO_LINES

export type Station = LatLng & { id: string; name: string; lines: MetroLineId[] }
export type AreaSummary = { id: string; name: string; zone: ZoneId; centre: LatLng | null; count: number }

export type ClientPujo = {
  slug: string
  name: string
  fullName: string
  zone: ZoneId
  area: string | null
  place: string | null
  pincode: string | null
  lat: number | null
  lng: number | null
  famous: boolean
  rank: number | null
  awards: string[]
  metro: { id: string; km: number } | null
}

export type ClientIndex = {
  pujos: ClientPujo[]
  areas: AreaSummary[]
  stations: Station[]
  landmarks: unknown[]
  help: unknown[]
}

/* --------------------------------------------------------------- geo -- */

const EARTH_RADIUS_KM = 6371.0088
/* lanes wind; a crow's kilometre is about 1.3 on foot */
export const WALK_FACTOR = 1.3
/* a Pujo crowd walks slower than a weekday: 4.5 km an hour */
const WALK_KMH = 4.5
const rad = (degrees: number) => (degrees * Math.PI) / 180

export function straightKm(a: LatLng, b: LatLng) {
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export const walkMinutes = (km: number) => Math.max(1, Math.round((km / WALK_KMH) * 60))

export function formatKm(km: number) {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`
  if (km < 10) return `${(Math.round(km * 10) / 10).toFixed(1)} km`
  return `${Math.round(km)} km`
}

function medianPoint(points: LatLng[]): LatLng | null {
  if (!points.length) return null
  const middle = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b)
    const i = Math.floor(sorted.length / 2)
    return sorted.length % 2 ? sorted[i] : (sorted[i - 1] + sorted[i]) / 2
  }
  return { lat: middle(points.map((p) => p.lat)), lng: middle(points.map((p) => p.lng)) }
}

/* the points near the middle of a set, so a stray pin 30 km out doesn't stretch the map's frame */
export function corePoints<T extends LatLng>(points: T[], { minKm = 6, factor = 2.5 } = {}): T[] {
  const middle = medianPoint(points)
  if (!middle || points.length < 4) return points
  const distances = points.map((p) => straightKm(p, middle)).sort((a, b) => a - b)
  const reach = Math.max(minKm, distances[Math.floor(distances.length / 2)] * factor)
  return points.filter((p) => straightKm(p, middle) <= reach)
}

export const KOLKATA_CENTRE: LatLng = { lat: 22.5726, lng: 88.3639 }

export const located = <T extends { lat: number | null; lng: number | null }>(p: T): p is T & LatLng => p.lat !== null && p.lng !== null

/* the pujos nearest a point, with walking minutes */
export function nearestPujos(pujos: readonly ClientPujo[], point: LatLng, { exclude = [] as string[], limit = 5 } = {}) {
  const skip = new Set(exclude)
  return pujos
    .filter((p): p is ClientPujo & LatLng => located(p) && !skip.has(p.slug))
    .map((pujo) => ({ pujo, straight: straightKm(point, pujo) }))
    .sort((a, b) => a.straight - b.straight)
    .slice(0, limit)
    .map(({ pujo, straight }) => ({ pujo, minutes: walkMinutes(straight * WALK_FACTOR) }))
}

/* ------------------------------------------------------------ format -- */
/* commas and spacing, never middle dots (DESIGN.md §4.6) */

export function whereLine(areaName: string | null | undefined, zone: ZoneId) {
  const zonePart = zone === 'suburbs' ? 'the suburbs' : zoneOf(zone).long
  return areaName ? `${areaName}, ${zonePart}` : `Somewhere in ${zonePart}`
}

export function metroLine(metro: { km: number } | null, station: Station | null | undefined) {
  if (!metro || !station) return null
  return `${station.name} Metro, ${walkMinutes(metro.km * WALK_FACTOR)} min walk`
}

export const lineLabel = (station: Station) => station.lines.map((line) => METRO_LINES[line].name).join(' and ')

export function tierText(pujo: { famous: boolean; rank: number | null }) {
  if (!pujo.famous) return 'Para pujo'
  return pujo.rank ? `Red Road Carnival #${pujo.rank}` : 'Featured'
}

export function distanceText(km: number | null, from: 'you' | null) {
  if (km === null || from === null) return null
  return `${formatKm(km * WALK_FACTOR)} away`
}

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/* ------------------------------------------------------------- links -- */

/* the site, for links people share out of the app */
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL || 'https://mykolkata.vercel.app').replace(/\/+$/, '')
export const pujoUrl = (slug: string) => `${SITE_URL}/pujo?pandal=${encodeURIComponent(slug)}`

const at = (point: LatLng) => `${point.lat.toFixed(6)},${point.lng.toFixed(6)}`
/* coordinates, never a name alone, so Google can't guess a different "Sarbojanin" */
export const directionsUrl = (destination: LatLng) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(at(destination))}&travelmode=walking`

/* --------------------------------------------------- Durga Puja 2026 -- */
/* the dates move every year with the lunar calendar: frontend/lib/pujo.ts is the source */

export const MAHALAYA = '2026-10-10T00:00:00+05:30'

export type PujoDay = { bn: string; en: string; iso: string; lastIso?: string }

export const CALENDAR_DAYS: readonly PujoDay[] = [
  { bn: 'পঞ্চমী', en: 'Panchami', iso: '2026-10-15T00:00:00+05:30' },
  { bn: 'ষষ্ঠী', en: 'Shashthi', iso: '2026-10-16T00:00:00+05:30' },
  { bn: 'সপ্তমী', en: 'Saptami', iso: '2026-10-17T00:00:00+05:30', lastIso: '2026-10-18T00:00:00+05:30' },
  { bn: 'অষ্টমী', en: 'Ashtami', iso: '2026-10-19T00:00:00+05:30' },
  { bn: 'নবমী', en: 'Navami', iso: '2026-10-20T00:00:00+05:30' },
  { bn: 'দশমী', en: 'Dashami', iso: '2026-10-21T00:00:00+05:30' },
]

export type PujoMoment = { name: string; time?: string; key?: boolean; note?: string }
export type PujoSitting = { iso: string; moments: readonly PujoMoment[] }

export const PUJO_SCHEDULE: Readonly<Record<string, readonly PujoSitting[]>> = {
  Panchami: [],
  Shashthi: [
    { iso: '2026-10-16T00:00:00+05:30', moments: [
      { name: 'Bodhan', time: '6:00 PM', key: true },
      { name: 'Amantran', time: '6:30 PM' },
      { name: 'Adhibas', time: '7:00 PM' },
    ] },
  ],
  Saptami: [
    { iso: '2026-10-17T00:00:00+05:30', moments: [
      { name: 'Nabapatrika Snan', time: '6:00 AM', key: true },
      { name: 'Saptami Puja', time: '8:00 AM' },
    ] },
    { iso: '2026-10-18T00:00:00+05:30', moments: [
      { name: 'Saptami Puja', time: '6:00 AM' },
    ] },
  ],
  Ashtami: [
    { iso: '2026-10-19T00:00:00+05:30', moments: [
      { name: 'Ashtami Puja', time: '6:00 AM' },
      { name: 'Ashtami Anjali', time: '7:00 AM' },
      { name: 'Kumari Puja', time: '8:00 AM' },
      { name: 'Sandhi Puja', time: '7:25–8:13 AM', key: true, note: 'Alternative Vishuddha Siddhanta timing: 10:28–11:16 AM' },
    ] },
  ],
  Navami: [
    { iso: '2026-10-20T00:00:00+05:30', moments: [
      { name: 'Navami Puja', time: '6:00 AM' },
      { name: 'Navami Anjali', time: '7:00 AM' },
      { name: 'Homa', time: '9:00 AM' },
      { name: 'Dhunuchi Naach', time: '7:00 PM', key: true },
    ] },
  ],
  Dashami: [
    { iso: '2026-10-21T00:00:00+05:30', moments: [
      { name: 'Dashami Puja', time: '6:00 AM' },
      { name: 'Boron', time: '8:00 AM' },
      { name: 'Sindoor Khela', time: '9:00 AM', key: true },
      { name: 'Bisarjan', time: '10:00 AM onwards' },
      { name: 'Subho Bijoya' },
    ] },
  ],
}

/* The dates are written in Kolkata time, so the ISO's own date part is the
   Kolkata date: read it directly rather than trust Intl time zones on device. */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const parts = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return { y, m, d }
}
export const formatPujoDate = (iso: string) => `${parts(iso).d} ${MONTHS[parts(iso).m - 1].slice(0, 3)}`
export const formatPujoDateLong = (iso: string) => `${parts(iso).d} ${MONTHS[parts(iso).m - 1]}`
export const formatPujoDay = (day: PujoDay) => (day.lastIso ? `${parts(day.iso).d}–${formatPujoDate(day.lastIso)}` : formatPujoDate(day.iso))

/* today's date in Kolkata as "2026-10-19" */
export const kolkataToday = () => new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10)

/* the day to open on: today's while Pujo is on, Panchami before it, Dashami after */
export function todaysDay() {
  const today = kolkataToday()
  const i = CALENDAR_DAYS.findIndex((d) => today <= (d.lastIso ?? d.iso).slice(0, 10))
  return i >= 0 ? i : CALENDAR_DAYS.length - 1
}
