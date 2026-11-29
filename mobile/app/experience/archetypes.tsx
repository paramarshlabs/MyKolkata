import { useRouter } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Screen, Title } from '../../components/ui'
import { colors } from '../../lib/theme'
import { ARCHETYPES } from '../../lib/personality/config'
import { CONTENT, PALETTES } from '../../lib/personality/content'

/* The nine, as on /experience/archetypes: each one a card into its page. */
export default function Archetypes() {
  const router = useRouter()
  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>The nine</Title>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Text style={styles.muted}>Every Pujo personality, whether you’ve taken the quiz or not.</Text>
          {ARCHETYPES.map((archetype) => {
            const content = CONTENT[archetype.id]
            const palette = PALETTES[archetype.id]
            return (
              <Pressable
                key={archetype.id}
                style={[styles.card, { backgroundColor: palette?.ground ?? colors.slate }]}
                onPress={() => router.push(`/experience/archetype/${archetype.id}`)}
              >
                <Text style={styles.name}>{content.name}</Text>
                <Text style={styles.bn}>{content.bn} · {content.bnGloss}</Text>
                <Text style={styles.tagline}>{content.tagline}</Text>
                <Text style={styles.hour}>{content.hour}</Text>
              </Pressable>
            )
          })}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  muted: { color: colors.ash, fontSize: 14 },
  card: { borderRadius: 20, padding: 20, gap: 4 },
  name: { color: colors.pop, fontSize: 24, fontWeight: '800' },
  bn: { color: colors.pearl, fontSize: 14 },
  tagline: { color: colors.pearl, fontSize: 15, fontStyle: 'italic', marginTop: 4 },
  hour: { color: colors.taxi, fontSize: 13, marginTop: 6 },
})
