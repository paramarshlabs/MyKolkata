import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Sprig } from '../kit/brand'
import { T } from '../kit/T'
import { colors } from '../../lib/theme'

/*
 * The two heads on /home. SectionHead is the web's brand/SectionHead (sprig +
 * .mk-h1 + .mk-lede) for the page's chapters — the news, the market. The kit's
 * BandHead sets a size larger (.mk-display), so this one is kept here.
 */
export function SectionHead({ title, lede }: { title: string; lede?: string }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Sprig size={38} />
        <T variant="h1" accessibilityRole="header" style={{ flex: 1, lineHeight: 31.5 }}>{title}</T>
      </View>
      {lede ? <T style={{ marginTop: 24, fontSize: 16, lineHeight: 26.4, color: colors.pearl }}>{lede}</T> : null}
    </View>
  )
}

/* LiveHead: a live section's title a size down (.mk-h2) and one line saying
   where the data comes from. No sprig: six of them down the page is wallpaper. */
export function LiveHead({ title, source, action }: { title: string; source: string; action?: ReactNode }) {
  return (
    <View style={{ marginBottom: 32, gap: 12 }}>
      <View>
        <T variant="h2" accessibilityRole="header" style={{ lineHeight: 27.5 }}>{title}</T>
        <T variant="caption" style={{ marginTop: 12 }}>{source}</T>
      </View>
      {action}
    </View>
  )
}
