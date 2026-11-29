import { Image } from 'expo-image'
import type { ReactNode } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { colors } from '../lib/theme'

export function Screen({ children }: { children: ReactNode }) {
  return <View style={s.screen}>{children}</View>
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={s.title}>{children}</Text>
}

export function Loading() {
  return (
    <View style={s.center}>
      <ActivityIndicator color={colors.taxi} />
    </View>
  )
}

export function Failure({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={s.center}>
      <Text style={s.muted}>{message}</Text>
      {onRetry ? <Button label="Try again" onPress={onRetry} /> : null}
    </View>
  )
}

export function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} style={({ pressed }) => [s.button, (pressed || disabled) && { opacity: 0.7 }]}>
      <Text style={s.buttonText}>{label}</Text>
    </Pressable>
  )
}

export function Card({ image, title, subtitle, meta, onPress }: { image?: string | null; title: string; subtitle?: string | null; meta?: string | null; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={s.card}>
      {image ? <Image source={{ uri: image }} style={s.cardImage} contentFit="cover" transition={150} /> : <View style={[s.cardImage, { backgroundColor: colors.bordeaux }]} />}
      <View style={s.cardBody}>
        <Text style={s.cardTitle} numberOfLines={2}>{title}</Text>
        {subtitle ? <Text style={s.muted} numberOfLines={2}>{subtitle}</Text> : null}
        {meta ? <Text style={s.meta}>{meta}</Text> : null}
      </View>
    </Pressable>
  )
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.obsidian },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { color: colors.pop, fontSize: 26, fontWeight: '700', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  muted: { color: colors.ash, fontSize: 14 },
  meta: { color: colors.taxi, fontSize: 13, marginTop: 4 },
  button: { backgroundColor: colors.crimson, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 999 },
  buttonText: { color: colors.pop, fontWeight: '600', fontSize: 15 },
  card: { backgroundColor: colors.slate, borderRadius: 16, overflow: 'hidden', marginHorizontal: 16, marginBottom: 12 },
  cardImage: { width: '100%', height: 150 },
  cardBody: { padding: 12, gap: 2 },
  cardTitle: { color: colors.pop, fontSize: 17, fontWeight: '600' },
})
