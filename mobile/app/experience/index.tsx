import { useRouter } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Screen, Title } from '../../components/ui'
import { colors } from '../../lib/theme'

/*
 * /experience, natively: the door into each experience. Live ones link; the
 * rest say so, as the web page does.
 */
const FEATURES = [
  {
    title: 'Pujo Personality Map',
    kicker: 'Thirteen questions',
    description: 'Discover your Pujo personality, see your personalized map, and share it with friends.',
    href: '/experience/personality',
  },
  {
    title: 'Find your Ashtami date',
    kicker: 'One Pujo season',
    description: 'Someone to go pandal-hopping with on Ashtami. 18 and over, opt-in, gone after Dashami.',
    href: '/date',
  },
  {
    title: 'The nine',
    kicker: 'Every archetype',
    description: 'Read about all nine Pujo personalities, quiz or no quiz.',
    href: '/experience/archetypes',
  },
  {
    title: 'Kolkata Wrapped',
    kicker: 'Coming next',
    description: 'Your year in the city, wrapped.',
  },
  {
    title: 'Bengalis near you',
    kicker: 'Coming next',
    description: 'Find your people, wherever Pujo finds you.',
  },
] as const

export default function Experience() {
  const router = useRouter()
  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>Experiences</Title>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          {FEATURES.map((feature) => (
            <Pressable
              key={feature.title}
              style={styles.card}
              disabled={!('href' in feature)}
              onPress={() => 'href' in feature && feature.href && router.push(feature.href)}
            >
              <Text style={styles.kicker}>{feature.kicker}</Text>
              <Text style={styles.title}>{feature.title}</Text>
              <Text style={styles.description}>{feature.description}</Text>
              {'href' in feature ? <Text style={styles.go}>Open →</Text> : <Text style={styles.soon}>Coming soon</Text>}
            </Pressable>
          ))}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.slate, borderRadius: 20, padding: 20, gap: 6 },
  kicker: { color: colors.taxi, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
  title: { color: colors.pop, fontSize: 20, fontWeight: '700' },
  description: { color: colors.ash, fontSize: 14, lineHeight: 20 },
  go: { color: colors.taxi, fontSize: 14, marginTop: 4 },
  soon: { color: colors.ash, fontSize: 13, marginTop: 4, fontStyle: 'italic' },
})
