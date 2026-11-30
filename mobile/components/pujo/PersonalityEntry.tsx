import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native'
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg'
import { Btn } from '../kit/controls'
import { BandDeep } from '../kit/Ground'
import { T } from '../kit/T'
import { ARCHETYPES } from '../../lib/personality/config'
import { loadSaved } from '../../lib/personality/store'
import type { ArchetypeId } from '../../lib/personality/types'
import { colors, edge, fonts } from '../../lib/theme'
import { SIGILS, type SigilColours } from './sigils'

/* ==========================================================================
   The quiz's way in, closing the page (the web's PersonalityEntry): a
   Bordeaux band, the question in Bengali and English, and the nine, each a
   way into its own page.
   ========================================================================== */

const DARK_SIGIL: SigilColours = { body: colors.pearl, accent: colors.crimson, yellow: colors.taxi, ground: colors.obsidian }

/* One of the nine archetype sigils, from the same shape lists the web draws */
export function Sigil({ id, size = 56, colours = DARK_SIGIL }: { id: ArchetypeId; size?: number; colours?: SigilColours }) {
  return (
    <Svg viewBox="0 0 64 64" width={size} height={size}>
      {SIGILS[id].map((shape, i) => (
        <G key={i}>
          {shape.t === 'line'
            ? <Path d={shape.d} fill="none" stroke={colours[shape.stroke]} strokeWidth={shape.width} strokeLinecap="round" strokeLinejoin="round" transform={shape.transform} />
            : shape.t === 'circle'
              ? <Circle cx={shape.cx} cy={shape.cy} r={shape.r} fill={colours[shape.fill]} transform={shape.transform} />
              : shape.t === 'ellipse'
                ? <Ellipse cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} fill={colours[shape.fill]} transform={shape.transform} />
                : <Path d={shape.d} fill={colours[shape.fill]} fillRule={shape.rule} transform={shape.transform} />}
        </G>
      ))}
    </Svg>
  )
}

export function PersonalityEntry() {
  const router = useRouter()
  const { width } = useWindowDimensions()
  const [saved, setSaved] = useState(false)
  /* "Take the quiz" until there is a saved Pujo on this phone, then "Show my Pujo" */
  useFocusEffect(useCallback(() => {
    let live = true
    loadSaved().then((s) => { if (live) setSaved(s !== null) }).catch(() => {})
    return () => { live = false }
  }, []))

  /* repeat(auto-fill, minmax(104px, 1fr)), gap 12 */
  const inner = width - 2 * edge
  const columns = Math.max(1, Math.floor((inner + 12) / (104 + 12)))
  const cell = (inner - 12 * (columns - 1)) / columns

  return (
    <View style={e.band}>
      <BandDeep />
      <View>
        <T bn noBn size={30} color={colors.blush} style={{ lineHeight: 45 }}>তুমি কোন পুজো?</T>
        <T variant="h1" style={{ lineHeight: 32 }}>What kind of Pujo are you?</T>
      </View>
      <View style={{ marginTop: 24 }}>
        <T style={e.bodyLg}>
          Thirteen questions. Nine ways to do Pujo in this city. One of them is yours, with the routes, pandals and plates to match.
        </T>
        <Btn label={saved ? 'Show my Pujo' : 'Take the quiz'} arrow onPress={() => router.push('/experience/personality')} style={{ marginTop: 24 }} />
      </View>
      <View style={e.nine} accessibilityLabel="The nine">
        {ARCHETYPES.map((archetype) => (
          <Pressable
            key={archetype.id}
            accessibilityRole="link"
            onPress={() => router.push(`/experience/archetype/${archetype.id}`)}
            style={({ pressed }) => [e.item, { width: cell }, pressed && { backgroundColor: 'rgba(38,10,14,0.7)' }]}
          >
            {({ pressed }) => (
              <>
                <Sigil id={archetype.id} size={56} />
                <T bn noBn size={16} color={colors.pearl} style={{ marginTop: 8, lineHeight: 22 }}>{archetype.bn}</T>
                <T noBn style={[e.itemName, pressed && { color: colors.taxi }]}>{archetype.name}</T>
              </>
            )}
          </Pressable>
        ))}
      </View>
    </View>
  )
}

const e = StyleSheet.create({
  band: { paddingVertical: 56, paddingHorizontal: edge, overflow: 'hidden' },
  bodyLg: { fontFamily: fonts.text, fontSize: 16, lineHeight: 26.4, letterSpacing: 0.08, color: colors.pearl },
  nine: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 24, marginTop: 40, paddingTop: 32, borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.14)' },
  item: { alignItems: 'center', gap: 8, paddingVertical: 12, borderRadius: 12 },
  itemName: { fontFamily: fonts.text, fontSize: 13, lineHeight: 18, letterSpacing: 0.26, color: colors.ash, textAlign: 'center' },
})
