import { Image } from 'expo-image'
import { StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button, Failure, Loading, Screen, Title } from '../../components/ui'
import { useApi } from '../../components/useApi'
import { useAuth } from '../../lib/auth'
import { colors } from '../../lib/theme'

/* GET /api/ashtami-date/me needs the Bearer token, so it doubles as the proof the server accepts the app's session. */
export default function Profile() {
  const { session, signOut } = useAuth()
  const meta = session?.user.user_metadata ?? {}
  const { data, error, loading, reload } = useApi<{ profile: unknown | null }>('/ashtami-date/me')

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>Profile</Title>
        <View style={styles.row}>
          {meta.avatar_url ? <Image source={{ uri: meta.avatar_url }} style={styles.avatar} /> : null}
          <View>
            <Text style={styles.name}>{meta.full_name ?? meta.name ?? 'You'}</Text>
            <Text style={styles.muted}>{session?.user.email}</Text>
          </View>
        </View>
        <View style={styles.row}>
          {loading ? <Loading /> : error ? <Failure message={error} onRetry={reload} /> : (
            <Text style={styles.muted}>Ashtami Date: {data?.profile ? 'profile set up' : 'not set up yet'}</Text>
          )}
        </View>
        <View style={styles.row}>
          <Button label="Sign out" onPress={signOut} />
        </View>
      </SafeAreaView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  name: { color: colors.pop, fontSize: 18, fontWeight: '600' },
  muted: { color: colors.ash, fontSize: 14 },
})
