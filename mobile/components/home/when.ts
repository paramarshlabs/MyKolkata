import { API_URL } from '../../lib/env'

/*
 * Times as people say them, on the Kolkata clock (frontend/lib/home/when.ts,
 * components/home/NewsBand.tsx newsAge). Kolkata has no daylight saving, so
 * the Kolkata day is UTC shifted by 5:30 — no Intl time zones needed, which
 * Hermes doesn't promise on every device.
 */

const DAY_MS = 86_400_000
const IST_MS = 330 * 60_000
/* en-GB's short months, as the web prints them ("30 Sept") */
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec']

/* midnight UTC of the Kolkata calendar day `d` falls on */
const kolkataDay = (d: Date) => {
  const shifted = new Date(d.getTime() + IST_MS)
  return Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate())
}

/* minutes after midnight on the Kolkata clock */
export const kolkataMinutes = (d: Date) => {
  const shifted = new Date(d.getTime() + IST_MS)
  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes()
}

const daysBetween = (from: Date, to: Date) => Math.round((kolkataDay(to) - kolkataDay(from)) / DAY_MS)

/* "Today", "Yesterday", "3 days ago", then the date — for news cards */
export function newsAge(iso: string | null, now: Date) {
  if (!iso) return null
  const diff = daysBetween(new Date(iso), now)
  if (diff <= 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  if (diff < 7) return `${diff} days ago`
  const day = new Date(kolkataDay(new Date(iso)))
  return `${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]}`
}

/* "Today", "Yesterday", "3 days ago" — on the Kolkata calendar */
export function daysAgo(iso: string, now: Date) {
  const days = daysBetween(new Date(iso), now)
  return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`
}

/* "Just now", "40 minutes ago", "5 hours ago", then the day */
export function ago(iso: string, now: Date) {
  const minutes = Math.round((now.getTime() - Date.parse(iso)) / 60_000)
  if (minutes < 2) return 'Just now'
  if (minutes < 60) return `${minutes} minutes ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
  return daysAgo(iso, now)
}

export const isBengali = (text: string) => /[ঀ-৿]/.test(text)

/* the API hands back the web's own /public paths for seeded rows ("/ana.jpg") */
export const mediaUrl = (src: string | null | undefined) => (src ? (src.startsWith('/') ? `${API_URL}${src}` : src) : null)

/* ------------------------------------------------------------ titles -- */
/* frontend/lib/news/home.ts displayTitle, with lib/news/sources.ts's names */
const PUBLICATION_NAMES = [
  'Anandabazar Patrika', 'Bartaman', 'Business Standard', 'Cricbuzz', 'Deccan Herald', 'ESPNcricinfo', 'Ei Samay',
  'Get Bengal', 'Goal', 'Hindustan Times', 'India Today', 'Khel Now', 'Millennium Post', 'Mint', 'NDTV', 'News18', 'PTI',
  'Sangbad Pratidin', 'Scroll', 'Sportstar', 'The Economic Times', 'The Hindu', 'The Indian Express',
  'The New Indian Express', 'The Statesman', 'The Telegraph', 'The Times of India',
]
const SITE_SUFFIXES = ['BookMyShow', 'Wikipedia', 'Tripadvisor', 'YouTube', 'Zomato', 'Kolkata Book Fair']
const HEAD_MIN = 12

/* A title as a person would write it: after a pipe is the site talking about
   itself; after a dash, only a publication or site name is trimmed. */
export function displayTitle(title: string, sourceName?: string | null) {
  let text = String(title || '').replace(/\s+/g, ' ').trim()
  const pipe = text.indexOf(' | ')
  if (pipe >= HEAD_MIN) text = text.slice(0, pipe).trim()
  const names = [...PUBLICATION_NAMES, ...SITE_SUFFIXES, ...(sourceName ? [sourceName] : [])].map((n) => n.toLowerCase())
  const dash = text.match(/^(.*\S)\s+[-–—]\s+([^-–—]{2,40})$/)
  if (dash && dash[1].length >= HEAD_MIN) {
    const tail = dash[2].trim().toLowerCase()
    if (names.includes(tail) || /^[\w-]+\.(com|in|org|net|co\.in)$/.test(tail)) text = dash[1]
  }
  return text
}
