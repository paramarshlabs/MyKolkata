import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useState } from 'react'
import { Linking, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { T } from '../kit/T'
import { colors, fonts } from '../../lib/theme'
import { KaashPhoolScene } from './Kaash'
import { MAHALAYA, formatPujoDateLong } from './lib'

/*
 * The homecoming: the kaash field, Ma's eyes, and the clock to Mahalaya
 * (the web's CountdownScene, .mk-count-* in brand.css at phone width). No
 * crimson anywhere in this band (design.md §9.7). It fills the first screen,
 * as 100svh does on the web.
 */

type Left = { d: number; h: number; m: number; s: number; done: boolean }

function useCountdown(iso: string) {
  const [left, setLeft] = useState<Left | null>(null)
  useEffect(() => {
    const target = new Date(iso).getTime()
    let timer: ReturnType<typeof setInterval> | undefined
    const tick = () => {
      const ms = target - Date.now()
      if (ms <= 0) {
        setLeft({ d: 0, h: 0, m: 0, s: 0, done: true })
        /* nothing left to count */
        if (timer) clearInterval(timer)
        return
      }
      setLeft({ d: Math.floor(ms / 86400000), h: Math.floor(ms / 3600000) % 24, m: Math.floor(ms / 60000) % 60, s: Math.floor(ms / 1000) % 60, done: false })
    }
    tick()
    timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [iso])
  return left
}

/* The web plays Mahalaya from a hidden YouTube embed; the app has no audio
   player, so the same button opens the recording in YouTube. */
const MAHALAYA_URL = 'https://www.youtube.com/watch?v=YQFNRoi7rEc'

function MahalayaButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Play Mahalaya"
      onPress={() => Linking.openURL(MAHALAYA_URL).catch(() => {})}
      style={({ pressed }) => [s.sound, pressed && { borderColor: 'rgba(242,241,237,0.5)', backgroundColor: 'rgba(13,16,18,0.86)' }]}
    >
      <Svg viewBox="0 0 24 24" width={16} height={16} style={{ marginLeft: 2 }}>
        <Path d="M8 4.8c0-1.2 1.3-1.9 2.3-1.3l10.2 6.2c1 .6 1 2 0 2.6l-10.2 6.2c-1 .6-2.3-.1-2.3-1.3Z" fill={colors.pearl} />
      </Svg>
    </Pressable>
  )
}

export function CountdownScene() {
  const { width, height } = useWindowDimensions()
  const left = useCountdown(MAHALAYA)
  const pad = (n: number) => String(n).padStart(2, '0')
  const units: [string, string][] = left
    ? [[String(left.d), 'days'], [pad(left.h), 'hours'], [pad(left.m), 'minutes'], [pad(left.s), 'seconds']]
    : [['--', 'days'], ['--', 'hours'], ['--', 'minutes'], ['--', 'seconds']]

  return (
    <View style={{ width, height, overflow: 'hidden', backgroundColor: colors.obsidian }}>
      <KaashPhoolScene width={width} height={height} />
      {/* .mk-count-scrim: dark from the lower left, where the words sit */}
      <LinearGradient
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0.37 }}
        end={{ x: 1, y: 0.63 }}
        colors={['rgba(10,13,14,0.78)', 'rgba(10,13,14,0.4)', 'rgba(10,13,14,0.12)', 'rgba(10,13,14,0)']}
        locations={[0, 0.26, 0.46, 0.62]}
      />
      <LinearGradient
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 1 }}
        end={{ x: 0, y: 0 }}
        colors={['rgba(10,13,14,0.42)', 'rgba(10,13,14,0.12)', 'rgba(10,13,14,0)']}
        locations={[0, 0.22, 0.4]}
      />
      <View style={s.copy}>
        <T bn noBn size={15} color={colors.blush} style={{ fontFamily: fonts.bengali, marginBottom: 8 }}>পুজোয় বাড়ি ফিরছ তো?</T>
        <T style={s.home}>Welcome home.</T>
        <View style={s.clock} accessibilityRole="timer">
          {units.map(([v, label]) => (
            <View key={label} style={{ gap: 6 }}>
              <T noBn style={s.num}>{v}</T>
              <T style={s.unit}>{label}</T>
            </View>
          ))}
        </View>
        <T style={s.sub}>
          {left?.done
            ? 'Mahalaya has come. The city is ready.'
            : `till Mahalaya, ${formatPujoDateLong(MAHALAYA)}. The city has already started getting ready.`}
        </T>
      </View>
      <View style={s.soundtrack}>
        <MahalayaButton />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  copy: { position: 'absolute', left: 0, bottom: 0, padding: 24, maxWidth: '94%' },
  home: { fontFamily: fonts.display, fontSize: 32, lineHeight: 33, letterSpacing: -1.12, color: colors.pearl, marginBottom: 24 },
  clock: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  num: {
    fontFamily: fonts.display, fontSize: 40, lineHeight: 40, letterSpacing: -2, color: colors.white,
    fontVariant: ['tabular-nums'], textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 14 }, textShadowRadius: 34,
  },
  unit: { fontFamily: fonts.text, fontSize: 11, lineHeight: 14, letterSpacing: 1.54, color: colors.taxi },
  sub: { maxWidth: 360, fontFamily: fonts.text, fontSize: 13, lineHeight: 21, color: colors.ash, marginTop: 16 },
  soundtrack: { position: 'absolute', right: 16, bottom: 16, zIndex: 4 },
  sound: {
    width: 44, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(242,241,237,0.24)', backgroundColor: 'rgba(13,16,18,0.72)',
    shadowColor: '#0d1012', shadowOpacity: 0.34, shadowRadius: 15, shadowOffset: { width: 0, height: 12 }, elevation: 8,
  },
})
