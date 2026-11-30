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

/*
 * On Android the OAuth redirect (mykolkata://auth/callback?code=...) reaches the
 * app twice: as the result of openAuthSessionAsync and as a deep link that
 * Expo Router opens at app/auth/callback. A PKCE code can be exchanged only
 * once, so both paths share this single in-flight exchange per code.
 */
const exchanges = new Map<string, Promise<string | null>>()

export function completeSignIn(code: string): Promise<string | null> {
  let pending = exchanges.get(code)
  if (!pending) {
    pending = supabase.auth
      .exchangeCodeForSession(code)
      .then(({ error }) => (error ? 'That sign-in did not go through. Try again.' : null))
    exchanges.set(code, pending)
  }
  return pending
}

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
    /* cancelled, or (Android) dismissed because the deep link took over: app/auth/callback finishes it */
    if (result.type !== 'success') return null

    const code = new URL(result.url).searchParams.get('code')
    if (!code) return 'That sign-in did not go through. Try again.'
    return completeSignIn(code)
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
