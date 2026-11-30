import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type LayoutRectangle } from 'react-native'
import { T } from '../kit/T'
import { colors, edge, fonts } from '../../lib/theme'
import { CALENDAR_DAYS, PUJO_SCHEDULE, formatPujoDate, formatPujoDay } from './lib'

/*
 * Panchami and the five days as tabs: choose a day, see what happens on it
 * (the web's PujoCalendar). In the homecoming band, so no crimson — Taxi
 * Yellow marks the choice. The days scroll sideways, edge to edge, and the
 * chosen one slides to the middle with the underline under it.
 */
export function PujoCalendar({ active, onChange }: { active: number; onChange: (day: number) => void }) {
  const { width } = useWindowDimensions()
  const rail = useRef<ComponentRef<typeof ScrollView>>(null)
  const [tabs, setTabs] = useState<Record<number, LayoutRectangle>>({})
  const barX = useRef(new Animated.Value(0)).current
  const barW = useRef(new Animated.Value(0)).current
  const placed = useRef(false)

  const tab = tabs[active]
  useEffect(() => {
    if (!tab) return
    const smooth = placed.current
    placed.current = true
    const to = (v: Animated.Value, value: number) => Animated.timing(v, { toValue: value, duration: smooth ? 320 : 0, easing: Easing.bezier(0.32, 0.72, 0, 1), useNativeDriver: false })
    Animated.parallel([to(barX, tab.x), to(barW, tab.width)]).start()
    /* the rail's padding is the page edge; centre the tab in the screen */
    rail.current?.scrollTo({ x: Math.max(0, edge + tab.x - (width - tab.width) / 2), animated: smooth })
  }, [tab, width, barX, barW])

  const day = CALENDAR_DAYS[active]
  const sittings = PUJO_SCHEDULE[day.en] ?? []

  return (
    <View>
      <ScrollView
        ref={rail}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -edge }}
        contentContainerStyle={{ paddingHorizontal: edge }}
      >
        <View style={s.tabs} accessibilityRole="tablist">
          {CALENDAR_DAYS.map((d, i) => (
            <Pressable
              key={d.en}
              accessibilityRole="tab"
              accessibilityState={{ selected: i === active }}
              onPress={() => onChange(i)}
              onLayout={(e) => {
                const layout = e.nativeEvent.layout
                setTabs((current) => ({ ...current, [i]: layout }))
              }}
              style={({ pressed }) => [s.tab, { opacity: i === active ? 1 : pressed ? 0.85 : 0.55 }]}
            >
              <T bn noBn size={21} color={colors.pearl} style={{ lineHeight: 31 }}>{d.bn}</T>
              <T noBn style={s.dayEn}>{d.en}</T>
              <T noBn style={s.dayDate}>{formatPujoDay(d)}</T>
            </Pressable>
          ))}
          <Animated.View style={[s.bar, { width: barW, transform: [{ translateX: barX }], opacity: tab ? 1 : 0 }]} />
        </View>
      </ScrollView>

      <View key={day.en} style={s.panel}>
        <T noBn style={s.eyebrow}>{`${formatPujoDay(day)} · ${day.en}`.toUpperCase()}</T>
        {sittings.length > 0 ? (
          sittings.map((sitting, n) => (
            <View key={sitting.iso} style={n > 0 && { marginTop: 24 }}>
              {/* a day over two dates names each one */}
              {sittings.length > 1 ? <T noBn style={s.date}>{formatPujoDate(sitting.iso)}</T> : null}
              <View style={s.moments}>
                {sitting.moments.map((m) => (
                  <View key={m.name} style={s.moment}>
                    {m.key ? <View style={s.ring}><View style={[s.dotInner, { backgroundColor: colors.taxi }]} /></View> : <View style={s.dot} />}
                    <View style={s.momentRow}>
                      <T style={[s.name, m.key && s.nameKey]}>{m.key ? m.name.toUpperCase() : m.name}</T>
                      {m.time ? <T noBn style={[s.time, m.key && { color: colors.taxi }]}>{m.time}</T> : null}
                    </View>
                    {m.note ? <T style={s.note}>{m.note}</T> : null}
                  </View>
                ))}
              </View>
            </View>
          ))
        ) : (
          <T style={s.coming}>{`The ${day.en} timings from the panjika are on their way.`}</T>
        )}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(242,241,237,0.12)' },
  tab: { gap: 2 },
  dayEn: { fontFamily: fonts.text, fontSize: 13, lineHeight: 18, letterSpacing: 0.52, color: colors.ash },
  dayDate: { fontFamily: fonts.text, fontSize: 13, lineHeight: 18, color: colors.ash },
  bar: { position: 'absolute', left: 0, bottom: -1, height: 2, borderRadius: 2, backgroundColor: colors.taxi },
  panel: { paddingTop: 24 },
  eyebrow: { marginBottom: 16, fontFamily: fonts.text, fontSize: 11, lineHeight: 16, letterSpacing: 1.54, color: colors.taxi },
  date: { marginBottom: 12, fontFamily: fonts.text, fontSize: 13, letterSpacing: 0.52, color: colors.pearl },
  /* a timeline: a hairline down the left, a dot at each moment */
  moments: { paddingLeft: 24, borderLeftWidth: 1, borderLeftColor: 'rgba(242,241,237,0.14)', gap: 16 },
  moment: { position: 'relative', gap: 2 },
  momentRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 16 },
  dot: { position: 'absolute', left: -24 - 3.5, top: 8, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.ash },
  /* the day's one unmissable moment: a yellow dot with a 4px halo */
  ring: { position: 'absolute', left: -24 - 7.5, top: 4, width: 14, height: 14, borderRadius: 7, backgroundColor: 'rgba(242,179,61,0.18)', alignItems: 'center', justifyContent: 'center' },
  dotInner: { width: 6, height: 6, borderRadius: 3 },
  name: { flex: 1, fontFamily: fonts.text, fontSize: 15, lineHeight: 22.5, color: colors.pearl },
  nameKey: { fontSize: 13, letterSpacing: 1.56, color: colors.white },
  time: { fontFamily: fonts.text, fontSize: 14, lineHeight: 21, color: colors.ash, fontVariant: ['tabular-nums'] },
  note: { fontFamily: fonts.text, fontSize: 13, lineHeight: 19.5, color: colors.ash },
  coming: { fontFamily: fonts.text, fontSize: 14, lineHeight: 22.4, color: colors.ash },
})
