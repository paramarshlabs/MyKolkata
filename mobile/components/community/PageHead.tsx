import type { ReactNode } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { Sprig } from '../kit/brand'
import { T } from '../kit/T'

/*
 * The web's <SectionHead level={1}>: a 46px crimson sprig beside the .mk-h1,
 * then the .mk-lede 24px below. The kit's BandHead is the level-2 band heading
 * (smaller sprig, display size), so page titles use this one.
 */
export function PageHead({ title, lede, noBn, style }: { title: string; lede?: ReactNode; noBn?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Sprig size={46} />
        <T variant="h1" noBn={noBn} style={{ flex: 1 }}>{title}</T>
      </View>
      {/* body text carries 0.01em tracking on the web (globals.css) */}
      {lede ? <T variant="lede" style={{ marginTop: 24, letterSpacing: 0.16 }}>{lede}</T> : null}
    </View>
  )
}
