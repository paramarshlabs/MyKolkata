import { useState } from 'react'
import { StyleSheet, View, type GestureResponderEvent } from 'react-native'
import Svg, { Line, Path } from 'react-native-svg'
import { Sprig } from '../kit/brand'
import { T } from '../kit/T'
import { colors, radius, shadow } from '../../lib/theme'
import { MONTHS } from './when'

export type TrendPoint = { d: string; v: number }

/* .pulsePlot at phone width: clamp(150px, 15vw, 210px); the web's viewBox keeps the line between 14/240 and 226/240 */
const H = 150
const TOP = (14 / 240) * H
const BOTTOM = (226 / 240) * H

const utc = (d: string) => new Date(`${d}T00:00:00Z`)
export const dayLabel = (d: string) => `${utc(d).getUTCDate()} ${MONTHS[utc(d).getUTCMonth()]}`

/* Catmull-Rom through the values, as cubic Béziers: a line drawn by hand */
function smooth(xy: [number, number][]) {
  if (xy.length < 2) return ''
  let d = `M${xy[0][0].toFixed(1)} ${xy[0][1].toFixed(1)}`
  for (let i = 0; i < xy.length - 1; i++) {
    const [x0, y0] = xy[Math.max(0, i - 1)]
    const [x1, y1] = xy[i]
    const [x2, y2] = xy[i + 1]
    const [x3, y3] = xy[Math.min(xy.length - 1, i + 2)]
    const c1 = [x1 + (x2 - x0) / 6, Math.min(BOTTOM, y1 + (y2 - y0) / 6)]
    const c2 = [x2 - (x3 - x1) / 6, Math.min(BOTTOM, y2 - (y3 - y1) / 6)]
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`
  }
  return d
}

/*  One series, so no legend. The highest point is marked when it isn't the
    end, and the line ends in a sprig — the alpona rule, drawn from data.
    Touching the plot reads that day or week off (the web's hover).          */
export function PulseChart({ points, peakIndex, daily = false, peakLabel, nowLabel }: {
  points: TrendPoint[]; peakIndex: number | null; daily?: boolean; peakLabel: string; nowLabel: string
}) {
  const [W, setW] = useState(0)
  const [hover, setHover] = useState<number | null>(null)
  const n = points.length
  const last = n - 1
  const x = (i: number) => (n > 1 ? (i / last) * W : 0)
  const y = (v: number) => BOTTOM - (v / 100) * (BOTTOM - TOP)
  const xy = points.map((p, i) => [x(i), y(p.v)] as [number, number])

  const months = points
    .map((p, i) => ({ i, label: MONTHS[utc(p.d).getUTCMonth()], m: p.d.slice(0, 7) }))
    .filter((p, i, all) => i === 0 || p.m !== all[i - 1].m)
    .slice(1)
    /* the web hides every other month under 700px */
    .filter((_, i) => i % 2 === 0)

  const read = (e: GestureResponderEvent) => {
    if (!W) return
    setHover(Math.round(Math.min(1, Math.max(0, e.nativeEvent.locationX / W)) * last))
  }
  const edge = peakIndex == null ? null : x(peakIndex) < W * 0.12 ? 'start' : x(peakIndex) > W * 0.88 ? 'end' : null

  return (
    <View style={{ marginTop: 32 }}>
      <View
        style={{ height: H }}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={read}
        onResponderMove={read}
        onResponderRelease={() => setHover(null)}
        onResponderTerminate={() => setHover(null)}
        /* a vertical drag still scrolls the page */
        onResponderTerminationRequest={() => true}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {W > 0 ? (
          <>
            <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
              <Line x1={0} x2={W} y1={BOTTOM} y2={BOTTOM} stroke="rgba(242,241,237,0.24)" strokeWidth={1} strokeDasharray="2 6" />
              <Path d={smooth(xy)} fill="none" stroke={colors.pearl} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              {hover != null ? <Line x1={x(hover)} x2={x(hover)} y1={TOP} y2={BOTTOM} stroke="rgba(242,241,237,0.32)" strokeWidth={1} /> : null}
            </Svg>

            {peakIndex != null ? (
              <View style={[s.peak, { left: x(peakIndex) - 4.5, top: y(points[peakIndex].v) - 4.5 }]}>
                <View style={[s.peakLabel, edge === 'start' ? { left: -2, alignItems: 'flex-start' } : edge === 'end' ? { right: -2, alignItems: 'flex-end' } : { left: -96, width: 201, alignItems: 'center' }]}>
                  <T variant="meta" noBn numberOfLines={1}>{peakLabel}</T>
                </View>
              </View>
            ) : null}

            {/* the sprig stands on the line's last point */}
            <View style={[s.now, { right: W - x(last) - 6, bottom: H - y(points[last].v) }]}>
              <T noBn style={s.nowLabel}>{nowLabel}</T>
              <Sprig size={30} />
            </View>

            {hover != null ? (
              <View style={[s.tip, { bottom: H - y(points[hover].v) + 10 }, hover > last * 0.8 ? { right: W - x(hover) } : { left: x(hover) }]}>
                <T noBn style={s.tipText}>{daily ? dayLabel(points[hover].d) : `Week of ${dayLabel(points[hover].d)}`}: {points[hover].v}</T>
              </View>
            ) : null}
          </>
        ) : null}
      </View>
      <View style={s.months}>
        {months.map((m) => (
          <T key={m.m} variant="meta" noBn style={[s.month, { left: x(m.i) - 30 }]}>{m.label}</T>
        ))}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  peak: { position: 'absolute', width: 9, height: 9, borderRadius: 999, backgroundColor: colors.obsidian, borderWidth: 2, borderColor: colors.pearl },
  peakLabel: { position: 'absolute', bottom: 16 },
  now: { position: 'absolute', flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  nowLabel: { paddingBottom: 4, fontSize: 14, lineHeight: 18, letterSpacing: 0.14, color: colors.taxi },
  tip: {
    position: 'absolute', paddingVertical: 6, paddingHorizontal: 10, borderRadius: radius.sm,
    backgroundColor: colors.slate, borderWidth: 1, borderColor: 'rgba(242,241,237,0.14)', ...shadow.card,
  },
  tipText: { fontSize: 13, lineHeight: 17, color: colors.pearl },
  months: { position: 'relative', marginTop: 12, height: 18 },
  month: { position: 'absolute', top: 0, width: 60, textAlign: 'center', fontSize: 12, letterSpacing: 0.24 },
})
