import { useEffect, useState } from 'react'
import { ApiError } from '../../lib/api'
import { ZONES, type MatchView, type Night, type SocialKind, type ZoneId } from '../../lib/ashtami'

/*
 * The parts of Find your Ashtami date the screens share that lib/ashtami.ts
 * doesn't carry: the nights' dates (frontend/lib/pujo.ts), the countdown,
 * and the feature's sentences (frontend/components/ashtami-date/shared.tsx).
 */

/* Durga Puja 2026, as frontend/lib/pujo.ts has it. Saptami runs over two dates. */
export const NIGHT_DAYS: Record<Night, { bn: string; iso: string; lastIso?: string }> = {
  saptami: { bn: 'সপ্তমী', iso: '2026-10-17T00:00:00+05:30', lastIso: '2026-10-18T00:00:00+05:30' },
  ashtami: { bn: 'অষ্টমী', iso: '2026-10-19T00:00:00+05:30' },
  navami: { bn: 'নবমী', iso: '2026-10-20T00:00:00+05:30' },
  dashami: { bn: 'দশমী', iso: '2026-10-21T00:00:00+05:30' },
}
export const ASHTAMI_ISO = NIGHT_DAYS.ashtami.iso

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
/* the date in Kolkata, whatever the phone's zone: IST is a fixed +5:30 */
const ist = (iso: string) => new Date(new Date(iso).getTime() + 330 * 60_000)

/* "19 oct", or "17–18 oct" for a night over two dates (formatPujoDay, lowercased as the tickets show it) */
export function pujoDay(night: Night) {
  const day = NIGHT_DAYS[night]
  const first = ist(day.iso)
  const last = day.lastIso ? ist(day.lastIso) : null
  const month = MONTHS[(last ?? first).getUTCMonth()]
  return last ? `${first.getUTCDate()}–${last.getUTCDate()} ${month}` : `${first.getUTCDate()} ${month}`
}

export const zoneLabel = (id: ZoneId) => ZONES.find((z) => z.id === id)?.label ?? id

export function socialUrl(kind: SocialKind, handle: string): string {
  return kind === 'instagram'
    ? `https://www.instagram.com/${encodeURIComponent(handle)}/`
    : `https://www.snapchat.com/add/${encodeURIComponent(handle)}`
}

type Left = { d: number; h: number; m: number; s: number; done: boolean }

/* the web's useCountdown: ticks each second, done once it's passed */
export function useCountdown(iso: string) {
  const [left, setLeft] = useState<Left | null>(null)
  useEffect(() => {
    const target = new Date(iso).getTime()
    const tick = () => {
      const ms = target - Date.now()
      if (ms <= 0) return setLeft({ d: 0, h: 0, m: 0, s: 0, done: true })
      setLeft({ d: Math.floor(ms / 86400000), h: Math.floor(ms / 3600000) % 24, m: Math.floor(ms / 60000) % 60, s: Math.floor(ms / 1000) % 60, done: false })
    }
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [iso])
  return left
}

/* "18 hours left", counted up so the last hour still says so */
export function timeLeft(iso: string | null, now = Date.now()): string {
  if (!iso) return ''
  const ms = new Date(iso).getTime() - now
  if (ms <= 0) return 'no time left'
  const hours = Math.ceil(ms / 3_600_000)
  return hours <= 1 ? 'under an hour left' : `${hours} hours left`
}

/* who writes first, in words, from one person's side */
export function firstMoveLine(match: MatchView, now = Date.now()): string {
  if (match.status === 'open') return 'you’re talking. messages vanish 24 hours after they’re sent.'
  const left = timeLeft(match.expiresAt, now)
  if (match.firstMove === 'you') return `you make the first move. ${left}.`
  if (match.firstMove === 'them') return `${match.them.firstName} makes the first move. ${left}.`
  return `either of you can go first. ${left}, or it fades.`
}

/*
 * A failed call, in the feature's voice (frontend/components/ashtami-date/api.ts):
 * the server's own message when it sent one, else a plain line. No signal at
 * a pandal is normal, so that says so.
 */
export function failure(e: unknown): { status: number; message: string } {
  const status = e instanceof ApiError ? e.status : 0
  if (status === 0) return { status, message: 'no signal. try again when you have a bar or two.' }
  const said = e instanceof Error ? e.message : ''
  if (said && said !== 'Something went wrong.') return { status, message: said }
  return { status, message: status === 401 ? 'sign in again to carry on.' : 'something went wrong. try again.' }
}
