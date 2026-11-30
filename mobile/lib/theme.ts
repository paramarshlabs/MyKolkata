import type { TextStyle, ViewStyle } from 'react-native'

/*
 * The brand, as the web has it: frontend/styles/brand-tokens.css, brand.css and
 * the @theme in app/globals.css (spec: /design.md). Values here are the phone
 * sizes — the web's clamp() floors at a 390px viewport.
 *
 * Clear Sans ships Regular only: hierarchy comes from size, tracking and colour,
 * never weight. Never set fontWeight on Latin text.
 */

export const colors = {
  obsidian: '#0d1012', // base canvas
  ink: '#141819', // surface 1 — cards, panels
  slate: '#1c2225', // surface 2 — elevated
  bordeaux: '#3f0d12', // warm surface
  bordeauxDeep: '#260a0e', // card surface on a red band
  crimsonDepth: '#710014',
  ruby: '#98111e',
  crimson: '#d72638', // the action colour
  taxi: '#f2b33d', // Kolkata yellow — a spark, never a surface
  ash: '#afa2a0', // muted UI text
  sand: '#b38f6f', // illustration only, never UI text
  pearl: '#f2f1ed', // body text
  white: '#fcfbf8', // the pop — display, numerals, card titles
  pop: '#fcfbf8', // alias of white (older mobile code)
  blush: '#fbe4e3',
  monsoon: '#132a2e', // gradients and shadows only
  /* hairlines on dark, from brand.css */
  line: 'rgba(242,241,237,0.16)',
  lineSoft: 'rgba(242,241,237,0.14)',
  lineStrong: 'rgba(242,241,237,0.22)',
  wash: 'rgba(242,241,237,0.05)',
} as const

/* the notch bar / tab bar (styles/notchbar.css) — a Pearl surface */
export const nav = {
  bg: colors.pearl,
  bg2: '#e4e2dc',
  fg: colors.obsidian,
  muted: '#6b6664',
  line: 'rgba(13,16,18,0.18)',
} as const

/* family names are the embedded file names (app.json → expo-font) */
export const fonts = {
  display: 'ClearSansDisplay',
  text: 'ClearSansText',
  bengali: 'NotoSansBengali-Regular',
  bengaliStrong: 'NotoSansBengali-SemiBold',
} as const

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64, 9: 96 } as const
/* --mk-edge at phone width: clamp(20px, 6vw, 80px) → ~23px on 390 */
export const edge = 22

export const radius = { sm: 8, md: 12, lg: 20, xl: 28, pill: 999, card: 14 } as const

/* letter-spacing in em → px for a given size */
const ls = (size: number, em: number) => size * em

/* the type scale at phone width (brand.css § type) */
export const type = {
  title: { fontFamily: fonts.display, color: colors.white, fontSize: 46, lineHeight: 46 * 0.98, letterSpacing: ls(46, -0.04) },
  display: { fontFamily: fonts.display, color: colors.white, fontSize: 36, lineHeight: 38, letterSpacing: ls(36, -0.035) },
  h1: { fontFamily: fonts.display, color: colors.white, fontSize: 30, lineHeight: 32, letterSpacing: ls(30, -0.03) },
  h2: { fontFamily: fonts.display, color: colors.white, fontSize: 25, lineHeight: 28, letterSpacing: ls(25, -0.02) },
  h3: { fontFamily: fonts.display, color: colors.white, fontSize: 20, lineHeight: 24, letterSpacing: ls(20, -0.01) },
  statement: { fontFamily: fonts.display, color: colors.pearl, fontSize: 21, lineHeight: 29 },
  bodyLg: { fontFamily: fonts.text, color: colors.pearl, fontSize: 16, lineHeight: 26, letterSpacing: ls(16, 0.005) },
  body: { fontFamily: fonts.text, color: colors.pearl, fontSize: 16, lineHeight: 26, letterSpacing: ls(16, 0.01) },
  lede: { fontFamily: fonts.text, color: colors.pearl, fontSize: 16, lineHeight: 26 },
  caption: { fontFamily: fonts.text, color: colors.ash, fontSize: 14, lineHeight: 21, letterSpacing: ls(14, 0.015) },
  meta: { fontFamily: fonts.text, color: colors.ash, fontSize: 13, lineHeight: 18, letterSpacing: ls(13, 0.02) },
  note: { fontFamily: fonts.text, color: colors.ash, fontSize: 15, lineHeight: 25 },
  /* Bengali leads by weight, never by tracking; line-height 1.5 for the matra */
  bn: { fontFamily: fonts.bengaliStrong, color: colors.ash, letterSpacing: 0 },
  cardTitle: { fontFamily: fonts.display, color: colors.white, fontSize: 22, lineHeight: 26, letterSpacing: ls(22, -0.01) },
  cardSub: { fontFamily: fonts.text, color: colors.ash, fontSize: 13, letterSpacing: ls(13, 0.02), marginTop: 2 },
  cardDesc: { fontFamily: fonts.text, color: colors.pearl, fontSize: 15, lineHeight: 23 },
} satisfies Record<string, TextStyle>

/* elevation — cold shadows, never grey (--mk-shadow-card / -panel) */
export const shadow = {
  card: { shadowColor: '#000', shadowOpacity: 0.85, shadowRadius: 20, shadowOffset: { width: 0, height: 18 }, elevation: 10 },
  panel: { shadowColor: '#000', shadowOpacity: 0.9, shadowRadius: 32, shadowOffset: { width: 0, height: 28 }, elevation: 16 },
  float: { shadowColor: '#000', shadowOpacity: 0.32, shadowRadius: 10, shadowOffset: { width: 0, height: 2 }, elevation: 6 },
} satisfies Record<string, ViewStyle>

/* the tab bar's height above the safe area: 4px padding + 56px items */
export const TABBAR_HEIGHT = 60
