import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { View } from 'react-native'
import { AlponaLoader } from '../../../components/kit/brand'
import { T } from '../../../components/kit/T'
import { Landing } from '../../../components/date/Landing'
import { failure } from '../../../components/date/shared'
import { Center, DatePage, DBtn, EmptyCard, line, SIDE, text } from '../../../components/date/ui'
import { ashtami } from '../../../lib/ashtami'
import { colors, radius } from '../../../lib/theme'

/*
 * Find your Ashtami date: the way in. Twin of
 * frontend/app/(main)/experience/swipe/AshtamiDateClient.tsx — your own card
 * decides where you land: no card, the landing; half a card, the steps; a
 * whole one, the deck. The steps and the deck are their own screens here.
 */

type Screen = { kind: 'loading' } | { kind: 'problem'; message: string } | { kind: 'landing' }

export default function DateHome() {
  const router = useRouter()
  /* ?deleted=1: the profile sheet just deleted everything */
  const { deleted } = useLocalSearchParams<{ deleted?: string }>()
  const [view, setView] = useState<Screen>({ kind: 'loading' })

  const load = useCallback(async () => {
    setView({ kind: 'loading' })
    try {
      const { profile } = await ashtami.me()
      if (!profile) return setView({ kind: 'landing' })
      router.replace(profile.complete ? '/date/deck' : '/date/onboarding')
    } catch (e) {
      setView({ kind: 'problem', message: failure(e).message })
    }
  }, [router])

  useFocusEffect(useCallback(() => { void load() }, [load]))

  return (
    <DatePage>
      {deleted === '1' && view.kind === 'landing' ? (
        <View style={{ paddingHorizontal: SIDE, marginBottom: 12 }}>
          <View accessibilityRole="alert" style={{ paddingVertical: 12, paddingHorizontal: 16, borderRadius: radius.md, backgroundColor: colors.ink, borderWidth: 1, borderColor: line }}>
            <T style={text(15, colors.pearl, 1.45)}>your dating profile is gone, and everything with it.</T>
          </View>
        </View>
      ) : null}

      {view.kind === 'loading' ? <Center><AlponaLoader label="opening ashtami date" /></Center> : null}

      {view.kind === 'problem' ? (
        <Center>
          <EmptyCard title="ashtami date didn't open." body={view.message}>
            <DBtn label="try again" kind="secondary" onPress={() => void load()} />
          </EmptyCard>
        </Center>
      ) : null}

      {view.kind === 'landing' ? <Landing onStart={() => router.push('/date/onboarding')} /> : null}
    </DatePage>
  )
}
