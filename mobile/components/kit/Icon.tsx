/* GENERATED from frontend/components/brand/icons.tsx — same drawings, as react-native-svg.
   Regenerate rather than hand-edit if the web set changes. */
import type { ReactNode } from 'react'
import Svg, { Circle, Path, Rect } from 'react-native-svg'
import { colors } from '../../lib/theme'

/* the city set: line, 32px grid, 1.5px, no fills (design.md §7B) */
const ICONS = {
  howrah: (
    <>
      <Path d="M1 24h30" /><Path d="M7 24V6M25 24V6" /><Path d="M7 6h18" />
      <Path d="M7 6q9 8 18 0" /><Path d="M7 14h18" />
      <Path d="M1 24 7 19M31 24 25 19" /><Path d="M11 14v10M16 14v10M21 14v10" />
    </>
  ),
  tram: (
    <>
      <Rect x="5" y="9" width="22" height="14" rx="2" /><Path d="M5 14h22" />
      <Circle cx="10" cy="26" r="2.2" /><Circle cx="22" cy="26" r="2.2" />
      <Path d="M16 9V5l5-2" /><Path d="M9 18h4M19 18h4" />
    </>
  ),
  taxi: (
    <>
      <Path d="M3 22v-3q0-3 3-3l2.5-5q.7-1.5 2.5-1.5h10q1.8 0 2.5 1.5L26 16q3 0 3 3v3Z" />
      <Path d="M8.5 16h15" /><Circle cx="9" cy="22" r="2.4" /><Circle cx="23" cy="22" r="2.4" />
      <Rect x="13" y="4" width="6" height="3.5" rx="1" />
    </>
  ),
  rickshaw: (
    <>
      <Circle cx="11" cy="22" r="6" /><Circle cx="11" cy="22" r="1.5" />
      <Path d="M7 16h11l2-7H10Z" /><Path d="M10 9q1-5 6-5t5 5" />
      <Path d="M20 11 30 6M18 16l10-4" />
    </>
  ),
  victoria: (
    <>
      <Path d="M2 28h28" /><Path d="M4 25v-7h24v7" />
      <Path d="M11 18q0-6 5-6t5 6" /><Path d="M16 12V8" />
      <Path d="M5 18q0-3.5 3-3.5M27 18q0-3.5-3-3.5" /><Path d="M11 25v-4M21 25v-4" />
    </>
  ),
  bhaar: (
    <>
      <Path d="M10.5 13 12.5 25q.3 1.5 3.5 1.5t3.5-1.5L21.5 13Z" /><Path d="M9 13h14" />
      <Path d="M13.5 9q1.5-2 0-4M18.5 9q1.5-2 0-4" />
    </>
  ),
  phuchka: (
    <>
      <Circle cx="16" cy="18" r="9" /><Path d="M10 13q6-4 12 0" />
      <Path d="M13 9.5q3-2 6 0" /><Circle cx="13" cy="20" r="1" /><Circle cx="19" cy="21" r="1" />
    </>
  ),
  lamp: (
    <>
      <Path d="M16 29V13" /><Path d="M11.5 29h9" />
      <Path d="M12 13l2-6h4l2 6Z" /><Path d="M16 7V4" /><Circle cx="16" cy="2.5" r="1.2" />
      <Path d="M12.5 15q-4 0-4 3M19.5 15q4 0 4 3" />
    </>
  ),
  boat: (
    <>
      <Path d="M3 19h26l-3.5 6H6.5Z" /><Path d="M16 19V4" /><Path d="M16 6l8 5-8 3.5" />
      <Path d="M2 29q3-2.5 6 0t6 0 6 0 6 0" />
    </>
  ),
  balcony: (
    <>
      <Path d="M7 3h18v17H7Z" /><Path d="M7 9h18M7 14h18" /><Path d="M3 20h26" />
      <Path d="M6 20v7M11 20v7M16 20v7M21 20v7M26 20v7" /><Path d="M3 27h26" />
    </>
  ),
  book: (
    <>
      <Path d="M16 8q-4-3-11-2v18q7-1 11 2Z" /><Path d="M16 8q4-3 11-2v18q-7-1-11 2Z" />
      <Path d="M16 8v18" />
    </>
  ),
  signboard: (
    <>
      <Rect x="4" y="5" width="24" height="14" rx="1.5" /><Path d="M16 19v6" /><Path d="M10 28h12" />
      <Path d="M8 10h16M8 14.5h9" />
    </>
  ),
} satisfies Record<string, ReactNode>
export type CityIconName = keyof typeof ICONS

/* controls: 24px grid, 1.75 stroke, round joins, no fills */
const UI = {
  search: <><Circle cx="11" cy="11" r="6.5" /><Path d="M16 16l4.5 4.5" /></>,
  close: <Path d="M6 6l12 12M18 6 6 18" />,
  chevron: <Path d="M6 9l6 6 6-6" />,
  check: <Path d="M5 12l5 5L20 7" />,
  back: <Path d="M15 5l-7 7 7 7" />,
  locate: <><Circle cx="12" cy="12" r="6.5" /><Circle cx="12" cy="12" r="1.6" /><Path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" /></>,
  filter: <Path d="M4 7h16M7 12h10M10 17h4" />,
  grid: <><Rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><Rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><Rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><Rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></>,
  list: <Path d="M4 6.5h16M4 12h16M4 17.5h16" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  volume: <><Path d="M5 10v4h3l4 3V7l-4 3Z" /><Path d="M15 9q3 3 0 6M18 6q6 6 0 12" /></>,
  volumeOff: <><Path d="M5 10v4h3l4 3V7l-4 3Z" /><Path d="M16 9l5 6M21 9l-5 6" /></>,
  /* the Pujo trip planner's controls */
  share: <><Path d="M12 15V4" /><Path d="M8 8l4-4 4 4" /><Path d="M6 12v6.5q0 1.5 1.5 1.5h9q1.5 0 1.5-1.5V12" /></>,
  directions: <><Path d="M12 3 21 12 12 21 3 12Z" /><Path d="M9.5 14v-2.5q0-1 1-1h4" /><Path d="M13 8.5l2 2-2 2" /></>,
  pin: <><Path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11Z" /><Circle cx="12" cy="10" r="2.3" /></>,
  arrowUp: <Path d="M12 19V5M6 11l6-6 6 6" />,
  arrowDown: <Path d="M12 5v14M6 13l6 6 6-6" />,
  grip: <><Circle cx="9" cy="7" r=".6" /><Circle cx="15" cy="7" r=".6" /><Circle cx="9" cy="12" r=".6" /><Circle cx="15" cy="12" r=".6" /><Circle cx="9" cy="17" r=".6" /><Circle cx="15" cy="17" r=".6" /></>,
  phone: <Path d="M6.5 3.5h3l1.5 4-2 1.5q1.5 3.5 5 5l1.5-2 4 1.5v3q0 2-2 2Q10 18 5.5 7.5q0-4 1-4Z" />,
  people: <><Circle cx="9" cy="8.5" r="3" /><Path d="M3.5 19q.5-5 5.5-5t5.5 5" /><Circle cx="17" cy="9.5" r="2.3" /><Path d="M16 14.2q4 .3 4.5 4.8" /></>,
  clock: <><Circle cx="12" cy="12" r="8.5" /><Path d="M12 7.5V12l3 2" /></>,
  trash: <><Path d="M4.5 7h15M9.5 7V4.5h5V7" /><Path d="M6.5 7l1 12.5h9l1-12.5" /></>,
  link: <><Path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2" /><Path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2" /></>,
  /* the phone tab bar (components/layout/Navbar.tsx) */
  home: <><Path d="M4 10.5 12 4l8 6.5" /><Path d="M6 9v10.5h4.5V15h3v4.5H18V9" /></>,
  diya: <><Path d="M12 4.5q2.2 2.6 0 5-2.2-2.4 0-5Z" /><Path d="M3.5 13h17q-1 5.5-8.5 5.5T3.5 13Z" /><Path d="M9 21h6" /></>,
  compass: <><Circle cx="12" cy="12" r="8.5" /><Path d="m15.5 8.5-2 5-5 2 2-5Z" /></>,
  sparkle: <><Path d="M10 4q.8 5.2 6 6-5.2.8-6 6-.8-5.2-6-6 5.2-.8 6-6Z" /><Path d="M18 14.5q.4 2.6 2.5 3-2.1.4-2.5 3-.4-2.6-2.5-3 2.1-.4 2.5-3Z" /><Path d="M17.5 3.5v3M16 5h3" /></>,
} satisfies Record<string, ReactNode>
export type UiIconName = keyof typeof UI

type Props<N> = { name: N; size?: number; color?: string; strokeWidth?: number }

export function CityIcon({ name, size = 32, color = colors.pearl, strokeWidth = 1.5 }: Props<CityIconName>) {
  return (
    <Svg viewBox="0 0 32 32" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </Svg>
  )
}

export function UiIcon({ name, size = 18, color = colors.pearl, strokeWidth = 1.75 }: Props<UiIconName>) {
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {UI[name]}
    </Svg>
  )
}
