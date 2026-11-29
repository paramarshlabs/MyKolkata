import type { Session } from '@supabase/supabase-js'
import * as Linking from 'expo-linking'
import * as WebBrowser from 'expo-web-browser'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AppState } from 'react-native'
import { supabase } from './supabase'

WebBrowser.maybeCompleteAuthSession()

type AuthState = {
  session: Session | null
  loading: boolean
  signInWithGoogle: () => Promise<string | null>
  signOut: () => Promise<void>
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    /* refresh only while the app is in the foreground */
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') supabase.auth.startAutoRefresh()
      else supabase.auth.stopAutoRefresh()
    })
    return () => {
      data.subscription.unsubscribe()
      app.remove()
    }
  }, [])

  /* Google through Supabase, PKCE: the browser returns to mykolkata://auth/callback?code=... */
  const signInWithGoogle = useCallback(async () => {
    const redirectTo = Linking.createURL('auth/callback')
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    })
    if (error || !data.url) return error?.message ?? 'Could not start Google sign-in.'

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo)
    if (result.type !== 'success') return null /* cancelled */

    const code = new URL(result.url).searchParams.get('code')
    if (!code) return 'That sign-in did not go through. Try again.'
    const exchanged = await supabase.auth.exchangeCodeForSession(code)
    return exchanged.error ? 'That sign-in did not go through. Try again.' : null
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const value = useMemo(() => ({ session, loading, signInWithGoogle, signOut }), [session, loading, signInWithGoogle, signOut])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const value = useContext(Ctx)
  if (!value) throw new Error('useAuth outside AuthProvider')
  return value
}
