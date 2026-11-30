import Svg, { Circle, G, Path } from 'react-native-svg'
import { petalPath } from '../kit/brand'
import { colors } from '../../lib/theme'

/* The kalash emblem from frontend/components/brand/emblems.tsx (prosperity,
   contribution): Pearl body, Crimson accent, one Taxi stroke. 64px grid. */
const LEAVES: [number, number, number, number, number][] = [
  [19, 25, -58, 21, 5.5], [45, 25, 58, 21, 5.5], [25, 22, -30, 22, 5.5], [39, 22, 30, 22, 5.5], [32, 20, 0, 15, 5],
]

export function Kalash({ size = 56 }: { size?: number }) {
  const s = Math.max(40, size) /* the fills collapse below 40px */
  return (
    <Svg viewBox="0 0 64 64" width={s} height={s}>
      {LEAVES.map(([x, y, rot, L, w], i) => (
        <G key={i} transform={`rotate(${rot} ${x} ${y}) translate(${x} ${y})`}>
          <Path d={petalPath(L, w)} fill={colors.pearl} />
        </G>
      ))}
      <Circle cx="32" cy="11" r="6" fill={colors.pearl} />
      <Path d="M27 11 C29 8 35 8 37 11" stroke={colors.taxi} strokeWidth={2} fill="none" strokeLinecap="round" />
      <Path d="M10 25 L54 25 L51 33 L13 33Z" fill={colors.pearl} />
      <Path d="M15 33 C11 49 19 60 32 60 C45 60 53 49 49 33Z" fill={colors.pearl} />
      <Circle cx="32" cy="46" r="6" fill={colors.crimson} />
    </Svg>
  )
}
