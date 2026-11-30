import { NextResponse } from 'next/server'
import { toClientIndex } from '@/lib/pujo/client'
import { loadPujoIndex } from '@/lib/pujo/pandals'

export const dynamic = 'force-dynamic'

/*
 * The Pujo index as the mobile app needs it: every pujo with its pin, the
 * areas, the Metro stations, landmarks and help points. The same shape the
 * web page renders from (app/(main)/pujo/page.tsx), served to the phone;
 * addresses and merged slugs stay on the server either way.
 */
export async function GET() {
  try {
    const index = await loadPujoIndex()
    return NextResponse.json(toClientIndex(index), {
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' },
    })
  } catch (error) {
    console.error('[api/pujo/index] the index did not load', error)
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 })
  }
}
