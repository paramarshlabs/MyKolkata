import { useState, type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native'
import { Chip } from '../kit/controls'
import { UiIcon } from '../kit/Icon'
import { Sprig } from '../kit/brand'
import { T } from '../kit/T'
import { useT } from '../../lib/i18n'
import { colors, edge, fonts } from '../../lib/theme'
import { METRO_LINES, ZONES, type Station, type ZoneId } from './lib'

/* ==========================================================================
   The small pieces the Pujo bands share (the web's SectionHead, bits.tsx,
   ZoneChips and the .mk-line search input), at phone size.
   ========================================================================== */

/* SectionHead: the sprig does an eyebrow's job; .mk-h1 at 30px, the lede 24px under */
export function SectionHead({ title, lede }: { title: string; lede?: string }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Sprig size={38} />
        <T variant="h1" style={{ flex: 1, lineHeight: 32 }}>{title}</T>
      </View>
      {lede ? <T style={s.lede}>{lede}</T> : null}
    </View>
  )
}

/* .mk-label */
export function Label({ children }: { children: string }) {
  return <T style={s.label}>{children}</T>
}

/* .mk-line: a bottom rule that goes crimson on focus, a search glass, and a clear button */
export function SearchLine({ value, onChange, placeholder, maxLength = 80, clear = true }: { value: string; onChange: (v: string) => void; placeholder: string; maxLength?: number; clear?: boolean }) {
  const t = useT()
  const [focused, setFocused] = useState(false)
  return (
    <View style={[s.line, focused && { borderBottomColor: colors.crimson }]}>
      <UiIcon name="search" size={20} color={colors.ash} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={t(placeholder)}
        placeholderTextColor={colors.ash}
        selectionColor={colors.crimson}
        cursorColor={colors.crimson}
        maxLength={maxLength}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        returnKeyType="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={s.input}
        numberOfLines={1}
      />
      {clear && value ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t('Clear the search')} onPress={() => onChange('')} hitSlop={8} style={s.clear}>
          <UiIcon name="close" size={16} color={colors.pearl} />
        </Pressable>
      ) : null}
    </View>
  )
}

/* one scrolling line of chips on a phone, edge to edge, not a wall */
export function ChipRail({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[{ marginHorizontal: -edge, flexGrow: 0 }, style]}
      contentContainerStyle={{ paddingHorizontal: edge, gap: 8 }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  )
}

/* All, then the sides of the city that have something to show; told apart by filtering, never colour */
export function ZoneChips({ zones, value, onChange, style }: { zones: readonly ZoneId[]; value: ZoneId | null; onChange: (zone: ZoneId | null) => void; style?: StyleProp<ViewStyle> }) {
  return (
    <ChipRail style={style}>
      <Chip label="All" active={value === null} onPress={() => onChange(null)} />
      {ZONES.filter((zone) => zones.includes(zone.id)).map((zone) => (
        <Chip key={zone.id} label={zone.label} active={value === zone.id} onPress={() => onChange(value === zone.id ? null : zone.id)} />
      ))}
    </ChipRail>
  )
}

/* a pujo's row: the whole row opens it; a hairline above each, and below the last */
export function PujoRow({ name, meta, famous = false, onOpen, current = false, last = false }: { name: string; meta?: string | null; famous?: boolean; onOpen: () => void; current?: boolean; last?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onOpen}
      style={[s.row, last && s.rowLast, current && s.rowCurrent]}
    >
      {({ pressed }) => (
        <>
          <T noBn style={[s.rowName, (pressed || current) && { color: colors.white }]}>
            {name}
            {famous ? <T style={s.famousTag}>{'  Famous'}</T> : null}
          </T>
          {meta ? <T noBn style={[s.rowMeta, pressed && { color: colors.taxi }]}>{meta}</T> : null}
        </>
      )}
    </Pressable>
  )
}

/* .mk-btn--text: Show all, Show more */
export function MoreButton({ label, onPress, style }: { label: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[s.more, style]} hitSlop={4}>
      {({ pressed }) => <T style={[s.moreLabel, pressed && { color: colors.white }]}>{label}</T>}
    </Pressable>
  )
}

/* a small square per Metro line the station is on (official colours; the name is always beside it) */
export function LineMark({ station }: { station: Station }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2, marginRight: 8 }}>
      {station.lines.map((line) => <View key={line} style={{ width: 9, height: 9, borderRadius: 2, backgroundColor: METRO_LINES[line].colour }} />)}
    </View>
  )
}

/* .mk-band: 64px above and below at phone width, the page edge either side */
export const band = { paddingVertical: 64, paddingHorizontal: edge } as const

export const s = StyleSheet.create({
  lede: { marginTop: 24, fontFamily: fonts.text, fontSize: 16, lineHeight: 26.4, color: colors.pearl },
  label: { marginBottom: 8, fontFamily: fonts.text, fontSize: 14, lineHeight: 20, letterSpacing: 0.21, color: colors.ash },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderBottomWidth: 1, borderBottomColor: 'rgba(242,241,237,0.18)' },
  input: { flex: 1, minWidth: 0, minHeight: 50, padding: 0, fontFamily: fonts.text, fontSize: 17, letterSpacing: 0.17, color: colors.pearl },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  row: { minHeight: 56, paddingVertical: 12, gap: 2, justifyContent: 'center', borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.08)' },
  rowLast: { borderBottomWidth: 1, borderBottomColor: 'rgba(242,241,237,0.08)' },
  /* the row open in the sheet: a neutral bar, not a colour */
  rowCurrent: { borderLeftWidth: 2, borderLeftColor: 'rgba(242,241,237,0.5)', paddingLeft: 12 },
  rowName: { fontFamily: fonts.display, fontSize: 17, lineHeight: 22, letterSpacing: -0.085, color: colors.pearl },
  famousTag: { fontFamily: fonts.text, fontSize: 13, letterSpacing: 0.26, color: colors.ash },
  rowMeta: { fontFamily: fonts.text, fontSize: 13, lineHeight: 18, letterSpacing: 0.26, color: colors.ash },
  more: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginTop: 8 },
  moreLabel: { fontFamily: fonts.text, fontSize: 16, lineHeight: 20, letterSpacing: 0.16, color: colors.pearl },
})
