import { StyleSheet, View, type ViewStyle } from 'react-native'
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg'
import { colors } from '../../lib/theme'

/*
 * The web's layered backgrounds (brand-tokens.css --mk-ground, brand.css
 * .mk-band--deep / --closing) as absolutely-filled SVG gradients. Put one as
 * the first child of a relatively-positioned container.
 *
 * CSS radial "Wpx Hpx at X% Y%" → an ellipse; on a phone the web's 1100px
 * ellipse is wider than the screen, so radii are given as fractions of the box.
 */

type Glow = { cx: string; cy: string; rx: string; ry: string; color: string; opacity: number; stop?: number }

function Layers({ id, base, glows, baseTo }: { id: string; base: string; baseTo?: string; glows: Glow[] }) {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id={`${id}-base`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={base} />
          <Stop offset="1" stopColor={baseTo ?? base} />
        </LinearGradient>
        {glows.map((g, i) => (
          <RadialGradient key={i} id={`${id}-g${i}`} cx={g.cx} cy={g.cy} rx={g.rx} ry={g.ry} fx={g.cx} fy={g.cy} gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor={g.color} stopOpacity={g.opacity} />
            <Stop offset={g.stop ?? 0.62} stopColor={g.color} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id}-base)`} />
      {glows.map((_, i) => <Rect key={i} width="100%" height="100%" fill={`url(#${id}-g${i})`} />)}
    </Svg>
  )
}

/* --mk-ground: the house background behind every page */
export function Ground({ style }: { style?: ViewStyle }) {
  return (
    <View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Layers
        id="ground"
        base={colors.obsidian}
        baseTo="#0a0d0e"
        glows={[
          { cx: '0.78', cy: '0.06', rx: '1.2', ry: '0.35', color: colors.ruby, opacity: 0.13 },
          { cx: '0.06', cy: '0.94', rx: '1.1', ry: '0.35', color: colors.monsoon, opacity: 0.5 },
        ]}
      />
    </View>
  )
}

/* .mk-band--deep: bordeaux with a crimson-depth glow top-right */
export function BandDeep() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Layers id="deep" base={colors.bordeaux} glows={[{ cx: '0.84', cy: '0', rx: '1.1', ry: '0.6', color: colors.crimsonDepth, opacity: 0.26 }]} />
    </View>
  )
}

/* .mk-band--closing: obsidian with a crimson-depth glow left */
export function BandClosing() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Layers id="closing" base={colors.obsidian} glows={[{ cx: '0.18', cy: '0.32', rx: '1', ry: '0.6', color: colors.crimsonDepth, opacity: 0.28 }]} />
    </View>
  )
}

/* .mk-card-fallback: an ink ground with a monsoon glow, for images not there yet */
export function CardFallbackGround() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Layers id="fallback" base={colors.slate} glows={[{ cx: '0.8', cy: '0', rx: '1.2', ry: '0.9', color: colors.monsoon, opacity: 0.55, stop: 0.6 }]} />
    </View>
  )
}
