import { useRef, useState, type ReactNode } from 'react'
import { Platform, Pressable, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { TAGLINE_LINES, type Palette } from '../../lib/personality/content'
import type { ArchetypeId } from '../../lib/personality/types'
import { colors, edge, fonts } from '../../lib/theme'
import { Sprig } from '../kit/brand'
import { BandClosing, BandDeep } from '../kit/Ground'
import { T } from '../kit/T'

/* The web's SectionHead (components/brand/SectionHead.tsx): sprig + .mk-h1, then .mk-lede */
export function SectionHead({ title, lede, level = 2, style }: { title: string; lede?: string; level?: 1 | 2; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Sprig size={level === 1 ? 46 : 38} />
        <T variant="h1" style={{ flex: 1, lineHeight: 34 }}>{title}</T>
      </View>
      {lede ? <T variant="lede" style={{ marginTop: 24 }}>{lede}</T> : null}
    </View>
  )
}

/* .mk-band: 64px of air top and bottom at phone width, edge padding */
export function Band({ kind, children, style }: { kind?: 'deep' | 'closing' | 'ink' | 'paper'; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ paddingVertical: 64, paddingHorizontal: edge }, kind === 'ink' && { backgroundColor: colors.ink }, kind === 'paper' && { backgroundColor: colors.pearl }, style]}>
      {kind === 'deep' ? <BandDeep /> : kind === 'closing' ? <BandClosing /> : null}
      {children}
    </View>
  )
}

/* The house caption device (.mk-capdev): a tick, a quiet line, an indented display line */
export function Tagline({ id, palette, indent = true, style }: { id: ArchetypeId; palette?: Palette; indent?: boolean; style?: StyleProp<ViewStyle> }) {
  const [first, second] = TAGLINE_LINES[id]
  return <Capdev first={first} second={second} tick={palette?.tick} body={palette?.body} secondColor={palette?.second} indent={indent} style={style} />
}

export function Capdev({ first, second, tick = colors.crimson, body = colors.pearl, secondColor = colors.blush, indent = true, style }: {
  first: string; second?: string; tick?: string; body?: string; secondColor?: string; indent?: boolean; style?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[{ flexDirection: 'row', gap: 12 }, style]}>
      <View style={{ width: 3, alignSelf: 'stretch', backgroundColor: tick }} />
      <View style={{ flex: 1 }}>
        <T style={{ fontSize: 16, lineHeight: 22, color: body, letterSpacing: 0 }}>{first}</T>
        {second ? (
          <T style={{ fontFamily: fonts.display, fontSize: 19, lineHeight: 25, letterSpacing: -0.28, color: secondColor, marginTop: 4, marginLeft: indent ? 32 : 0 }}>{second}</T>
        ) : null}
      </View>
    </View>
  )
}

/* .mk-note: ash, with a hairline rule on the left */
export function Note({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ paddingLeft: 16, borderLeftWidth: 2, borderLeftColor: colors.line }, style]}>
      <T variant="note" style={{ lineHeight: 25.5 }}>{children}</T>
    </View>
  )
}

/* .says: statements, each on a hairline */
export function Says({ lines, style }: { lines: string[]; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginTop: 32, gap: 24 }, style]}>
      {lines.map((line) => (
        <View key={line} style={{ paddingLeft: 16, borderLeftWidth: 2, borderLeftColor: colors.line }}>
          <T variant="statement">{line}</T>
        </View>
      ))}
    </View>
  )
}


/* .mk-btn--text in a given colour: the kit's text button is Pearl, which vanishes on the paper grounds */
export function TextBtn({ label, color = colors.pearl, onPress }: { label: string; color?: string; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center', paddingVertical: 12 }, pressed && { opacity: 0.7 }]}>
      <T style={{ fontFamily: fonts.text, fontSize: 16, lineHeight: 20, letterSpacing: 0.16, color }}>{label}</T>
    </Pressable>
  )
}

/*
 * text-wrap: balance, for display lines the web balances. The browser does it
 * natively; on a phone the first layout's line widths give the even measure,
 * and the text is re-laid at that width (relaxed if it would add a line).
 */
export function Balanced({ style, children }: { style?: StyleProp<TextStyle>; children: string }) {
  const [maxWidth, setMaxWidth] = useState<number | undefined>(undefined)
  const lines = useRef(0)
  if (Platform.OS === 'web') return <T style={[style, { textWrap: 'balance' } as TextStyle]}>{children}</T>
  return (
    <T
      style={[style, maxWidth ? { maxWidth } : null]}
      onTextLayout={(e) => {
        const ls = e.nativeEvent.lines
        if (maxWidth === undefined) {
          if (ls.length < 2) return
          lines.current = ls.length
          const total = ls.reduce((sum, l) => sum + l.width, 0)
          const widest = Math.max(...ls.map((l) => l.width))
          setMaxWidth(Math.min(widest, Math.ceil(total / ls.length) + 12))
        } else if (ls.length > lines.current) {
          setMaxWidth((w) => (w ? w + 16 : w))
        }
      }}
    >
      {children}
    </T>
  )
}
