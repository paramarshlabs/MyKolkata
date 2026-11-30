import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, Easing, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Circle, Defs, FeGaussianBlur, Filter, G, Path } from 'react-native-svg'
import { colors } from '../../lib/theme'
import { petalPath } from '../kit/brand'

/*
 * The drawn parts of Find your Ashtami date (frontend/components/ashtami-date/marks.tsx),
 * same geometry: the scalloped sticker like a sweet shop's price tag, the
 * shiuli for the super-like, the sprig for "for me", and the alpona burst.
 */

const r2 = (n: number) => Math.round(n * 100) / 100

/* a circle with `bumps` scallops, on a 100 × 100 grid */
function scallopPath(bumps = 16, outer = 49, inner = 44) {
  const step = (Math.PI * 2) / bumps
  let d = ''
  for (let i = 0; i < bumps; i++) {
    const a0 = i * step
    const a1 = a0 + step / 2
    const a2 = a0 + step
    const p0 = [50 + Math.cos(a0) * inner, 50 + Math.sin(a0) * inner]
    const c = [50 + Math.cos(a1) * (outer + (outer - inner)), 50 + Math.sin(a1) * (outer + (outer - inner))]
    const p2 = [50 + Math.cos(a2) * inner, 50 + Math.sin(a2) * inner]
    d += `${i === 0 ? `M${r2(p0[0])} ${r2(p0[1])}` : ''} Q${r2(c[0])} ${r2(c[1])} ${r2(p2[0])} ${r2(p2[1])}`
  }
  return `${d} Z`
}
const SCALLOP = scallopPath()

export const STICKER_TONES = {
  taxi: { fill: colors.taxi, text: colors.obsidian },
  pearl: { fill: colors.pearl, text: colors.obsidian },
  blush: { fill: colors.blush, text: colors.bordeauxDeep },
} as const

/* A hard-edged sticker, slapped on at an angle. The words sit on top as real text. */
export function Sticker({ children, tone = 'taxi', tilt = -8, size = 92, style }: {
  children: ReactNode; tone?: keyof typeof STICKER_TONES; tilt?: number; size?: number; style?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: `${tilt}deg` }] }, style]}>
      {/* drop-shadow(0 10px 18px obsidian 70%), drawn: a box-shadow on a see-through view would be square.
          The canvas is bigger than the sticker so the blur has room. */}
      <Svg viewBox="-30 -30 160 160" width={size * 1.6} height={size * 1.6} style={{ position: 'absolute', left: -size * 0.3, top: -size * 0.3 }}>
        <Defs>
          <Filter id={`sticker-shadow-${size}`} x="-30" y="-30" width="160" height="160" filterUnits="userSpaceOnUse">
            <FeGaussianBlur stdDeviation={(9 * 100) / size} />
          </Filter>
        </Defs>
        <Path d={SCALLOP} fill={colors.obsidian} opacity={0.7} transform={`translate(0 ${(10 * 100) / size})`} filter={`url(#sticker-shadow-${size})`} />
        <Path d={SCALLOP} fill={STICKER_TONES[tone].fill} />
      </Svg>
      <View style={{ alignItems: 'center', gap: 2, paddingHorizontal: 10 }}>{children}</View>
    </View>
  )
}

/* The shiuli, as a line glyph: five petals round a heart, one stem in taxi yellow. */
export function ShiuliGlyph({ size = 22, color = colors.taxi, stem = colors.taxi }: { size?: number; color?: string; stem?: string }) {
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      {[0, 72, 144, 216, 288].map((deg) => (
        <Path key={deg} transform={`rotate(${deg} 12 9.5)`} d="M12 9.5 C10.2 7.4 10.4 4.6 12 3 C13.6 4.6 13.8 7.4 12 9.5Z" />
      ))}
      <Path d="M12 11.5 V21.5" stroke={stem} />
    </Svg>
  )
}

/* "for me": the kolka's teardrop over two dots */
export function SprigGlyph({ size = 22, color = colors.white }: { size?: number; color?: string }) {
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size} fill={color}>
      <Path d="M12 2 C9.4 6.8 8 9.6 8 11.6 C8 14 9.8 15.6 12 15.6 C14.2 15.6 16 14 16 11.6 C16 9.6 14.6 6.8 12 2Z" />
      <Circle cx="12" cy="19" r="1.6" /><Circle cx="12" cy="22.4" r="1.1" />
    </Svg>
  )
}

export function CrossGlyph({ size = 22, color = colors.pearl }: { size?: number; color?: string }) {
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round">
      <Path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  )
}

/* ------------------------------------------------------- the burst -- */

/* a fixed, seeded scatter: the same burst every time */
function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5) >>> 0
    return (s % 10000) / 10000
  }
}

type Piece = { kind: 'petal' | 'dot' | 'rosette'; tone: 'pearl' | 'crimson' | 'taxi' | 'blush'; x: number; y: number; rot: number; size: number; delay: number }

const PIECES: Piece[] = (() => {
  const rand = seeded(1910)
  const kinds: Piece['kind'][] = ['petal', 'petal', 'dot', 'petal', 'rosette', 'dot']
  const tones: Piece['tone'][] = ['pearl', 'taxi', 'pearl', 'crimson', 'blush', 'pearl']
  return Array.from({ length: 28 }, (_, i) => {
    const angle = (i / 28) * Math.PI * 2 + rand() * 0.4
    const reach = 26 + rand() * 30
    return {
      kind: kinds[i % kinds.length],
      tone: tones[(i * 5) % tones.length],
      x: r2(Math.cos(angle) * reach),
      y: r2(Math.sin(angle) * reach * 1.25),
      rot: Math.round((angle * 180) / Math.PI + 90 + (rand() - 0.5) * 60),
      size: r2(0.7 + rand() * 0.8),
      delay: Math.round(rand() * 140),
    }
  })
})()

const TONE = { pearl: colors.pearl, crimson: colors.crimson, taxi: colors.taxi, blush: colors.blush }

function PieceShape({ kind, fill }: { kind: Piece['kind']; fill: string }) {
  if (kind === 'dot') return <Circle cx="12" cy="12" r="5" fill={fill} />
  if (kind === 'rosette') {
    return (
      <G fill={fill}>
        {[0, 60, 120, 180, 240, 300].map((d) => (
          <Circle key={d} cx={r2(12 + Math.cos((d * Math.PI) / 180) * 6.5)} cy={r2(12 + Math.sin((d * Math.PI) / 180) * 6.5)} r="2.6" />
        ))}
        <Circle cx="12" cy="12" r="3.4" />
      </G>
    )
  }
  return <Path transform="translate(12 22)" d={petalPath(20, 6.5)} fill={fill} />
}

/* Alpona pieces flicked out from the middle of the screen; they settle and stay. */
export function AlponaBurst() {
  const { width, height } = useWindowDimensions()
  const t = useRef(PIECES.map(() => new Animated.Value(0))).current
  useEffect(() => {
    Animated.parallel(t.map((v, i) => Animated.timing(v, {
      toValue: 1, duration: 1100, delay: PIECES[i].delay, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: false,
    }))).start()
  }, [t])
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {PIECES.map((p, i) => {
        const box = 28 * p.size
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute', left: width / 2 - box / 2, top: height * 0.34 - box / 2, width: box, height: box,
              opacity: t[i].interpolate({ inputRange: [0, 0.18, 1], outputRange: [0, 1, 0.92] }),
              transform: [
                { translateX: t[i].interpolate({ inputRange: [0, 1], outputRange: [0, (p.x / 100) * width] }) },
                { translateY: t[i].interpolate({ inputRange: [0, 1], outputRange: [0, (p.y / 100) * height] }) },
                { rotate: t[i].interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.rot}deg`] }) },
                { scale: t[i].interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) },
              ],
            }}
          >
            <Svg viewBox="0 0 24 24" width={box} height={box}><PieceShape kind={p.kind} fill={TONE[p.tone]} /></Svg>
          </Animated.View>
        )
      })}
    </View>
  )
}
