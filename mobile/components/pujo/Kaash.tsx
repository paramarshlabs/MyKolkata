import { Image } from 'expo-image'
import { memo } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg'

/*
 * The kaash-phool still behind the countdown: the web's KaashPhoolScene
 * (components/brand/KaashPhool.tsx), same seeds and drawing. The web's sky is
 * a WebGL cloud shader; here it is its resting frame — the shader's two sky
 * colours and soft clouds drawn as radial washes. The wind and grain are left
 * out: they are motion and texture, not composition.
 */

function seeded(seed: number) {
  let x = seed
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648
    return x / 2147483648
  }
}

type PlumeT = { x: number; h: number; lean: number; o: number; ground: number; front: boolean }

const HERO: PlumeT[] = [
  { x: 40, h: 460, lean: 132, o: 0.94, ground: 900, front: true },
  { x: 110, h: 500, lean: 150, o: 0.96, ground: 910, front: true },
  { x: 190, h: 430, lean: 118, o: 0.9, ground: 898, front: true },
  { x: 270, h: 520, lean: 162, o: 0.98, ground: 918, front: true },
  { x: 360, h: 470, lean: 140, o: 0.93, ground: 904, front: true },
  { x: 450, h: 400, lean: 114, o: 0.88, ground: 892, front: true },
  { x: 530, h: 350, lean: 98, o: 0.82, ground: 886, front: true },
  { x: 610, h: 290, lean: 86, o: 0.74, ground: 878, front: true },
  { x: 1180, h: 230, lean: 78, o: 0.76, ground: 872, front: true },
  { x: 1280, h: 270, lean: 94, o: 0.82, ground: 888, front: true },
  { x: 1385, h: 205, lean: 70, o: 0.7, ground: 868, front: true },
  { x: 1488, h: 248, lean: 82, o: 0.78, ground: 882, front: true },
]

const FIELD: PlumeT[] = (() => {
  const r = seeded(20141002)
  const out: PlumeT[] = []
  for (let i = 0; i < 96; i++) {
    const roll = r()
    const x = roll < 0.64 ? r() * 940 : roll < 0.8 ? 940 + r() * 260 : 1200 + r() * 380
    const left = x < 920
    const front = r() > (left ? 0.48 : 0.7)
    const ground = front ? 868 + r() * 40 : 628 + r() * 110
    out.push({
      x,
      h: (front ? 120 : 64) + r() * (left ? 210 : 88),
      lean: 24 + r() * 92 + (left ? 18 : 0),
      o: Math.min(1, (front ? 0.5 : 0.2) + r() * 0.42),
      ground,
      front,
    })
  }
  return out
})()

const GRASS = (() => {
  const r = seeded(20141003)
  return Array.from({ length: 110 }, () => ({ x: r() * 1600, h: 18 + r() * 48, lean: 10 + r() * 32, o: 0.22 + r() * 0.5, ground: 810 + r() * 90 }))
})()

const PLUMES = [...FIELD, ...HERO]

/* a kaash plume is a dense soft spike: filled teardrops, not a fern of long barbs */
function Plume({ k }: { k: PlumeT }) {
  const tipX = k.x + k.lean
  const tipY = k.ground - k.h
  const hh = k.h * (k.front ? 0.6 : 0.5)
  const n = k.front && k.h > 260 ? 5 : 0
  const petals = []
  for (let j = 0; j < n; j++) {
    const f = (j / (n - 1)) * 0.22
    const py = tipY + f * hh
    const px = tipX - k.lean * f * 0.18
    const L = 26 * (0.7 + (1 - j / (n - 1)) * 0.35)
    const w = L * 0.4
    petals.push(
      <Path key={`l${j}`} fill="#FCFBF8" opacity={0.42 + (1 - f) * 0.28}
        d={`M${px} ${py} C${px - w} ${py - L * 0.28}, ${px - w * 0.55} ${py - L * 0.78}, ${px} ${py - L} C${px - w * 0.12} ${py - L * 0.45}, ${px - w * 0.08} ${py - L * 0.18}, ${px} ${py}Z`} />,
      <Path key={`r${j}`} fill="#F2F1ED" opacity={0.38 + (1 - f) * 0.3}
        d={`M${px} ${py} C${px + w} ${py - L * 0.28}, ${px + w * 0.55} ${py - L * 0.78}, ${px} ${py - L} C${px + w * 0.12} ${py - L * 0.45}, ${px + w * 0.08} ${py - L * 0.18}, ${px} ${py}Z`} />,
    )
  }
  const cx = tipX
  const cy = tipY + hh * 0.46
  const rot = k.lean * 0.18
  return (
    <G opacity={k.front ? Math.min(1, k.o + 0.08) : k.o * 0.75}>
      <Ellipse cx={cx} cy={cy} rx={k.front ? 28 : 16} ry={hh * 0.4} transform={`rotate(${rot} ${cx} ${cy})`} fill="#FCFBF8" opacity={k.front ? 0.62 : 0.28} />
      <Ellipse cx={cx + (k.front ? 5 : 3)} cy={cy + 6} rx={k.front ? 14 : 9} ry={hh * 0.34} transform={`rotate(${rot + 6} ${cx} ${cy})`} fill="#F2F1ED" opacity={k.front ? 0.4 : 0.18} />
      <Path
        d={`M${k.x} ${k.ground} Q${k.x + k.lean * 0.36} ${k.ground - k.h * 0.56} ${tipX} ${tipY + hh * 0.2}`}
        fill="none"
        stroke={k.front ? '#3A5234' : '#2A3A2E'}
        strokeLinecap="round"
        strokeWidth={k.front ? 1.45 : 0.9}
      />
      {petals}
    </G>
  )
}

/* the shader's clouds at rest: soft washes in the 1600×900 frame, one long bank and two wisps */
const CLOUDS: { cx: number; cy: number; rx: number; ry: number; o: number }[] = [
  /* the bank: greyer on the left, nearly white where the light is, right */
  { cx: 600, cy: 420, rx: 190, ry: 70, o: 0.7 },
  { cx: 700, cy: 405, rx: 220, ry: 80, o: 0.85 },
  { cx: 860, cy: 410, rx: 240, ry: 85, o: 1 },
  { cx: 980, cy: 430, rx: 200, ry: 78, o: 1 },
  { cx: 900, cy: 450, rx: 190, ry: 50, o: 0.9 },
  { cx: 760, cy: 350, rx: 110, ry: 32, o: 0.5 },
  { cx: 900, cy: 360, rx: 100, ry: 30, o: 0.5 },
  { cx: 690, cy: 470, rx: 240, ry: 30, o: 0.45 },
  /* wisps: top right, the left edge, and two thin streaks high up */
  { cx: 1000, cy: 150, rx: 42, ry: 52, o: 0.8 },
  { cx: 594, cy: 214, rx: 34, ry: 22, o: 0.45 },
  { cx: 760, cy: 95, rx: 220, ry: 7, o: 0.22 },
  { cx: 880, cy: 190, rx: 180, ry: 8, o: 0.18 },
]

function SceneSvg({ width, height }: { width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 1600 900" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="kp-sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1E6FB8" />
          <Stop offset="1" stopColor="#7AB8E0" />
        </LinearGradient>
        <RadialGradient id="kp-cloud" cx="0.5" cy="0.5" rx="0.5" ry="0.5">
          <Stop offset="0" stopColor="#F2F1ED" stopOpacity={1} />
          <Stop offset="0.55" stopColor="#F2F1ED" stopOpacity={0.75} />
          <Stop offset="1" stopColor="#F2F1ED" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id="kp-field" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#5A7A42" />
          <Stop offset="0.42" stopColor="#3D5C32" />
          <Stop offset="1" stopColor="#1A2E1C" />
        </LinearGradient>
        <RadialGradient id="kp-sunlit" cx="0.76" cy="0.64" rx="0.28" ry="0.28">
          <Stop offset="0" stopColor="#7A9A52" stopOpacity={0.55} />
          <Stop offset="1" stopColor="#7A9A52" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="kp-soft" cx="0.5" cy="0.5" rx="0.5" ry="0.5">
          <Stop offset="0" stopColor="#FCFBF8" stopOpacity={1} />
          <Stop offset="1" stopColor="#FCFBF8" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="kp-vignette" cx="0.5" cy="0.42" rx="0.72" ry="0.72">
          <Stop offset="0.55" stopColor="#132A2E" stopOpacity={0} />
          <Stop offset="1" stopColor="#132A2E" stopOpacity={0.32} />
        </RadialGradient>
      </Defs>

      {/* the sky stops at the horizon: 500 field + translate(0 80) on the web */}
      <Rect x="0" y="0" width="1600" height="581" fill="url(#kp-sky)" />
      {CLOUDS.map((c, i) => <Ellipse key={i} cx={c.cx} cy={c.cy} rx={c.rx} ry={c.ry} fill="url(#kp-cloud)" opacity={c.o} />)}

      <G transform="translate(0 80)">
        <Rect x="0" y="500" width="1600" height="400" fill="url(#kp-field)" />
        <Rect x="0" y="500" width="1600" height="400" fill="url(#kp-sunlit)" />
        <Path
          d="M0 524 C90 506, 170 518, 260 502 C350 484, 450 516, 560 498 C670 476, 790 518, 920 500 C1060 480, 1200 516, 1360 502 C1480 492, 1560 514, 1600 508 L1600 536 L0 536 Z"
          fill="#132A2E"
          opacity={0.22}
        />
        {/* the web blurs these; a radial wash is the same soft light without a filter */}
        <Ellipse cx="260" cy="640" rx="230" ry="96" transform="rotate(-20 260 640)" fill="url(#kp-soft)" opacity={0.22} />
        <Ellipse cx="430" cy="660" rx="200" ry="88" transform="rotate(-24 430 660)" fill="url(#kp-soft)" opacity={0.2} />
        <Ellipse cx="580" cy="680" rx="160" ry="74" transform="rotate(-18 580 680)" fill="url(#kp-soft)" opacity={0.16} />
        {/* the web blurs the back row (stdDeviation 2.2); fainter reads the same at rest */}
        <G opacity={0.5}>{PLUMES.filter((k) => !k.front).map((k, i) => <Plume key={`b${i}`} k={k} />)}</G>
        <G fill="none" stroke="#3A5234" strokeLinecap="round">
          {GRASS.map((g, i) => (
            <Path
              key={i}
              d={`M${g.x} ${g.ground} Q${g.x + g.lean * 0.35} ${g.ground - g.h * 0.5} ${g.x + g.lean * 0.7} ${g.ground - g.h * 0.72}`}
              strokeWidth={1.1}
              opacity={g.o * 0.7}
            />
          ))}
        </G>
        <G>{PLUMES.filter((k) => k.front).map((k, i) => <Plume key={`f${i}`} k={k} />)}</G>
      </G>
      <Rect width="1600" height="900" fill="url(#kp-vignette)" />
    </Svg>
  )
}

const Scene = memo(SceneSvg)

const EYES = require('./durgaeyes.png')

/* sky + field share a 16:9 cover box, centred, as .mk-sky-fit does */
export function KaashPhoolScene({ width, height }: { width: number; height: number }) {
  const boxW = Math.max(width, (height * 16) / 9)
  const boxH = Math.max(height, (width * 9) / 16)
  /* phone: centred, top 9%, min(66vw, 270px) */
  const eyesW = Math.min(width * 0.66, 270)
  const eyesH = eyesW * (419 / 596)
  const eyes = { position: 'absolute' as const, top: height * 0.09, left: (width - eyesW) / 2, width: eyesW, height: eyesH }
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={{ position: 'absolute', left: (width - boxW) / 2, top: (height - boxH) / 2 }}>
        <Scene width={boxW} height={boxH} />
      </View>
      {/* the web's drop-shadow halo (stacked Pearl glows round the drawing), as radial washes behind it */}
      <Svg style={{ position: 'absolute', left: eyes.left - eyesW * 0.25, top: eyes.top - eyesH * 0.25 }} width={eyesW * 1.5} height={eyesH * 1.5}>
        <Defs>
          <RadialGradient id="kp-halo" cx="0.5" cy="0.5" rx="0.5" ry="0.5">
            <Stop offset="0" stopColor="#F2F1ED" stopOpacity={1} />
            <Stop offset="0.5" stopColor="#F2F1ED" stopOpacity={0.8} />
            <Stop offset="1" stopColor="#F2F1ED" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {/* the two eyes, then the third */}
        <Ellipse cx={eyesW * 0.56} cy={eyesH * 0.83} rx={eyesW * 0.18} ry={eyesH * 0.15} fill="url(#kp-halo)" opacity={0.95} />
        <Ellipse cx={eyesW * 0.94} cy={eyesH * 0.83} rx={eyesW * 0.18} ry={eyesH * 0.15} fill="url(#kp-halo)" opacity={0.95} />
        <Ellipse cx={eyesW * 0.75} cy={eyesH * 0.6} rx={eyesW * 0.09} ry={eyesH * 0.2} fill="url(#kp-halo)" opacity={0.85} />
      </Svg>
      <Image source={EYES} style={[eyes, { opacity: 0.94 }]} contentFit="contain" />
    </View>
  )
}
