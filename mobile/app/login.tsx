import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '../components/ui'
import { configured } from '../lib/env'
import { useAuth } from '../lib/auth'
import { colors } from '../lib/theme'

export default function Login() {
  const { signInWithGoogle } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function go() {
    setBusy(true)
    setError(null)
    setError(await signInWithGoogle())
    setBusy(false)
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.body}>
        <Text style={styles.brand}>MyKolkata</Text>
        <Text style={styles.bangla}>আমার শহর, আমার ভালোবাসা</Text>
        <Text style={styles.lede}>Sign in and pick up where you left the city.</Text>
        <Button label={busy ? 'Opening Google…' : 'Sign in with Google'} onPress={go} disabled={busy || !configured} />
        {!configured ? <Text style={styles.error}>App not configured: set the EXPO_PUBLIC_* values (see .env.example).</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
      <Text style={styles.footer}>Created with {'<3'} by Paramarsh Labs</Text>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.obsidian },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  brand: { color: colors.pop, fontSize: 40, fontWeight: '800' },
  bangla: { color: colors.taxi, fontSize: 16 },
  lede: { color: colors.ash, fontSize: 15, textAlign: 'center', marginBottom: 8 },
  error: { color: colors.crimson, textAlign: 'center' },
  footer: { color: colors.ash, textAlign: 'center', paddingBottom: 12, fontSize: 12 },
})
