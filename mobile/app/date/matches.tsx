import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { Failure, Loading, Screen, Title } from '../../components/ui'
import { ashtami, type MatchView } from '../../lib/ashtami'
import { colors } from '../../lib/theme'

/*
 * Your matches: the waiting ones (somebody's move, the clock running) and the
 * open ones (a conversation going). Twin of
 * frontend/app/(main)/experience/swipe/matches/page.tsx.
 */
export default function Matches() {
  const router = useRouter()
  const [matches, setMatches] = useState<MatchView[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { matches } = await ashtami.matches()
      setMatches(matches)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }, [])

  useFocusEffect(useCallback(() => { void load() }, [load]))

  const until = (iso: string | null) => {
    if (!iso) return null
    const ms = new Date(iso).getTime() - Date.now()
    if (ms <= 0) return 'closing'
    const hours = Math.floor(ms / 3_600_000)
    const minutes = Math.round((ms % 3_600_000) / 60_000)
    return hours > 0 ? `${hours}h ${minutes}m left` : `${minutes}m left`
  }

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>Your matches</Title>
        {loading && !matches ? <Loading /> : error ? <Failure message={error} onRetry={load} /> : (
          <FlatList
            data={matches ?? []}
            keyExtractor={(m) => m.id}
            refreshing={loading}
            onRefresh={load}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>No matches yet.</Text>
                <Text style={styles.muted}>They land here when two people like each other.</Text>
              </View>
            }
            renderItem={({ item }) => (
              <Pressable style={styles.row} onPress={() => router.push(`/date/chat/${item.id}`)}>
                {item.them.photo ? <Image source={{ uri: item.them.photo }} style={styles.avatar} contentFit="cover" /> : <View style={[styles.avatar, { backgroundColor: colors.bordeaux }]} />}
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.name}>{item.them.firstName}{item.them.age ? `, ${item.them.age}` : ''}</Text>
                  <Text style={styles.meta}>{item.plan.pandal} · {item.plan.night}</Text>
                  {item.lastMessage ? (
                    <Text style={styles.preview} numberOfLines={1}>{item.lastMessage.mine ? 'You: ' : ''}{item.lastMessage.body}</Text>
                  ) : (
                    <Text style={styles.preview}>
                      {item.status === 'waiting'
                        ? item.firstMove === 'you' ? 'The first word is yours.' : item.firstMove === 'them' ? 'Their move.' : 'Either of you can write first.'
                        : 'Say hello.'}
                    </Text>
                  )}
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  {item.status === 'waiting' && item.expiresAt ? <Text style={styles.clock}>{until(item.expiresAt)}</Text> : null}
                  {item.unread ? <View style={styles.unreadDot} /> : null}
                </View>
              </Pressable>
            )}
          />
        )}
      </SafeAreaView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', padding: 32, gap: 8 },
  emptyTitle: { color: colors.pop, fontSize: 18, fontWeight: '700' },
  muted: { color: colors.ash, fontSize: 14, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: colors.slate, borderRadius: 16, marginHorizontal: 16, marginBottom: 10, padding: 12 },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  name: { color: colors.pop, fontSize: 17, fontWeight: '700' },
  meta: { color: colors.taxi, fontSize: 12 },
  preview: { color: colors.ash, fontSize: 14 },
  clock: { color: colors.taxi, fontSize: 12 },
  unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.crimson },
})
