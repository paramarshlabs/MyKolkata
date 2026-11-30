import { useRouter } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { ARCHETYPE_IDS } from '../../lib/personality/config'
import { CONTENT } from '../../lib/personality/content'
import type { ArchetypeId } from '../../lib/personality/types'
import { colors, fonts } from '../../lib/theme'
import { T } from '../kit/T'
import { Sigil } from './Sigil'

/* The nine, one a row at phone width. Each opens its own page. */
export function ArchetypeGrid({ highlight }: { highlight?: ArchetypeId }) {
  const router = useRouter()
  return (
    <View style={s.grid}>
      {ARCHETYPE_IDS.map((id) => (
        <Pressable
          key={id}
          accessibilityRole="link"
          onPress={() => router.push(`/experience/archetype/${id}` as never)}
          style={({ pressed }) => [s.item, highlight === id && { borderColor: colors.taxi }, pressed && s.pressed]}
        >
          {({ pressed }) => (
            <>
              <Sigil id={id} size={56} />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <T noBn style={s.name}>{CONTENT[id].name}</T>
                <T bn noBn style={s.bn}>{CONTENT[id].bn}</T>
                <T style={[s.line, pressed && { color: colors.taxi }]}>{CONTENT[id].tagline}</T>
              </View>
            </>
          )}
        </Pressable>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  grid: { marginTop: 48, gap: 16 },
  item: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 16, padding: 24,
    borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)', borderRadius: 12, backgroundColor: colors.ink,
  },
  pressed: { borderColor: 'rgba(242,241,237,0.3)', backgroundColor: colors.slate },
  name: { fontFamily: fonts.display, fontSize: 21, lineHeight: 25, color: colors.white },
  bn: { fontSize: 15, lineHeight: 22, color: colors.ash },
  line: { marginTop: 4, fontSize: 14, lineHeight: 21, color: colors.pearl },
})
