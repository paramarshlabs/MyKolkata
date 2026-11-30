import { useState } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'
import { DIMENSION_FAMILIES, getDimension } from '../../lib/personality/config'
import { dnaWord, sentence } from '../../lib/personality/content'
import { dnaPetals } from '../../lib/personality/scoring'
import type { DimensionId, Vector } from '../../lib/personality/types'
import { colors, fonts } from '../../lib/theme'
import { T } from '../kit/T'
import { DNA_BOX, DNA_CENTRE, DNA_DISC, DNA_TYPICAL_RADIUS, dnaShapes } from './dna'

/* react-native-svg on web takes a click, not the responder props behind onPress */
const tap = (fn: () => void) => (Platform.OS === 'web' ? ({ onClick: fn } as object) : { onPress: fn })

/* The Pujo DNA as an alpona (frontend/components/pujo-personality/DnaChart.tsx):
   petals labelled on tap, and the list beneath says the same in words. */
export function DnaChart({ vector }: { vector: Vector }) {
  const petals = dnaPetals(vector)
  const shapes = dnaShapes(petals)
  const [open, setOpen] = useState<DimensionId | null>(null)
  const current = open ? getDimension(open) : null
  const choose = (dim: DimensionId) => setOpen((was) => (was === dim ? null : dim))

  return (
    <View>
      <View style={{ gap: 16 }}>
        <View style={{ width: '100%', maxWidth: 440, aspectRatio: 1 }}>
          <Svg viewBox={`0 0 ${DNA_BOX} ${DNA_BOX}`} width="100%" height="100%">
            <Circle cx={DNA_CENTRE} cy={DNA_CENTRE} r={DNA_TYPICAL_RADIUS} fill="none" stroke="rgba(242,241,237,0.24)" strokeWidth={0.8} strokeDasharray="2 3" />
            {shapes.map((shape) => (
              <Path key={shape.dim} d={shape.d} transform={shape.transform} fill={open === shape.dim ? colors.taxi : colors.pearl} {...tap(() => choose(shape.dim))} />
            ))}
            <Circle cx={DNA_CENTRE} cy={DNA_CENTRE} r={DNA_DISC} fill={colors.crimson} />
          </Svg>
        </View>
        <View style={s.readout} accessibilityLiveRegion="polite">
          {current && open ? (
            <>
              <T style={s.readoutName}>{current.name}</T>
              <T style={s.readoutText}>{`${sentence(dnaWord(petals[open]))}. ${petals[open] >= 0.5 ? current.high : current.low}`}</T>
            </>
          ) : (
            <T style={s.readoutText}>Tap a petal. The dashed ring is where most people land.</T>
          )}
        </View>
      </View>
      <View style={{ marginTop: 32 }}>
        {DIMENSION_FAMILIES.flatMap((f) => f.dims).map((dim) => {
          const on = open === dim
          return (
            <Pressable key={dim} onPress={() => choose(dim)} accessibilityRole="button" accessibilityState={{ selected: on }} style={s.item}>
              {({ pressed }) => (
                <>
                  <T style={[s.itemName, (on || pressed) && { color: colors.taxi }]}>{getDimension(dim).name}</T>
                  <T style={s.itemWord}>{dnaWord(petals[dim])}</T>
                </>
              )}
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  readout: { minHeight: 80, gap: 4 },
  readoutName: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: colors.white },
  readoutText: { fontSize: 15, lineHeight: 23.25, color: colors.pearl },
  item: {
    minHeight: 44, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(242,241,237,0.08)',
  },
  itemName: { fontSize: 15, lineHeight: 22, color: colors.pearl },
  itemWord: { fontSize: 13, lineHeight: 18, color: colors.ash, textAlign: 'right' },
})
