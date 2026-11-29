import { useLocalSearchParams, useRouter } from 'expo-router'
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button, Screen, Title } from '../../../components/ui'
import { colors } from '../../../lib/theme'
import { isArchetypeId } from '../../../lib/personality/config'
import { CONTENT, PALETTES, peopleFor, sentence } from '../../../lib/personality/content'
import { RECOMMENDATIONS, listenUrl, mapsUrl } from '../../../lib/personality/recommendations'

/* One archetype, read like a story: the twin of /experience/archetypes/[id]. */
export default function Archetype() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  if (!isArchetypeId(id)) {
    return (
      <Screen>
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <Title>The nine</Title>
          <Text style={styles.muted}>That isn’t one of the nine.</Text>
        </SafeAreaView>
      </Screen>
    )
  }
  const content = CONTENT[id]
  const palette = PALETTES[id]
  const recs = RECOMMENDATIONS[id]
  const people = peopleFor(id)

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
          <View style={[styles.hero, { backgroundColor: palette?.ground ?? colors.slate }]}>
            <Text style={styles.name}>{content.name}</Text>
            <Text style={styles.bn}>{content.bn} · {content.bnGloss}</Text>
            <Text style={styles.tagline}>{content.tagline}</Text>
            <Text style={styles.hour}>{content.hour}</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.body}>{sentence(content.philosophy)}</Text>
            <Text style={styles.body}>{sentence(content.belief)}</Text>
            <Text style={styles.body}>{sentence(content.difference)}</Text>
          </View>

          {content.lore.length ? (
            <View style={styles.section}>
              <Text style={styles.h2}>The lore</Text>
              {content.lore.map((line, i) => <Text key={i} style={styles.body}>· {line}</Text>)}
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.h2}>In the light</Text>
            <Text style={styles.body}>{content.light}</Text>
            <Text style={styles.h2}>In the shadow</Text>
            <Text style={styles.body}>{content.shadow}</Text>
          </View>

          {content.says.length ? (
            <View style={styles.section}>
              <Text style={styles.h2}>Says things like</Text>
              {content.says.map((say, i) => <Text key={i} style={styles.say}>“{say}”</Text>)}
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.h2}>The Pujo, planned</Text>
            {recs.routes.map((route) => (
              <View key={route.id} style={styles.route}>
                <Text style={styles.routeTitle}>{route.title}</Text>
                <Text style={styles.meta}>{route.when} · {route.zone}</Text>
                {route.stops.map((stop, i) => (
                  <Pressable key={`${route.id}-${i}`} onPress={() => Linking.openURL(mapsUrl(stop.name, stop.area))}>
                    <Text style={styles.stop}>{i + 1}. {stop.name} <Text style={styles.mutedSmall}>({stop.area})</Text></Text>
                  </Pressable>
                ))}
              </View>
            ))}
            <Pressable onPress={() => Linking.openURL(listenUrl(recs.playlist.name))}>
              <Text style={styles.link}>♪ {recs.playlist.name} — listen</Text>
            </Pressable>
          </View>

          <View style={styles.section}>
            <Text style={styles.h2}>Their people</Text>
            {(['kin', 'complement', 'spark'] as const).map((kind) =>
              people[kind].length ? (
                <Text key={kind} style={styles.body}>
                  {kind === 'kin' ? 'The same Pujo' : kind === 'complement' ? 'A good fit' : 'Opposites, the fun kind'}: {people[kind].map((p) => CONTENT[p].name).join(', ')}
                </Text>
              ) : null,
            )}
          </View>

          <View style={[styles.section, { gap: 12 }]}>
            <Button label="Take the quiz" onPress={() => router.push('/experience/personality')} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  hero: { margin: 16, borderRadius: 24, padding: 24, gap: 4 },
  name: { color: colors.pop, fontSize: 32, fontWeight: '800' },
  bn: { color: colors.pearl, fontSize: 15 },
  tagline: { color: colors.pearl, fontSize: 16, fontStyle: 'italic', marginTop: 6 },
  hour: { color: colors.taxi, fontSize: 13, marginTop: 6 },
  section: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  h2: { color: colors.pop, fontSize: 19, fontWeight: '700' },
  body: { color: colors.pearl, fontSize: 15, lineHeight: 22 },
  say: { color: colors.pearl, fontSize: 15, fontStyle: 'italic' },
  meta: { color: colors.taxi, fontSize: 13 },
  route: { backgroundColor: colors.slate, borderRadius: 16, padding: 14, gap: 6 },
  routeTitle: { color: colors.pop, fontSize: 16, fontWeight: '700' },
  stop: { color: colors.pearl, fontSize: 15, marginTop: 4 },
  muted: { color: colors.ash, fontSize: 14, paddingHorizontal: 16 },
  mutedSmall: { color: colors.ash, fontSize: 12 },
  link: { color: colors.taxi, fontSize: 15, marginTop: 8 },
})
