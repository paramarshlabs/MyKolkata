import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { useEffect, useMemo, useRef } from 'react'
import { Animated, Easing, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Btn } from '../kit/controls'
import { T } from '../kit/T'
import { NAV_HEIGHT } from '../shell/FloatingTop'
import { colors, edge, fonts } from '../../lib/theme'
import { skyReport } from './sky'

/* the bus at sunset by day; after dark the web crops the same photograph further left */
const HERO = require('../../assets/home/hero-bg.jpg')
const POSITION = { day: { left: '50%', top: '64%' }, night: { left: '10%', top: '64%' } } as const

/*
 * .mk-banner on /home: the photograph edge to edge under the floating mark,
 * the scrim (dark left and bottom, never an even darkening), and the copy
 * anchored bottom-left. min(760px, 125vw) tall on a phone.
 */
export function Hero({ width }: { width: number }) {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const sky = useMemo(() => skyReport(new Date()), [])
  /* the web's 12s slow zoom (mk-slowzoom), once */
  const zoom = useRef(new Animated.Value(1)).current
  useEffect(() => {
    Animated.timing(zoom, { toValue: 1.06, duration: 12000, easing: Easing.bezier(0.65, 0, 0.35, 1), useNativeDriver: true }).start()
  }, [zoom])

  return (
    <View style={[s.banner, { minHeight: Math.min(760, width * 1.25) }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: zoom }] }]}>
        <Image
          source={HERO}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition={POSITION[sky.mood]}
          accessibilityLabel={sky.mood === 'night'
            ? 'A yellow taxi on a rain-wet street at night, with Howrah Bridge lit up across the river'
            : 'A yellow bus passing under the steel spans of the Howrah Bridge at sunset'}
        />
      </Animated.View>
      {/* .mk-banner-scrim: the monsoon tint, the bottom-up fade, the left-hand fade */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(19,42,46,0.26)' }]} pointerEvents="none" />
      <LinearGradient
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        colors={['rgba(38,10,14,0)', 'rgba(38,10,14,0.28)', 'rgba(10,13,14,0.94)']}
        locations={[0.44, 0.68, 1]}
      />
      <LinearGradient
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        colors={['rgba(10,13,14,0.93)', 'rgba(10,13,14,0.54)', 'rgba(10,13,14,0)']}
        locations={[0, 0.46, 0.78]}
      />
      <View style={[s.content, { paddingTop: insets.top + NAV_HEIGHT + 48 }]}>
        <T variant="display" accessibilityRole="header" style={s.title}>The city, this week.</T>
        <T bn noBn size={15} color={colors.blush} style={s.bn}>চলো, একটু ঘুরে আসি।</T>
        <T style={s.lede}>What the paras are talking about, what is for sale down the lane, and every place worth the walk.</T>
        <Btn label="Explore the city" arrow onPress={() => router.navigate('/places')} style={{ marginTop: 32 }} />
        <T style={s.sky}>{sky.sentence}</T>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  banner: { position: 'relative', overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: colors.ink },
  content: { paddingHorizontal: edge, paddingBottom: 40 },
  title: { lineHeight: 36 },
  bn: { marginTop: 12, fontFamily: fonts.bengaliStrong },
  lede: { marginTop: 16, fontSize: 16, lineHeight: 25.6, color: colors.pearl },
  sky: {
    marginTop: 24, fontSize: 14, lineHeight: 21.7, letterSpacing: 0.14, color: 'rgba(242,241,237,0.82)',
    textShadowColor: 'rgba(10,13,14,0.85)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 14,
  },
})
