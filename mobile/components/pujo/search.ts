/* ==========================================================================
   Search over every pujo, on the phone: instant, and it works on one bar of
   signal. The web's lib/pujo/normalise.ts + search.ts, line for line (minus
   food, which /pujo doesn't search): names, area, locality, pincode, zone and
   "Shyambazar metro", forgiving the fifteen spellings of Sarbojanin.
   ========================================================================== */

import { straightKm, zoneOf, type ClientPujo, type LatLng, type Station } from './lib'

/* ---------------------------------------------------------- normalise -- */

const CANONICAL: [RegExp, string][] = [
  [/^s(?:h)?[ao]r[bv][ao]j[ao]n(?:in|een|ik|eek)$/, 'sarbojanin'],
  [/^durg[aou]*u?ts?h?[aou]+[bv]a?$|^durotsab$/, 'durgotsab'],
  [/^s(?:h)?[ao]r[ao]d[ao]ts[ao][bv]a?$/, 'sarodotsab'],
  [/^durga?puj[ao]$|^duegapuja$/, 'durgapuja'],
  [/^puj[ao]$/, 'puja'],
  [/^sadh[ao]r[ao]n$/, 'sadharan'],
  [/^samm?[ei]l[ai]n[ei]$|^sanmilani$/, 'sammilani'],
  [/^(?:metro|station|stn)$/, 'metro'],
]

function phonetic(word: string): string {
  return word
    .replace(/pore$/, 'pur')
    .replace(/h+/g, 'h')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/(?:ou|au)/g, 'o')
    .replace(/ph/g, 'f')
    .replace(/([bcdgjkpt])h/g, '$1')
    .replace(/sh/g, 's')
    .replace(/ck/g, 'k')
    .replace(/v/g, 'b')
    .replace(/w/g, 'b')
    .replace(/z/g, 'j')
    /* a y after the first letter, before a consonant or the end, reads as i (the web uses a lookbehind) */
    .replace(/(.)y(?=[^aeiou]|$)/g, '$1i')
    .replace(/ia/g, 'i')
    .replace(/e/g, 'i')
    .replace(/(.)\1+/g, '$1')
    .replace(/o/g, 'a')
}

function foldWord(word: string): string {
  if (/^\d+$/.test(word)) return word
  for (const [pattern, canonical] of CANONICAL) if (pattern.test(word)) return canonical
  return phonetic(word)
}

function words(text: string): string[] {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

const fold = (text: string): string[] => words(text).map(foldWord)

const FILLER = new Set(
  ['durga', 'puja', 'pujo', 'durgapuja', 'committee', 'sarbojanin', 'durgotsab', 'sarodotsab', 'pandal', 'kolkata', 'the'].map(foldWord),
)

function withinEdits(a: string, b: string, max = 1): boolean {
  if (Math.abs(a.length - b.length) > max) return false
  if (a === b) return true
  const rows = a.length + 1
  const cols = b.length + 1
  const d: number[][] = Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
  for (let i = 1; i < rows; i++) {
    let best = Infinity
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
      best = Math.min(best, d[i][j])
    }
    if (best > max) return false
  }
  return d[rows - 1][cols - 1] <= max
}

/* 3 whole word, 2 its start, 1 within one edit (five letters or more), 0 no match */
function wordMatch(typed: string, word: string, fuzzy = true): number {
  if (typed === word) return 3
  if (word.startsWith(typed)) return 2
  if (fuzzy && typed.length >= 5 && !/\d/.test(typed) && (withinEdits(typed, word) || withinEdits(typed, word.slice(0, typed.length)))) return 1
  return 0
}

/* ------------------------------------------------------------- index -- */

type Field = { words: string[]; fuzzy: boolean; weight: number }
type Doc = { item: ClientPujo; name: Field; fields: Field[]; pincode: string | null }

export type SearchIndex = { pujos: Doc[]; stations: { station: Station; words: string[] }[] }

/* "Shyambazar metro": pujos within this of the station */
const STATION_KM = 1
/* "metro" alone, and the map's "Near a Metro": pujos this close to any station */
export const NEAR_METRO_KM = 0.5

export function buildSearchIndex({ pujos, stations, areas }: { pujos: readonly ClientPujo[]; stations: readonly Station[]; areas: readonly { id: string; name: string }[] }): SearchIndex {
  const areaName = new Map(areas.map((area) => [area.id, area.name]))
  return {
    pujos: pujos.map((pujo) => ({
      item: pujo,
      name: { words: fold(pujo.name), fuzzy: true, weight: 3 },
      fields: [
        { words: fold(pujo.fullName), fuzzy: true, weight: 2 },
        { words: fold([areaName.get(pujo.area ?? '') ?? '', pujo.place ?? ''].join(' ')), fuzzy: false, weight: 1 },
        { words: fold(`${zoneOf(pujo.zone).label} ${zoneOf(pujo.zone).long}`), fuzzy: false, weight: 1 },
      ],
      pincode: pujo.pincode,
    })),
    stations: stations.map((station) => ({ station, words: fold(station.name) })),
  }
}

type Query = { words: string[]; pincode: string | null; metro: boolean }

function parseQuery(raw: string): Query {
  const folded = fold(raw.trim().slice(0, 80))
  const metro = folded.includes('metro')
  const pincode = folded.find((word) => /^7\d{2,5}$/.test(word)) ?? null
  const plain = folded.filter((word) => word !== 'metro' && word !== pincode)
  const meaningful = plain.filter((word) => !FILLER.has(word))
  return { words: meaningful.length ? meaningful : plain, pincode, metro }
}

function best(typed: string, fields: Field[], fuzzy: boolean): number {
  let score = 0
  for (const field of fields) for (const word of field.words) score = Math.max(score, wordMatch(typed, word, fuzzy && field.fuzzy) * field.weight)
  return score
}

function scoreDoc(doc: Doc, query: Query, fuzzy: boolean): { nameMatch: boolean } | null {
  if (query.pincode && !(doc.pincode ?? '').startsWith(query.pincode)) return null
  let nameMatch = query.words.length > 0
  for (const typed of query.words) {
    const inName = best(typed, [doc.name], fuzzy)
    if (!Math.max(inName, best(typed, doc.fields, fuzzy))) return null
    if (!inName) nameMatch = false
  }
  return { nameMatch }
}

export type Hit = { item: ClientPujo; km: number | null }
export type SearchResult = { pujos: Hit[]; total: number; stations: Station[] }
type Scored = Hit & { nameMatch: boolean }

const order = (hits: Scored[]) => hits.sort((a, b) =>
  Number(b.nameMatch) - Number(a.nameMatch)
  || Number(b.item.famous) - Number(a.item.famous)
  || (a.km !== null && b.km !== null ? a.km - b.km : a.km !== null ? -1 : b.km !== null ? 1 : 0)
  || a.item.name.localeCompare(b.item.name, 'en'))

const isLocated = (item: { lat: number | null; lng: number | null }): item is LatLng => item.lat !== null && item.lng !== null

export function search(index: SearchIndex, raw: string, { distance, limit = 60 }: { distance?: (point: LatLng) => number | null; limit?: number } = {}): SearchResult {
  const query = parseQuery(raw)
  if (!query.words.length && !query.pincode && !query.metro) return { pujos: [], total: 0, stations: [] }
  const measure = (item: ClientPujo) => (distance && isLocated(item) ? distance(item) : null)

  if (query.metro) {
    const stations = query.words.length
      ? index.stations.filter(({ words: names }) => query.words.every((typed) => names.some((word) => wordMatch(typed, word) > 0))).map(({ station }) => station)
      : index.stations.map(({ station }) => station)
    const reach = query.words.length ? STATION_KM : NEAR_METRO_KM
    const hits: Scored[] = []
    for (const { item } of index.pujos) {
      if (!isLocated(item)) continue
      const km = Math.min(...stations.map((station) => straightKm(item, station)))
      if (km <= reach) hits.push({ item, nameMatch: false, km: query.words.length ? km : measure(item) })
    }
    const sorted = order(hits)
    return { pujos: sorted.slice(0, limit), total: sorted.length, stations: query.words.length ? stations : [] }
  }

  /* strict first; one edit of slack only when that finds nothing, so Bagbazar never brings Bowbazar */
  const collect = (fuzzy: boolean) => {
    const out: Scored[] = []
    for (const doc of index.pujos) {
      const scored = scoreDoc(doc, query, fuzzy)
      if (scored) out.push({ item: doc.item, nameMatch: scored.nameMatch, km: measure(doc.item) })
    }
    return out
  }
  let hits = collect(false)
  if (!hits.length) hits = collect(true)
  const sorted = order(hits)
  return { pujos: sorted.slice(0, limit).map(({ item, km }) => ({ item, km })), total: sorted.length, stations: [] }
}

export const noMatch = (text: string) => `No pujo called ‘${text.trim()}’. Try the para's name or a Metro station.`
