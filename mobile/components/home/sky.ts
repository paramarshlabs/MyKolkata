import { kolkataMinutes } from './when'

/*
 * The hero's line about the sky, worked out rather than fetched: sunrise,
 * sunset and the moon's phase (frontend/lib/home/astro.ts and sky.ts). The web
 * adds the weather and the air from its live sky feed; no API route serves
 * that feed yet, so — as the web does when the feed is missing — the line
 * simply leaves them out, and the hero is never the rain photograph.
 */

const KOLKATA = { lat: 22.5726, lon: 88.3639 }
const IST_MINUTES = 330
const RAD = Math.PI / 180

function dayOfYear(date: Date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  return Math.floor((date.getTime() - start) / 86_400_000)
}

/* NOAA's solar equations: minutes after midnight, Kolkata time */
export function sunTimes(date: Date = new Date(), { lat, lon } = KOLKATA) {
  const local = new Date(date.getTime() + IST_MINUTES * 60_000)
  const gamma = (2 * Math.PI / 365) * (dayOfYear(local) - 1)
  const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma))
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) - 0.006758 * Math.cos(2 * gamma)
    + 0.000907 * Math.sin(2 * gamma) - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma)
  const cosH = Math.cos(90.833 * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) - Math.tan(lat * RAD) * Math.tan(decl)
  const ha = Math.acos(Math.min(1, Math.max(-1, cosH))) / RAD
  const noon = 720 - 4 * lon - eqTime + IST_MINUTES
  return { sunrise: Math.round(noon - 4 * ha), sunset: Math.round(noon + 4 * ha) }
}

export function formatMinutes(minutes: number) {
  const h = Math.floor(minutes / 60) % 24
  const m = minutes % 60
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}

/* a known new moon (6 January 2000, 18:14 UTC) and the mean synodic month */
const NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14)
const SYNODIC_DAYS = 29.530588853

export function moonName(date: Date = new Date()) {
  const days = (date.getTime() - NEW_MOON_MS) / 86_400_000
  const phase = (((days / SYNODIC_DAYS) % 1) + 1) % 1
  return phase < 0.04 || phase > 0.96 ? 'new moon'
    : phase < 0.22 ? 'waxing crescent'
    : phase < 0.28 ? 'first quarter'
    : phase < 0.46 ? 'waxing gibbous'
    : phase < 0.54 ? 'full moon'
    : phase < 0.72 ? 'waning gibbous'
    : phase < 0.78 ? 'last quarter'
    : 'waning crescent'
}

export type HeroMood = 'day' | 'night'

export function skyReport(now: Date = new Date()): { sentence: string; mood: HeroMood } {
  const { sunrise, sunset } = sunTimes(now)
  const minutes = kolkataMinutes(now)
  const dark = minutes >= sunset + 30 || minutes < sunrise - 20
  const moon = moonName(now)
  const sentence = !dark && minutes < sunset ? `Sunset ${formatMinutes(sunset)}.`
    : dark && minutes < sunrise ? `Sunrise ${formatMinutes(sunrise)}.`
    : moon === 'new moon' ? 'No moon tonight.' : `A ${moon} tonight.`
  return { sentence, mood: dark ? 'night' : 'day' }
}
