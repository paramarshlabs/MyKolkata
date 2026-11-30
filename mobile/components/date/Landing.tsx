import { useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { colors } from '../../lib/theme'
import { T } from '../kit/T'
import { Sticker } from './marks'
import { ASHTAMI_ISO, useCountdown } from './shared'
import { DBtn, disp, SIDE, text } from './ui'

const pad = (n: number) => String(n).padStart(2, '0')

/* One promise and one button, over the clock to Ashtami (frontend/components/ashtami-date/Landing.tsx). */
export function Landing({ onStart }: { onStart: () => void }) {
  const left = useCountdown(ASHTAMI_ISO)
  const units: [string, string][] = left
    ? [[String(left.d), 'days'], [pad(left.h), 'hrs'], [pad(left.m), 'min'], [pad(left.s), 'sec']]
    : [['--', 'days'], ['--', 'hrs'], ['--', 'min'], ['--', 'sec']]

  return (
    <View style={l.landing}>
      <Sticker tone="taxi" tilt={11} size={78} style={l.sticker}>
        <T noBn style={[disp(24, 1, -0.03, colors.obsidian), { textAlign: 'center' }]}>18+</T>
      </Sticker>

      <View style={l.clock} accessibilityRole="timer" accessibilityLabel={left ? `${left.d} days to Ashtami` : 'counting down to Ashtami'}>
        {units.map(([value, label]) => (
          <View key={label} style={{ gap: 4 }}>
            <T noBn style={[disp(39, 0.86, -0.05), { fontVariant: ['tabular-nums'], paddingTop: 4 }]}>{value}</T>
            <T style={text(11, colors.taxi, 1.2, 0.14)}>{label}</T>
          </View>
        ))}
      </View>
      <View style={l.till}>
        <T style={text(15, colors.ash, 1.3)}>{left?.done ? 'it’s' : 'till'}</T>
        <T bn noBn style={l.bn}>অষ্টমী</T>
      </View>

      <T accessibilityRole="header" style={[disp(54.6, 0.9, -0.055), { marginTop: 8 }]}>ashtami is coming.</T>
      <T style={[disp(54.6, 0.9, -0.055, colors.blush), { marginTop: 6 }]}>who are you queueing with?</T>

      <DBtn label="find my ashtami date" arrow onPress={onStart} minHeight={56} size={18} style={{ marginTop: 28, paddingVertical: 16, paddingHorizontal: 30 }} />
      <T style={[text(14, colors.ash, 1.45), { marginTop: 16 }]}>no bio. just what you&apos;d eat first. a minute, 18 and over.</T>
    </View>
  )
}

/* Under 18: a kind dead-end. Nothing was saved, and there's no way back in from here. */
export function UnderAge() {
  const router = useRouter()
  return (
    <View style={l.landing}>
      <T accessibilityRole="header" style={[disp(45, 0.94, -0.05), { marginTop: 12 }]}>not this pujo.</T>
      <T style={[text(16, colors.ash, 1.55), { marginTop: 12 }]}>ashtami date is for 18 and over. nothing you typed has been saved.</T>
      <T style={[text(14.5, colors.ash, 1.55), { marginTop: 24 }]}>the pujo is still all yours. find out what kind of pujo you are, and send it to your friends.</T>
      <View style={l.actions}>
        <DBtn label="take the pujo personality quiz" arrow minHeight={52} onPress={() => router.replace('/experience/personality')} />
        <DBtn label="all experiences" kind="quiet" onPress={() => router.replace('/experiences')} />
      </View>
    </View>
  )
}

const l = StyleSheet.create({
  landing: { paddingTop: 16, paddingHorizontal: SIDE, alignItems: 'flex-start' },
  sticker: { position: 'absolute', top: 0, right: SIDE },
  clock: { flexDirection: 'row', gap: 15.6, marginTop: 16 },
  till: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 12 },
  /* Noto Sans Bengali at its heaviest cut, the web's wght 800 */
  bn: { fontSize: 78, lineHeight: 98, color: colors.blush },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 24, rowGap: 12, marginTop: 24 },
})
