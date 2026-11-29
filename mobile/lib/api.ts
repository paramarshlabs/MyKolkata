import { API_URL } from './env'
import { supabase } from './supabase'

/*
 * Talks to the Next.js route handlers (frontend/app/api). The access token goes
 * in the Authorization header; the server verifies it (frontend/lib/auth.ts).
 * Public catalogue routes work without one, personal routes answer 401.
 */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession() /* refreshes an expired token first */
  const token = data.session?.access_token
  let res: Response
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    })
  } catch {
    throw new ApiError(0, 'No signal. Try again in a bit.')
  }
  const body = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401) await supabase.auth.signOut() /* token rejected: back to sign-in */
    throw new ApiError(res.status, (body && typeof body.message === 'string' && body.message) || 'Something went wrong.')
  }
  return body as T
}
