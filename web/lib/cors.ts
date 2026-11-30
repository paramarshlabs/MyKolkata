import { NextResponse, type NextRequest } from 'next/server'

/*
 * CORS for /api, for the Expo client. Native apps send no Origin header and are
 * not subject to CORS; this exists for the Expo web build and local dev.
 *
 * An allow-list, never "*": MOBILE_ALLOWED_ORIGINS, comma-separated exact
 * origins (e.g. "https://app.example.com,http://localhost:8081"). Unset means
 * no cross-origin browser may call the API, which is the safe default.
 * Credentials are never allowed: the app authenticates with a Bearer token in
 * the Authorization header, not cookies, so a foreign page cannot ride a
 * visitor's cookie session.
 */

const allowed = () =>
  (process.env.MOBILE_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean)

function corsHeaders(request: NextRequest): Record<string, string> | null {
  const origin = request.headers.get('origin')
  if (!origin || !allowed().includes(origin)) return null
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization,Content-Type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  }
}

export function corsPreflight(request: NextRequest): NextResponse {
  const headers = corsHeaders(request)
  return new NextResponse(null, { status: headers ? 204 : 403, headers: headers ?? undefined })
}

export function applyCors(request: NextRequest, response: NextResponse): NextResponse {
  const headers = corsHeaders(request)
  if (headers) Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value))
  else if (request.headers.get('origin')) response.headers.append('Vary', 'Origin')
  return response
}
