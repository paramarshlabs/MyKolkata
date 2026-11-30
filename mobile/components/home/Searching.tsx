import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { T } from '../kit/T'
import { colors, fonts, radius } from '../../lib/theme'
import { LiveHead } from './Heads'
import { PulseChart, dayLabel, type TrendPoint } from './PulseChart'

/* frontend/lib/live/searching.ts and trend.ts */
export type Trend = { keyword: string; geo: string; points: TrendPoint[] }
export type Rising = { query: string; growth: string }
export type Derby = { a: { name: string; share: number }; b: { name: string; share: number } }
export type SearchingFeed = { rising: Rising[]; derby: Derby | null; pulse?: Trend | null }

const DAY_MS = 86_400_000
const google = (query: string) => Linking.openURL(`https://www.google.com/search?q=${encodeURIComponent(query)}`)
const times = (ratio: number) => `${ratio >= 10 ? Math.round(ratio) : Math.round(ratio * 10) / 10} times`

/* a rising search read off its line: days or weeks, the last week against the
   four before it, and the highest point unless it is the end (lib/live/trend.ts) */
function readPulse({ points }: Trend) {
  const n = points.length
  const gaps = points.slice(1).map((point, i) => (Date.parse(point.d) - Date.parse(points[i].d)) / DAY_MS).sort((a, b) => a - b)
  const daily = (gaps[Math.floor(gaps.length / 2)] ?? 7) <= 2
  const week = daily ? 7 : 1
  const mean = (list: TrendPoint[]) => (list.length ? list.reduce((sum, point) => sum + point.v, 0) / list.length : 0)
  const recent = mean(points.slice(-week))
  const before = mean(points.slice(Math.max(0, n - 5 * week), n - week))
  let peak = 0
  points.forEach((point, i) => { if (point.v > points[peak].v) peak = i })
  return {
    daily,
    current: points[n - 1],
    peakIndex: peak < n - week && points[peak].v > 0 ? peak : null,
    ratio: before >= 1 ? recent / before : null,
  }
}

/* the week's fastest-rising search, drawn over its last three months */
function Pulse({ trend }: { trend: Trend }) {
  const reading = readPulse(trend)
  const span = reading.daily ? 'past week' : 'latest week'
  const summary = reading.ratio == null ? 'A month ago almost nobody in West Bengal was searching for it.'
    : reading.ratio >= 1.5 ? `Searched ${times(reading.ratio)} as much in the ${span} as in the four weeks before.`
    : reading.ratio >= 0.8 ? `Searched about as much in the ${span} as in the four weeks before.`
    : `Searched less in the ${span} than in the four weeks before.`
  const peak = reading.peakIndex
  return (
    <View style={s.panel}>
      <T variant="caption" style={{ marginBottom: 8 }}>Rising fastest</T>
      <Pressable accessibilityRole="link" onPress={() => google(trend.keyword)} style={{ alignSelf: 'flex-start' }}>
        {({ pressed }) => (
          <T noBn style={[s.query, { textDecorationColor: pressed ? colors.crimson : 'rgba(242,241,237,0.3)' }]}>{trend.keyword}</T>
        )}
      </Pressable>
      <T style={s.line}>{summary}</T>
      <PulseChart
        points={trend.points}
        peakIndex={peak}
        daily={reading.daily}
        peakLabel={peak != null ? `${dayLabel(trend.points[peak].d)}, ${trend.points[peak].v}` : ''}
        nowLabel={`${dayLabel(reading.current.d)}, ${reading.current.v}`}
      />
      <T variant="meta" style={{ marginTop: 16 }}>
        {`${reading.daily ? 'Day by day' : 'Week by week'}, the past three months. 100 is its busiest ${reading.daily ? 'day' : 'week'}.`}
      </T>
    </View>
  )
}

function DerbyPanel({ derby }: { derby: Derby }) {
  const { a, b } = derby
  return (
    <View style={[s.panel, { padding: 20 }]} accessibilityLabel={`${a.name} ${a.share}%, ${b.name} ${b.share}%`}>
      <T variant="caption" style={{ marginBottom: 24 }}>The derby, in searches this week</T>
      <View style={s.split}>
        <T noBn style={s.club}>{a.name}</T>
        <T noBn style={s.club}>{b.name}</T>
      </View>
      {/* two thin fills with a 2px gap; which side is which is written above it */}
      <View style={s.bar}>
        <View style={[s.fill, { flexGrow: a.share, backgroundColor: colors.pearl, borderTopLeftRadius: 4, borderBottomLeftRadius: 4 }]} />
        <View style={[s.fill, { flexGrow: b.share, backgroundColor: 'rgba(242,241,237,0.34)', borderTopRightRadius: 4, borderBottomRightRadius: 4 }]} />
      </View>
      <View style={[s.split, { marginTop: 8, marginBottom: 16 }]}>
        <T noBn style={s.share}>{a.share}%</T>
        <T noBn style={s.share}>{b.share}%</T>
      </View>
      <T variant="meta" noBn>
        {a.share === b.share ? 'Dead level.' : `${a.share > b.share ? a.name : b.name} ahead by ${Math.abs(a.share - b.share)} points.`}
      </T>
    </View>
  )
}

/*  What the city is typing into Google this week: the fastest riser drawn as
    a line, the rest of the searches rising with "Kolkata" (a ranking, so
    numbered, counting on from the one drawn) and the derby as a split of the
    two clubs' searches. Renders nothing without the feed.                   */
export function Searching({ feed }: { feed: SearchingFeed | null }) {
  if (!feed || (!feed.rising.length && !feed.derby)) return null
  const { derby, pulse } = feed
  const drawn = pulse ? feed.rising.findIndex((item) => item.query === pulse.keyword) : -1
  const rising = drawn === 0 ? feed.rising.slice(1) : feed.rising
  const start = drawn === 0 ? 2 : 1
  return (
    <View style={{ paddingBottom: 64 }}>
      <LiveHead title="What Kolkata is searching" source="Rising in West Bengal this week alongside the word Kolkata, from Google Trends." />
      <View style={{ gap: 48 }}>
        {pulse ? <Pulse trend={pulse} /> : null}
        {rising.length || derby ? (
          <View style={{ gap: 32 }}>
            {rising.length ? (
              <View style={{ gap: 2 }}>
                {rising.map((item, i) => (
                  <Pressable key={item.query} accessibilityRole="link" onPress={() => google(item.query)} style={({ pressed }) => [s.rise, pressed && { backgroundColor: 'rgba(242,241,237,0.04)' }]}>
                    {({ pressed }) => (
                      <>
                        <T variant="meta" noBn style={s.rank}>{String(start + i)}</T>
                        <T noBn style={s.riseQuery}>{item.query}</T>
                        {item.growth ? <T variant="meta" noBn color={pressed ? colors.taxi : colors.ash}>{item.growth}</T> : null}
                      </>
                    )}
                  </Pressable>
                ))}
              </View>
            ) : null}
            {derby ? <DerbyPanel derby={derby} /> : null}
          </View>
        ) : null}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  panel: { padding: 24, borderRadius: radius.lg, backgroundColor: colors.ink, borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)' },
  query: {
    fontFamily: fonts.display, color: colors.white, fontSize: 22, lineHeight: 27.5, letterSpacing: -0.33,
    textDecorationLine: 'underline', textDecorationStyle: 'solid',
  },
  line: { marginTop: 8, fontSize: 15, lineHeight: 23.25, letterSpacing: 0, color: colors.pearl },
  split: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  club: { fontFamily: fonts.display, color: colors.white, fontSize: 20, lineHeight: 26, letterSpacing: -0.3 },
  bar: { flexDirection: 'row', gap: 2, height: 10, marginTop: 12 },
  fill: { minWidth: 4, flexBasis: 0 },
  share: { fontSize: 15, lineHeight: 22, letterSpacing: 0, color: colors.pearl, fontVariant: ['tabular-nums'] },
  rise: { flexDirection: 'row', alignItems: 'baseline', gap: 12, paddingVertical: 12, paddingRight: 12, borderRadius: radius.sm },
  rank: { width: 35, textAlign: 'right', fontVariant: ['tabular-nums'] },
  riseQuery: { flex: 1, fontFamily: fonts.display, color: colors.pearl, fontSize: 18, lineHeight: 23.4, letterSpacing: -0.18 },
})
