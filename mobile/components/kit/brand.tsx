import { useEffect, useRef } from 'react'
import { Animated, Easing, Platform, View, type ViewStyle } from 'react-native'
import Svg, { Circle, Defs, G, Path, Pattern, Rect } from 'react-native-svg'
import { colors } from '../../lib/theme'
import { T } from './T'

/*
 * The brand motifs from frontend/components/brand/kolka.tsx and Alpona.tsx,
 * same geometry. Filled, not stroked (design.md §5).
 */

/* Sprig — a filled teardrop over two dots. Headings, bullets. */
export function Sprig({ size = 32, color = colors.crimson }: { size?: number; color?: string }) {
  return (
    <Svg viewBox="0 0 40 104" width={size * (40 / 104)} height={size} fill={color}>
      <Path d="M20 4 C13 22 8 34 8 43 C8 51 13 56 20 56 C27 56 32 51 32 43 C32 34 27 22 20 4 Z" />
      <Circle cx="20" cy="74" r="5.5" />
      <Circle cx="20" cy="92" r="3.5" />
    </Svg>
  )
}

const KC = 120, KCY = 116, KR = 25
export const petalPath = (L: number, w: number) =>
  `M0 0 C${-w} ${-0.34 * L} ${-w} ${-0.72 * L} 0 ${-L} C${w} ${-0.72 * L} ${w} ${-0.34 * L} 0 0 Z`
const K_PETALS = [
  [0, 58, 10], [34, 44, 9], [-34, 44, 9], [66, 34, 7.5], [-66, 34, 7.5],
  [180, 48, 10], [143, 38, 8], [-143, 38, 8], [110, 30, 7], [-110, 30, 7],
]
const K_DOTS = [[120, 20, 6], [120, 5, 4], [120, 204, 6], [120, 221, 4]]
const LEAVES = [[170, 136, 200, 30, 7.5], [192, 144, 218, 28, 7], [212, 138, 236, 26, 6.5]]

function Volute({ color }: { color: string }) {
  return (
    <G>
      <Path fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round"
        d="M160 128 C182 140 202 140 213 128 C224 116 220 99 206 98 C195 97 189 107 196 113 C203 119 211 113 209 106" />
      <Circle cx="205" cy="107" r="4.5" fill={color} />
      <Path fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" d="M215 118 C226 112 233 100 233 88" />
      <Circle cx="233" cy="82" r="6.5" fill={color} />
      {LEAVES.map(([x, y, rot, L, w], i) => (
        <G key={i} transform={`rotate(${rot} ${x} ${y}) translate(${x} ${y})`}>
          <Path d={petalPath(L, w)} fill={color} />
        </G>
      ))}
    </G>
  )
}

/* Medallion — the full kolka, shown open (the web blooms it once on mount) */
export function Medallion({ size = 160, color = colors.pearl }: { size?: number; color?: string }) {
  return (
    <Svg viewBox="0 0 240 240" width={size} height={size}>
      {K_PETALS.map(([a, L, w], i) => (
        <G key={i} transform={`rotate(${a} ${KC} ${KCY}) translate(${KC} ${KCY - KR})`}>
          <Path d={petalPath(L, w)} fill={color} />
        </G>
      ))}
      <Volute color={color} />
      <G transform="translate(240 0) scale(-1 1)"><Volute color={color} /></G>
      {K_DOTS.map(([cx, cy, r], i) => <Circle key={i} cx={cx} cy={cy} r={r} fill={color} />)}
      <Circle cx={KC} cy={KCY} r={KR} fill={colors.crimson} />
    </Svg>
  )
}

/* AlponaRule — a hairline in Ash that ends in a curl */
export function AlponaRule({ style }: { style?: ViewStyle }) {
  return (
    <View style={[{ height: 44, width: '100%' }, style]}>
      <Svg width="100%" height="44" viewBox="0 0 600 44" preserveAspectRatio="none" fill="none">
        <Path stroke={colors.ash} strokeOpacity={0.4} strokeWidth={1.25} strokeLinecap="round"
          d="M0 22 L452 22 C486 22 496 22 506 12 C516 2 536 4 543 15 C550 26 543 38 531 38 C521 38 515 30 519 24" />
      </Svg>
    </View>
  )
}

const AnimatedPath = Animated.createAnimatedComponent(Path)
/* react-native-web forwards Animated's `collapsable` onto the DOM <path>; the browser preview just draws it */
const animateLoader = Platform.OS !== 'web'
const LOADER_D = 'M2 22 L100 22 C122 22 128 22 134 14 C140 6 152 8 155 17 C158 26 153 36 144 36 C137 36 133 30 136 25'

/* AlponaLoader — the line drawing itself is the loading indicator. No spinners. */
export function AlponaLoader({ label = 'Loading', style }: { label?: string; style?: ViewStyle }) {
  const draw = useRef(new Animated.Value(100)).current
  useEffect(() => {
    if (!animateLoader) return
    const loop = Animated.loop(
      Animated.timing(draw, { toValue: 0, duration: 1600, easing: Easing.bezier(0.32, 0.72, 0, 1), useNativeDriver: false }),
    )
    loop.start()
    return () => loop.stop()
  }, [draw])
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 16 }, style]} accessibilityRole="progressbar" accessibilityLabel={label}>
      <Svg width={120} height={34} viewBox="0 0 160 44" fill="none">
        {/* pathLength isn't supported natively, so dash units are this path's real length (~205) */}
        {animateLoader ? (
          <AnimatedPath
            stroke={colors.ash}
            strokeOpacity={0.7}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeDasharray="205"
            strokeDashoffset={draw.interpolate({ inputRange: [0, 100], outputRange: [0, 205] })}
            d={LOADER_D}
          />
        ) : (
          <Path stroke={colors.ash} strokeOpacity={0.7} strokeWidth={1.5} strokeLinecap="round" d={LOADER_D} />
        )}
      </Svg>
      <T variant="caption">{label}</T>
    </View>
  )
}

/* LaalPaar — the red border of a white saree, as a band edge */
export function LaalPaar({ height = 22 }: { height?: number }) {
  const mid = height / 2
  return (
    <Svg width="100%" height={height}>
      <Defs>
        <Pattern id="laalpaar" width="18" height={height} patternUnits="userSpaceOnUse">
          <Path d={`M4 ${mid + 4} q0 -7 5 -7 t5 7`} fill="none" stroke={colors.ruby} strokeWidth={1.2} />
        </Pattern>
      </Defs>
      <Rect width="100%" height={height} fill={colors.pearl} />
      <Rect width="100%" height={height} fill="url(#laalpaar)" />
      <Rect width="100%" height="1.6" y="3" fill={colors.ruby} />
      <Rect width="100%" height="1.6" y={height - 4.6} fill={colors.ruby} />
    </Svg>
  )
}
