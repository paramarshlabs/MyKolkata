import { useLocalSearchParams, useRouter } from 'expo-router'
import { useRef, type ComponentRef } from 'react'
import { ScrollView, View } from 'react-native'
import { Btn, Empty } from '../../../../components/kit/controls'
import { ArchetypeGrid } from '../../../../components/personality/ArchetypeGrid'
import { ArchetypeHero } from '../../../../components/personality/ArchetypeHero'
import { PeopleBand, StoryBand } from '../../../../components/personality/Bands'
import { Band, Note, Says, SectionHead, TextBtn } from '../../../../components/personality/bits'
import { ArchetypeGlimpse } from '../../../../components/personality/Glimpse'
import { OpenPage, useOpenInsets } from '../../../../components/personality/OpenPage'
import { Recommendations } from '../../../../components/personality/Recommendations'
import { heroSceneFor } from '../../../../components/personality/scenes'
import { isArchetypeId } from '../../../../lib/personality/config'
import { CONTENT, PALETTES, aName } from '../../../../lib/personality/content'

/* One archetype, shareable without the quiz: the twin of /experience/archetypes/[id]. */
export default function Archetype() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const pad = useOpenInsets()
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const planY = useRef(0)

  if (!isArchetypeId(id)) {
    return (
      <OpenPage contentContainerStyle={{ paddingTop: pad.top + 32 }}>
        <Empty title="That isn’t one of the nine." action={<Btn label="See all nine" kind="secondary" onPress={() => router.replace('/experience/archetypes')} />} />
      </OpenPage>
    )
  }
  const content = CONTENT[id]
  const palette = PALETTES[id]

  return (
    <OpenPage ref={scroll}>
      <ArchetypeHero id={id} photo={heroSceneFor(id)}>
        <Btn label="Take the quiz" arrow onPress={() => router.push('/experience/personality')} />
        <TextBtn label="All nine" color={palette.text} onPress={() => router.push('/experience/archetypes')} />
      </ArchetypeHero>

      <ArchetypeGlimpse id={id} onPlan={() => scroll.current?.scrollTo({ y: planY.current - pad.top, animated: true })} />

      <StoryBand id={id} voice="they" />

      <PeopleBand id={id} voice="they" />

      <Band>
        <SectionHead title="What they'd say" />
        <Says lines={content.says.slice(0, 4)} />
        <Note style={{ marginTop: 40 }}>{content.proud}</Note>
      </Band>

      <View onLayout={(e) => { planY.current = e.nativeEvent.layout.y }}>
        <Band kind="closing">
          <SectionHead title={`The ${content.name}'s Pujo`} lede={`Three routes, eight pandals and the plates to go with them, picked for ${aName(id)}.`} />
          <Recommendations id={id} voice="they" />
        </Band>
      </View>

      <Band>
        <SectionHead title="The nine" lede="Which one leads for you?" />
        <ArchetypeGrid highlight={id} />
        <View style={{ marginTop: 32 }}>
          <Btn label="Take the quiz" kind="secondary" onPress={() => router.push('/experience/personality')} />
        </View>
      </Band>
    </OpenPage>
  )
}
