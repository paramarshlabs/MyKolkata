import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg'
import type { ArchetypeId } from '../../lib/personality/types'
import { colors } from '../../lib/theme'
import { SIGILS, type SigilColours } from './sigils'

/* the house emblem colours on the dark ground; paper grounds pass their own */
export const DARK_SIGIL: SigilColours = { body: colors.pearl, accent: colors.crimson, yellow: colors.taxi, ground: colors.obsidian }

/* One of the nine archetype sigils (frontend/components/pujo-personality/Sigil.tsx). Never below 40px. */
export function Sigil({ id, size = 64, colours = DARK_SIGIL }: { id: ArchetypeId; size?: number; colours?: SigilColours }) {
  return (
    <Svg viewBox="0 0 64 64" width={size} height={size} style={{ overflow: 'visible' }}>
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
