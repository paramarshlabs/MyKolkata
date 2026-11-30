import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect } from 'react'
import { View } from 'react-native'
import { AlponaLoader } from '../../components/kit/brand'
import { Ground } from '../../components/kit/Ground'
import { completeSignIn } from '../../lib/auth'

/*
 * mykolkata://auth/callback?code=... — where Supabase sends the browser after
 * Google. On Android that deep link opens this screen, so it finishes the PKCE
 * exchange (shared with signInWithGoogle, so the code is used once) and goes home.
 * The root Gate then sends a signed-out user back to /login.
 */
export default function AuthCallback() {
  const { code } = useLocalSearchParams<{ code?: string }>()
  const router = useRouter()

  useEffect(() => {
    let active = true
    const finish = typeof code === 'string' && code ? completeSignIn(code) : Promise.resolve(null)
    finish.finally(() => {
      if (active) router.replace('/')
    })
    return () => {
      active = false
    }
  }, [code, router])

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Ground />
      <AlponaLoader label="Signing you in" />
    </View>
  )
}
