import { BlurView } from 'expo-blur'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useState, type ComponentRef, type ReactNode, type Ref } from 'react'
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native'
import { useT } from '../../lib/i18n'
import { colors, fonts, radius, shadow } from '../../lib/theme'
import { Sprig } from '../kit/brand'
import { Scrim } from '../kit/controls'
import { CardFallbackGround } from '../kit/Ground'
import { CityIcon, UiIcon, type CityIconName } from '../kit/Icon'
import { T } from '../kit/T'

export type InputRef = Ref<ComponentRef<typeof TextInput>>

/* Pieces the explore screens share that the kit doesn't carry as the web has them. */

/* ------------------------------------------------- SectionHead (brand) -- */
/* sprig + .mk-h1, an action that wraps under it on a phone, then a lede */
export function SectionHead({ title, lede, action, style }: { title: string; lede?: string; action?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      <View style={s.headRow}>
        <View style={s.headTitle}>
          <Sprig size={38} />
          <T variant="h1" style={{ flexShrink: 1 }}>{title}</T>
        </View>
        {action}
      </View>
      {lede ? <T variant="lede" style={{ marginTop: 24, lineHeight: 26.4 }}>{lede}</T> : null}
    </View>
  )
}

/* ---------------------------------------------------- Card (brand.css) -- */
/* the web's <Card>: 16:10 photo or an ink fallback naming the kind of place */
export function PlaceCard({ image, icon, fallbackLabel, title, sub, desc, onPress, style }: {
  image?: string | null; icon?: CityIconName; fallbackLabel?: string; title: string; sub?: string | null; desc?: string | null
  onPress?: () => void; style?: StyleProp<ViewStyle>
}) {
  const [failed, setFailed] = useState(false)
  const photo = image && !failed ? image : null
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} style={({ pressed }) => [{ minWidth: 0 }, style, pressed && { transform: [{ translateY: -2 }] }]}>
      {({ pressed }) => (
        <>
          <Media image={photo} icon={icon} label={fallbackLabel} onError={() => setFailed(true)} />
          <View style={s.cardBody}>
            <View style={{ marginTop: 2 }}><Sprig size={22} /></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T variant="cardTitle" numberOfLines={3}>{title}</T>
              {sub ? <T variant="cardSub" color={pressed ? colors.taxi : undefined} numberOfLines={1} style={{ lineHeight: 21 }}>{sub}</T> : null}
              {desc ? <T variant="cardDesc" style={{ marginTop: 8 }}>{desc}</T> : null}
            </View>
          </View>
        </>
      )}
    </Pressable>
  )
}

/* .mk-card-media: the photograph (or fallback) on its own, shadowed */
export function Media({ image, icon, label, onError, aspect = 16 / 10, rounded = radius.card, flat, style }: {
  image?: string | null; icon?: CityIconName; label?: string; onError?: () => void; aspect?: number; rounded?: number; flat?: boolean; style?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[{ aspectRatio: aspect, borderRadius: rounded, backgroundColor: colors.ink }, !flat && shadow.card, style]}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: rounded, overflow: 'hidden' }]}>
        {image ? (
          <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} onError={onError} />
        ) : (
          <View style={[StyleSheet.absoluteFill, s.fallback]}>
            <CardFallbackGround />
            {icon ? <View style={{ opacity: 0.8 }}><CityIcon name={icon} size={36} color={colors.pearl} /></View> : null}
            {label ? <T variant="meta" numberOfLines={1}>{label}</T> : null}
          </View>
        )}
        <Scrim />
        {image && icon ? <View style={s.mediaIcon}><CityIcon name={icon} size={26} color={colors.pearl} /></View> : null}
      </View>
    </View>
  )
}

/* .mk-skel: quiet placeholders while results load — the loader carries the motion */
export function CardSkeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ gap: 12, minWidth: 0 }, style]}>
      <View style={{ aspectRatio: 16 / 10, borderRadius: radius.card, backgroundColor: colors.ink }} />
      <View style={[s.skelLine, { width: '64%', height: 18, marginTop: 8 }]} />
      <View style={[s.skelLine, { width: '40%' }]} />
    </View>
  )
}
export const SkelLine = ({ width, height = 12 }: { width: `${number}%`; height?: number }) => <View style={[s.skelLine, { width, height }]} />

/* ------------------------------------------------------------ .mk-line -- */
/* the house input: a bottom rule that goes crimson on focus */
export function LineSearch({ value, onChangeText, placeholder, iconSize = 20, fontSize = 17, minHeight = 52, bare, onClear, inputRef, style, ...rest }: TextInputProps & {
  iconSize?: number; fontSize?: number; minHeight?: number; bare?: boolean; onClear?: () => void; inputRef?: InputRef; style?: StyleProp<ViewStyle>
}) {
  const t = useT()
  const [focused, setFocused] = useState(false)
  return (
    <View style={[s.line, { minHeight }, bare && { borderBottomColor: 'transparent' }, focused && { borderBottomColor: colors.crimson }, style]}>
      <UiIcon name="search" size={iconSize} color={colors.ash} />
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder ? t(placeholder) : undefined}
        placeholderTextColor={colors.ash}
        selectionColor={colors.crimson}
        cursorColor={colors.crimson}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        accessibilityLabel={t('Search Kolkata')}
        {...rest}
        onFocus={(e) => { setFocused(true); rest.onFocus?.(e) }}
        onBlur={(e) => { setFocused(false); rest.onBlur?.(e) }}
        style={[s.lineInput, { fontSize, minHeight: minHeight - 2 }]}
      />
      {value && onClear ? (
        <Pressable onPress={onClear} accessibilityRole="button" accessibilityLabel={t('Clear search')} hitSlop={8} style={s.clear}>
          <UiIcon name="close" size={iconSize >= 20 ? 18 : 16} color={colors.pearl} />
        </Pressable>
      ) : null}
    </View>
  )
}

/* ------------------------------------------------------------ .mk-note -- */
export function Note({ children, style }: { children: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.note, style]}>
      <T style={{ fontSize: 15, lineHeight: 25.5, color: colors.ash }}>{children}</T>
    </View>
  )
}

/* ------------------------------------------------ .mk-panel.mk-empty -- */
export function EmptyPanel({ title, body, action, compact, style }: { title: string; body: string; action?: ReactNode; compact?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.panel, style]}>
      <T variant="h3">{title}</T>
      <T variant={compact ? 'caption' : 'body'} style={compact ? null : { lineHeight: 26.4 }}>{body}</T>
      {action}
    </View>
  )
}

/* ------------------------------------------------------- the map glass -- */
/* NearYou.module.css --glass: a dark gradient over a blur, a hairline, a lit top edge */
export function Glass({ style, children, round = 18, intensity = 30, opaque }: { style?: StyleProp<ViewStyle>; children?: ReactNode; round?: number; intensity?: number; opaque?: boolean }) {
  return (
    <View style={[s.glassShadow, { borderRadius: round }, style]}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: round, overflow: 'hidden' }]} pointerEvents="none">
        <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} />
        <LinearGradient
          style={StyleSheet.absoluteFill}
          colors={opaque ? ['rgba(28,34,37,0.9)', 'rgba(20,24,25,0.86)'] : ['rgba(36,43,47,0.74)', 'rgba(13,16,18,0.66)']}
        />
        <View style={[StyleSheet.absoluteFill, { borderRadius: round, borderWidth: 1, borderColor: 'rgba(242,241,237,0.13)', borderTopColor: 'rgba(242,241,237,0.22)' }]} />
      </View>
      {children}
    </View>
  )
}

/* a small chip with no icon — the filter rows' 40px .mk-chip */
export function SmallChip({ label, active, onPress, noBn }: { label: string; active?: boolean; onPress: () => void; noBn?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={({ pressed }) => [s.smallChip, active && { borderColor: colors.taxi }, pressed && !active && { borderColor: 'rgba(242,241,237,0.4)' }]}
    >
      <T noBn={noBn} style={{ fontSize: 14, letterSpacing: 0.14, color: active ? colors.white : colors.ash }}>{label}</T>
    </Pressable>
  )
}

const s = StyleSheet.create({
  headRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', rowGap: 16, columnGap: 16 },
  headTitle: { flexDirection: 'row', alignItems: 'center', gap: 16, minWidth: 0, flexShrink: 1 },
  cardBody: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 16 },
  fallback: { alignItems: 'flex-start', justifyContent: 'flex-end', gap: 8, padding: 16 },
  mediaIcon: { position: 'absolute', right: 16, top: 16, opacity: 0.75 },
  skelLine: { height: 12, borderRadius: 4, backgroundColor: colors.ink },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(242,241,237,0.18)' },
  lineInput: { flex: 1, minWidth: 0, padding: 0, fontFamily: fonts.text, letterSpacing: 0.17, color: colors.pearl, outlineStyle: 'none' } as never,
  clear: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  note: { paddingLeft: 16, borderLeftWidth: 2, borderLeftColor: 'rgba(242,241,237,0.16)' },
  panel: {
    alignItems: 'flex-start', gap: 12, padding: 24, borderRadius: radius.lg, backgroundColor: colors.ink,
    borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)', ...shadow.card,
  },
  glassShadow: { shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 22, shadowOffset: { width: 0, height: 20 }, elevation: 8 },
  smallChip: { minHeight: 40, paddingHorizontal: 16, justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm },
})
