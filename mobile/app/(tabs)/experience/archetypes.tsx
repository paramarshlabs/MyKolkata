import { useRouter } from 'expo-router'
import { View } from 'react-native'
import { Btn } from '../../../components/kit/controls'
import { T } from '../../../components/kit/T'
import { ArchetypeGrid } from '../../../components/personality/ArchetypeGrid'
import { SectionHead } from '../../../components/personality/bits'
import { OpenPage, useOpenInsets } from '../../../components/personality/OpenPage'
import { edge } from '../../../lib/theme'

/* The nine, as on /experience/archetypes: each one a card into its page. */
export default function Archetypes() {
  const router = useRouter()
  const pad = useOpenInsets()
  return (
    <OpenPage contentContainerStyle={{ paddingTop: pad.top + 32, paddingHorizontal: edge }}>
      <SectionHead
        level={1}
        title="The nine"
        lede="Nine ways to do Pujo in this city: when you go out, where you go, who you go with, and what makes you stop. Everyone is a little of all nine. Which one leads?"
      />
      <ArchetypeGrid />
      <View style={{ marginTop: 32 }}>
        <Btn label="Take the quiz" arrow onPress={() => router.push('/experience/personality')} />
      </View>
      <T variant="caption" style={{ marginTop: 24 }}>A playful Pujo identity built from your answers. Not a psychological test.</T>
    </OpenPage>
  )
}
