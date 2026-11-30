import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg'
import type { ArchetypeId } from '../../lib/personality/types'
import { colors } from '../../lib/theme'
import { SIGILS, type SigilColours } from './sigils'

/* The house emblem colours on the dark ground (DARK_SIGIL on the web). */
const DARK: SigilColours = { body: colors.pearl, accent: colors.crimson, yellow: colors.taxi, ground: colors.obsidian }

/* One of the nine archetype sigils, at rest (the web's bloom is for the reveal,
   not the profile). Twin of frontend/components/pujo-personality/Sigil.tsx. */
export function Sigil({ id, size = 64, colours = DARK }: { id: ArchetypeId; size?: number; colours?: SigilColours }) {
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

/* The rosette motif (components/brand/motifs.tsx), standing in for a face
   that hasn't been added yet. */
const r3 = (n: number) => Math.round(n * 1000) / 1000
export function Rosette({ height = 72 }: { height?: number }) {
  return (
    <Svg viewBox="0 0 64 112" width={height * (64 / 112)} height={height}>
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * 30 * Math.PI) / 180
        return <Circle key={i} cx={r3(32 + Math.cos(a) * 20)} cy={r3(40 + Math.sin(a) * 20)} r={5.5} fill={colors.pearl} />
      })}
      <Circle cx={32} cy={40} r={19} fill={colors.pearl} />
      <Circle cx={32} cy={40} r={9} fill={colors.crimson} />
      <Circle cx={32} cy={76} r={4} fill={colors.pearl} />
      <Circle cx={20} cy={90} r={3.2} fill={colors.pearl} />
      <Circle cx={32} cy={92} r={3.2} fill={colors.pearl} />
      <Circle cx={44} cy={90} r={3.2} fill={colors.pearl} />
      <Circle cx={32} cy={106} r={2.6} fill={colors.pearl} />
    </Svg>
  )
}
