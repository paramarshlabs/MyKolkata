import { useRouter } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { CONTENT, KIND_LABELS, pairCopy } from '../../lib/personality/content'
import { pujoSync, SYNC_COMPONENTS, type SyncComponent } from '../../lib/personality/sync'
import type { ShareCard } from '../../lib/personality/token'
import { colors, fonts } from '../../lib/theme'
import { T } from '../kit/T'
import { Sigil } from './Sigil'

type Props = { you: Pick<ShareCard, 'primary' | 'vector'>; them: Pick<ShareCard, 'primary' | 'vector'>; themLabel?: string }

/* Two Pujos side by side (frontend/components/pujo-personality/Compare.tsx). Pujo Sync
   measures how much of one Pujo night both would enjoy, and says so: nothing more. */
export function Compare({ you, them, themLabel = 'Your friend' }: Props) {
  const router = useRouter()
  const sync = pujoSync(you, them)
  const pair = pairCopy(you.primary, them.primary)
  const percent = Math.round(sync.match * 100)
  return (
    <View>
      <View style={s.faces}>
        {([['You', you.primary], [themLabel, them.primary]] as const).map(([who, id]) => (
          <Pressable key={who} onPress={() => router.push(`/experience/archetype/${id}` as never)} style={({ pressed }) => [s.face, pressed && { borderColor: 'rgba(242,241,237,0.3)' }]}>
            <Sigil id={id} size={64} />
            <T style={s.who}>{who}</T>
            <T noBn style={s.name}>{CONTENT[id].name}</T>
            <T bn noBn style={s.bn}>{CONTENT[id].bn}</T>
          </Pressable>
        ))}
      </View>
      <T style={s.kind}>{KIND_LABELS[pair.kind]}</T>
      <T variant="h2">{pair.headline}</T>
      <T variant="bodyLg" style={{ marginTop: 12 }}>{pair.line}</T>

      <View style={s.sync}>
        <View style={s.score}>
          <T noBn style={s.number}>{percent}%</T>
          <T style={{ fontSize: 15, color: colors.ash }}>Pujo Sync</T>
        </View>
        <T variant="caption">How much of one Pujo night you would both enjoy. A plan match, not chemistry.</T>
        <View style={{ marginTop: 24, gap: 14 }}>
          {(Object.keys(SYNC_COMPONENTS) as SyncComponent[]).map((key) => (
            <View key={key} style={{ gap: 4 }}>
              <T style={{ fontSize: 14, color: colors.ash }}>{SYNC_COMPONENTS[key].label}</T>
              <View style={s.bar}><View style={[s.barFill, { width: `${Math.round(sync.components[key] * 100)}%` }]} /></View>
              <T style={{ fontSize: 15, lineHeight: 22.5, color: colors.pearl }}>{sync.words[key]}</T>
            </View>
          ))}
        </View>
      </View>

      <View style={{ marginTop: 32 }}>
        <T style={s.kicker}>Try this</T>
        <T style={s.plan}>{pair.plan}.</T>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  faces: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  face: { flex: 1, alignItems: 'flex-start', gap: 2, padding: 16, borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)', borderRadius: 12, backgroundColor: colors.ink },
  who: { marginTop: 12, fontSize: 13, letterSpacing: 0.26, color: colors.ash },
  name: { fontFamily: fonts.display, fontSize: 22, lineHeight: 25.3, color: colors.white },
  bn: { fontSize: 17, lineHeight: 25.5, color: colors.ash },
  kind: { marginBottom: 8, fontSize: 14, letterSpacing: 0.21, color: colors.taxi },
  sync: { marginTop: 48, padding: 20, borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)', borderRadius: 20, backgroundColor: colors.ink },
  score: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginBottom: 8 },
  number: { fontFamily: fonts.display, fontSize: 48, lineHeight: 50, letterSpacing: -1.9, color: colors.white },
  bar: { height: 3, borderRadius: 2, overflow: 'hidden', backgroundColor: 'rgba(242,241,237,0.12)' },
  barFill: { height: '100%', backgroundColor: colors.pearl },
  kicker: { marginBottom: 12, fontSize: 14, letterSpacing: 0.21, color: colors.taxi },
  plan: { fontFamily: fonts.display, fontSize: 20, lineHeight: 27, color: colors.pearl },
})
