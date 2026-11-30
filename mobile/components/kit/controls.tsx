import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, TextInput, View, type TextInputProps, type ViewStyle, type StyleProp } from 'react-native'
import { useT } from '../../lib/i18n'
import { colors, edge, fonts, radius, shadow } from '../../lib/theme'
import { CardFallbackGround } from './Ground'
import { CityIcon, UiIcon, type CityIconName, type UiIconName } from './Icon'
import { Sprig } from './brand'
import { T } from './T'

/* The web's component layer (frontend/styles/brand.css), one-for-one. */

/* ------------------------------------------------------------- .mk-btn -- */
type BtnProps = {
  label: string
  onPress?: () => void
  kind?: 'primary' | 'secondary' | 'text'
  small?: boolean
  block?: boolean
  arrow?: boolean
  icon?: UiIconName
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}

export function Btn({ label, onPress, kind = 'primary', small, block, arrow, icon, disabled, style }: BtnProps) {
  const fg = kind === 'primary' ? colors.white : colors.pearl
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        b.btn,
        small && b.btnSm,
        block && { alignSelf: 'stretch' },
        kind === 'primary' && { backgroundColor: pressed ? colors.ruby : colors.crimson },
        kind === 'secondary' && { borderColor: pressed ? 'rgba(242,241,237,0.45)' : colors.lineStrong, backgroundColor: pressed ? 'rgba(242,241,237,0.04)' : 'transparent' },
        kind === 'text' && b.btnText,
        disabled && { opacity: 0.6 },
        style,
      ]}
    >
      {icon ? <UiIcon name={icon} size={18} color={fg} /> : null}
      <T style={[b.btnLabel, small && { fontSize: 15 }, { color: fg }]}>{label}</T>
      {arrow ? <T noBn style={[b.btnLabel, { color: fg }]}>→</T> : null}
    </Pressable>
  )
}

/* -------------------------------------------------------- .mk-icon-btn -- */
export function IconBtn({ icon, label, onPress, bare, size = 44, color = colors.pearl, style }: { icon: UiIconName; label: string; onPress?: () => void; bare?: boolean; size?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  const t = useT()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(label)}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [b.iconBtn, { width: size, height: size }, bare && { borderColor: 'transparent' }, pressed && { backgroundColor: 'rgba(242,241,237,0.06)' }, style]}
    >
      <UiIcon name={icon} size={20} color={color} />
    </Pressable>
  )
}

/* ----------------------------------------------------------- .mk-field -- */
export function Field({ style, placeholder, multiline, ...rest }: TextInputProps) {
  const t = useT()
  const [focused, setFocused] = useState(false)
  return (
    <TextInput
      placeholderTextColor={colors.ash}
      selectionColor={colors.crimson}
      cursorColor={colors.crimson}
      placeholder={placeholder ? t(placeholder) : undefined}
      multiline={multiline}
      {...rest}
      onFocus={(e) => { setFocused(true); rest.onFocus?.(e) }}
      onBlur={(e) => { setFocused(false); rest.onBlur?.(e) }}
      style={[b.field, multiline && { minHeight: 140, textAlignVertical: 'top', lineHeight: 26 }, focused && b.fieldFocus, style]}
    />
  )
}

/* ------------------------------------------------------------ .mk-chip -- */
export function Chip({ label, active, onPress, icon, cityIcon, style }: { label: string; active?: boolean; onPress?: () => void; icon?: UiIconName; cityIcon?: CityIconName; style?: StyleProp<ViewStyle> }) {
  const fg = active ? colors.white : colors.ash
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={({ pressed }) => [b.chip, active && { borderColor: colors.taxi }, pressed && !active && { borderColor: 'rgba(242,241,237,0.4)' }, style]}
    >
      {cityIcon ? <CityIcon name={cityIcon} size={20} color={fg} /> : icon ? <UiIcon name={icon} size={20} color={fg} /> : null}
      <T style={[b.chipLabel, { color: fg }]}>{label}</T>
    </Pressable>
  )
}

/* ------------------------------------------------------------- .mk-seg -- */
export function Seg<V extends string>({ options, value, onChange, style }: { options: { value: V; label: string; icon?: UiIconName }[]; value: V; onChange: (v: V) => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[b.seg, style]}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} style={[b.segBtn, on && { backgroundColor: colors.pearl }]}>
            {o.icon ? <UiIcon name={o.icon} size={16} color={on ? colors.obsidian : colors.ash} /> : null}
            <T style={{ fontSize: 14, color: on ? colors.obsidian : colors.ash }}>{o.label}</T>
          </Pressable>
        )
      })}
    </View>
  )
}

/* ------------------------------------------------------------ .mk-card -- */
/* a photograph (16:10, radius 14, scrim) with a title + sub beneath */
export function MediaCard({
  image, title, sub, desc, icon, fallbackIcon = 'signboard', onPress, aspect = 16 / 10, sprig, style, children,
}: {
  image?: string | null; title: string; sub?: string | null; desc?: string | null; icon?: CityIconName; fallbackIcon?: CityIconName
  onPress?: () => void; aspect?: number; sprig?: boolean; style?: StyleProp<ViewStyle>; children?: ReactNode
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [{ minWidth: 0 }, pressed && { transform: [{ translateY: -2 }] }, style]}>
      <View style={[b.media, { aspectRatio: aspect }]}>
        {image ? (
          <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        ) : (
          <View style={[StyleSheet.absoluteFill, b.fallback]}>
            <CardFallbackGround />
            <CityIcon name={fallbackIcon} size={36} color={colors.pearl} />
          </View>
        )}
        {image ? <Scrim /> : null}
        {icon ? <View style={b.mediaIcon}><CityIcon name={icon} size={26} color={colors.pearl} /></View> : null}
        {children}
      </View>
      <View style={b.cardBody}>
        {sprig ? <View style={{ marginTop: 2 }}><Sprig size={22} /></View> : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="cardTitle" numberOfLines={2}>{title}</T>
          {sub ? <T variant="cardSub" numberOfLines={1}>{sub}</T> : null}
          {desc ? <T variant="cardDesc" style={{ marginTop: 8 }} numberOfLines={3}>{desc}</T> : null}
        </View>
      </View>
    </Pressable>
  )
}

/* .mk-card-scrim: bottom-up, never an even darkening */
export function Scrim({ strength = 0.8 }: { strength?: number }) {
  return (
    <LinearGradient
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { opacity: strength }]}
      colors={['rgba(10,13,14,0)', 'rgba(38,10,14,0.16)', 'rgba(10,13,14,0.82)']}
      locations={[0.34, 0.58, 1]}
    />
  )
}

/* ---------------------------------------------------- .mk-band-head -- */
/* a section heading: crimson sprig, then the h2 (as in "In the news") */
export function BandHead({ title, lede, right, style }: { title: string; lede?: string; right?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ paddingHorizontal: edge }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Sprig size={34} />
        <T variant="display" style={{ flex: 1 }}>{title}</T>
        {right}
      </View>
      {lede ? <T variant="lede" style={{ marginTop: 24 }}>{lede}</T> : null}
    </View>
  )
}

/* ----------------------------------------------------------- .mk-empty -- */
export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'flex-start', gap: 12, padding: 24 }}>
      <T variant="h3">{title}</T>
      {body ? <T variant="body" color={colors.ash}>{body}</T> : null}
      {action}
    </View>
  )
}

export const b = StyleSheet.create({
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'flex-start',
    minHeight: 44, paddingVertical: 12, paddingHorizontal: 26, borderRadius: radius.sm, borderWidth: 1, borderColor: 'transparent',
  },
  btnSm: { paddingVertical: 10, paddingHorizontal: 18 },
  btnText: { paddingHorizontal: 0, backgroundColor: 'transparent' },
  btnLabel: { fontFamily: fonts.text, fontSize: 16, letterSpacing: 0.16, lineHeight: 20 },
  iconBtn: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm },
  field: {
    width: '100%', paddingVertical: 14, paddingHorizontal: 16, borderRadius: radius.sm,
    backgroundColor: colors.wash, borderWidth: 1, borderColor: colors.lineSoft,
    fontFamily: fonts.text, fontSize: 16, letterSpacing: 0.16, color: colors.pearl,
  },
  fieldFocus: { borderColor: colors.crimson },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 16,
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm,
  },
  chipLabel: { fontFamily: fonts.text, fontSize: 15, letterSpacing: 0.15 },
  seg: { flexDirection: 'row', alignSelf: 'flex-start', gap: 2, padding: 3, borderWidth: 1, borderColor: colors.lineSoft, borderRadius: radius.sm },
  segBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 38, paddingHorizontal: 14, borderRadius: 6 },
  media: { position: 'relative', overflow: 'hidden', borderRadius: radius.card, backgroundColor: colors.ink, ...shadow.card },
  mediaIcon: { position: 'absolute', right: 16, top: 16, opacity: 0.75 },
  fallback: { alignItems: 'flex-start', justifyContent: 'flex-end', padding: 16 },
  cardBody: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 16 },
})
