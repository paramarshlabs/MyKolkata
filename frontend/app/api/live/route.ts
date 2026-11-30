import { NextResponse } from 'next/server'
import { CATALOGUE_CACHE_CONTROL } from '@/lib/catalogue/list'
import { loadLive } from '@/lib/live/server'

/* The live feeds /home renders server-side (sky, adda, searching, tonight,
   youtube, cricket, on-this-day), for the Expo app's Home: the same
   { [key]: { payload, fetchedAt } } snapshot HomeView reads. Public city data
   (Reddit threads, Google Trends, weather); never throws — no feeds is {}. */
export const maxDuration = 60

export async function GET() {
  const live = await loadLive()
  return NextResponse.json(live, { headers: { 'Cache-Control': CATALOGUE_CACHE_CONTROL } })
}
