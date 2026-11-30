import { useRouter } from 'expo-router'
import { View } from 'react-native'
import { BandClosing } from '../kit/Ground'
import { LaalPaar, Medallion } from '../kit/brand'
import { Btn } from '../kit/controls'
import { T } from '../kit/T'
import { colors, edge } from '../../lib/theme'

/* the saree border, then .mk-band--closing: the kolka, the line, one way in */
export function Closing() {
  const router = useRouter()
  return (
    <View>
      <LaalPaar />
      <View style={{ paddingVertical: 64, paddingHorizontal: edge }}>
        <BandClosing />
        {/* in a View, so the browser preview paints it over the absolutely placed ground */}
        <View><Medallion size={132} /></View>
        <View style={{ marginTop: 24 }} accessibilityRole="header">
          <T variant="display" style={{ lineHeight: 36 }}>SAME CITY.</T>
          <T variant="display" style={{ lineHeight: 36 }}>NEW STORIES.</T>
        </View>
        <T bn noBn size={18} color={colors.blush} style={{ marginTop: 12 }}>তোমার পাড়ার গল্পটা বলো।</T>
        <Btn label="Post a story" arrow onPress={() => router.navigate('/community')} style={{ marginTop: 32 }} />
      </View>
    </View>
  )
}
