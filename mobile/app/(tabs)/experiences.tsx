import { Image, type ImageContentPosition } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { Sprig } from '../../components/kit/brand'
import { T } from '../../components/kit/T'
import { Page } from '../../components/shell/Page'
import { colors, edge, fonts, shadow } from '../../lib/theme'

/*
 * /experience, natively (frontend/app/(main)/experience/page.tsx and
 * styles/Experiences.module.css at phone width): two cards a row, each the
 * swipe card at rest. Live ones link; the rest say "Coming soon".
 */

type Feature = {
  title: string
  kicker: string
  description: string
  /* no href: not built yet, and the card says so instead of linking */
  href?: string
  image: number
  /* where the 16:10 crop sits, for artwork that isn't centred */
  position?: ImageContentPosition
  facts: [label: string, value: string][]
  badge?: string
}

const at = (top: string) => ({ left: '50%', top }) as ImageContentPosition

const FEATURES: Feature[] = [
  {
    title: 'Pujo Personality Map',
    kicker: 'Thirteen questions',
    description: 'Discover your Pujo personality, see your personalized map, and share it with friends.',
    href: '/experience/personality',
    image: require('../../assets/experiences/pers_map.webp'),
    position: at('94%'),
    facts: [['How', 'Quiz'], ['Then', 'Your map']],
    badge: 'New for Pujo',
  },
  {
    title: 'Find Your Ashtami Date',
    kicker: 'Swipe, match, pick a pandal',
    description: 'Someone to go pandal-hopping with on Ashtami. Swipe, match, and the plan comes with it: one pandal, one time.',
    href: '/date',
    image: require('../../assets/experiences/ashtami.webp'),
    /* the top of the poster: its calendar lower down shows 2025's dates */
    position: at('0%'),
    facts: [['How', 'Swipe'], ['For', '18 and over']],
    badge: '18+',
  },
  {
    title: 'Tune Into Pujo',
    kicker: 'Your music, your night',
    description: 'Find the Pujo night that matches your sound.',
    image: require('../../assets/experiences/spotify.webp'),
    position: at('74%'),
    facts: [['With', 'Spotify'], ['Finds', 'Your Pujo night']],
  },
  {
    title: 'Kolkata Wrapped',
    kicker: 'Your month, your year',
    description: 'Get your monthly/yearly Kolkata recap of places, spending, people, and personality.',
    image: require('../../assets/experiences/street.jpg'),
    facts: [['Every', 'Month or year'], ['Covers', 'Places, people']],
  },
  {
    title: 'Kolkata Personality Test',
    kicker: 'Your city archetype',
    description: 'Discover your Kolkata archetype and get a personalized city map and route.',
    image: require('../../assets/experiences/hwh.jpg'),
    facts: [['How', 'Quiz'], ['Then', 'Your route']],
  },
  {
    title: 'Bari Firte Paroni Toh Ki?',
    kicker: 'Kolkata, wherever you are',
    description: 'Find Bengalis near you and celebrate Kolkata together, wherever you are.',
    image: require('../../assets/experiences/hero-bg.jpg'),
    facts: [['Finds', 'Bengalis near you'], ['Where', 'Anywhere']],
  },
]

export default function Experiences() {
  const rows: Feature[][] = []
  for (let i = 0; i < FEATURES.length; i += 2) rows.push(FEATURES.slice(i, i + 2))
  return (
    <Page>
      <View style={{ paddingHorizontal: edge }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Sprig size={38} />
          <T variant="h2">Experiences</T>
        </View>
        <T variant="caption" style={{ marginTop: 8 }}>Different ways into the city. Pick one to start; more are on the way.</T>

        <View style={s.grid}>
          {rows.map((row, i) => (
            <View key={i} style={s.row}>
              {row.map((feature) => <Card key={feature.title} feature={feature} />)}
            </View>
          ))}
        </View>
      </View>
    </Page>
  )
}

function Card({ feature }: { feature: Feature }) {
  const router = useRouter()
  const live = Boolean(feature.href)
  return (
    <Pressable
      style={({ pressed }) => [s.card, pressed && live && { borderColor: 'rgba(242,241,237,0.2)' }]}
      disabled={!live}
      onPress={() => feature.href && router.push(feature.href as never)}
      accessibilityRole={live ? 'link' : undefined}
      accessibilityLabel={live ? undefined : `${feature.title}, coming soon`}
    >
      <View style={s.media}>
        <Image source={feature.image} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={feature.position ?? 'center'} />
        {/* not built yet: the same card, quieter (the web desaturates and dims it) */}
        {!live ? <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(13,16,18,0.22)' }]} /> : null}
        <LinearGradient
          style={StyleSheet.absoluteFill}
          colors={['rgba(20,24,25,0)', 'rgba(38,10,14,0.14)', 'rgba(20,24,25,0.9)']}
          locations={[0.36, 0.6, 1]}
        />
        {feature.badge || !live ? (
          <View style={s.badge}><T style={s.badgeText}>{live ? feature.badge! : 'Coming soon'}</T></View>
        ) : null}
      </View>
      <View style={s.body}>
        <T style={s.title}>{feature.title}</T>
        <T style={s.kicker}>{feature.kicker}</T>
        <T style={s.bio} numberOfLines={3}>{feature.description}</T>
        <View style={s.ratings}>
          {feature.facts.map(([label, value]) => (
            <T key={label} style={s.fact}>{label} <T style={[s.fact, { color: colors.white }]}>{value}</T></T>
          ))}
        </View>
      </View>
    </Pressable>
  )
}

const s = StyleSheet.create({
  grid: { marginTop: 32, gap: 12 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'stretch' },
  card: {
    flex: 1, minWidth: 0, overflow: 'hidden', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)',
    backgroundColor: colors.ink, ...shadow.panel,
  },
  media: { aspectRatio: 16 / 10, backgroundColor: colors.slate, overflow: 'hidden' },
  badge: {
    position: 'absolute', top: 8, left: 8, paddingVertical: 2, paddingHorizontal: 8, borderRadius: 999,
    backgroundColor: 'rgba(13,16,18,0.78)', borderWidth: 1, borderColor: 'rgba(242,241,237,0.18)',
  },
  badgeText: { fontSize: 11, lineHeight: 16, letterSpacing: 0.22, color: colors.white },
  body: { flex: 1, paddingTop: 4, paddingHorizontal: 12, paddingBottom: 12 },
  title: { fontFamily: fonts.display, fontSize: 18, lineHeight: 20.7, letterSpacing: -0.18, color: colors.white },
  kicker: { fontSize: 12, lineHeight: 18, letterSpacing: 0.24, color: colors.ash, marginTop: 4 },
  bio: { fontSize: 13, lineHeight: 18.85, letterSpacing: 0.13, color: colors.pearl, marginTop: 8, marginBottom: 12 },
  ratings: { marginTop: 'auto', paddingTop: 8, gap: 2, borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.08)' },
  fact: { fontSize: 12, lineHeight: 18, letterSpacing: 0.24, color: colors.ash },
})
