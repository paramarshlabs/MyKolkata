import { useRouter } from 'expo-router'
import { Image } from 'expo-image'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button, Failure, Loading, Screen, Title } from '../../components/ui'
import { useApi } from '../../components/useApi'
import { useAuth } from '../../lib/auth'
import { colors } from '../../lib/theme'

/* GET /api/ashtami-date/me needs the Bearer token, so it doubles as the proof the server accepts the app's session. */
export default function Profile() {
  const router = useRouter()
  const { session, signOut } = useAuth()
  const meta = session?.user.user_metadata ?? {}
  const { data, error, loading, reload } = useApi<{ profile: { complete?: boolean } | null }>('/ashtami-date/me')

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>Profile</Title>
        <ScrollView>
          <View style={styles.row}>
            {meta.avatar_url ? <Image source={{ uri: meta.avatar_url }} style={styles.avatar} /> : null}
            <View>
              <Text style={styles.name}>{meta.full_name ?? meta.name ?? 'You'}</Text>
              <Text style={styles.muted}>{session?.user.email}</Text>
            </View>
          </View>
          <View style={styles.row}>
            {loading ? <Loading /> : error ? <Failure message={error} onRetry={reload} /> : (
              <Text style={styles.muted}>Ashtami Date: {data?.profile ? (data.profile.complete ? 'in the deck' : 'card not finished') : 'not set up yet'}</Text>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.h2}>Experiences</Text>
            <Pressable style={styles.action} onPress={() => router.push('/experience/personality')}>
              <Text style={styles.actionTitle}>Pujo Personality Map</Text>
              <Text style={styles.muted}>Thirteen questions, your archetype, your Pujo planned.</Text>
            </Pressable>
            <Pressable style={styles.action} onPress={() => router.push('/date')}>
              <Text style={styles.actionTitle}>Find your Ashtami date</Text>
              <Text style={styles.muted}>Someone to go pandal-hopping with. 18+, one season.</Text>
            </Pressable>
            <Pressable style={styles.action} onPress={() => router.push('/experience/archetypes')}>
              <Text style={styles.actionTitle}>The nine</Text>
              <Text style={styles.muted}>Every Pujo personality, quiz or no quiz.</Text>
            </Pressable>
            <Pressable style={styles.action} onPress={() => router.push('/experience')}>
              <Text style={styles.actionTitle}>All experiences</Text>
              <Text style={styles.muted}>What’s live and what’s coming.</Text>
            </Pressable>
          </View>

          <View style={styles.row}>
            <Button label="Sign out" onPress={signOut} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  name: { color: colors.pop, fontSize: 18, fontWeight: '600' },
  muted: { color: colors.ash, fontSize: 14 },
  section: { paddingHorizontal: 16, paddingVertical: 8, gap: 10 },
  h2: { color: colors.pop, fontSize: 18, fontWeight: '700', marginBottom: 2 },
  action: { backgroundColor: colors.slate, borderRadius: 14, padding: 14, gap: 2 },
  actionTitle: { color: colors.pearl, fontSize: 16, fontWeight: '600' },
})
