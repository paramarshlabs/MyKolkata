import { useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react'
import type { ScrollView } from 'react-native'
import { AlponaLoader } from '../../../components/kit/brand'
import { UnderAge } from '../../../components/date/Landing'
import { Onboarding } from '../../../components/date/Onboarding'
import { failure } from '../../../components/date/shared'
import { Center, DatePage, DBtn, EmptyCard } from '../../../components/date/ui'
import { ashtami, type OwnProfile } from '../../../lib/ashtami'

/*
 * The five steps of Find your Ashtami date, one at a time, each saved as it's
 * done (frontend/components/ashtami-date/Onboarding.tsx). ?only=<step> edits
 * one step from "you" on the deck, and a save goes back there.
 */
export default function OnboardingScreen() {
  const router = useRouter()
  const { only: onlyParam } = useLocalSearchParams<{ only?: string }>()
  const only = onlyParam && /^[2-5]$/.test(onlyParam) ? Number(onlyParam) : undefined
  const [profile, setProfile] = useState<OwnProfile | null | undefined>(undefined)
  const [problem, setProblem] = useState<string | null>(null)
  const [underAge, setUnderAge] = useState(false)
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)

  const load = useCallback(async () => {
    setProblem(null)
    setProfile(undefined)
    try {
      setProfile((await ashtami.me()).profile)
    } catch (e) {
      setProblem(failure(e).message)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const top = useCallback(() => scroll.current?.scrollTo({ y: 0, animated: false }), [])

  return (
    <DatePage ref={scroll}>
      {underAge ? <UnderAge /> : problem ? (
        <Center>
          <EmptyCard title="ashtami date didn't open." body={problem}>
            <DBtn label="try again" kind="secondary" onPress={() => void load()} />
          </EmptyCard>
        </Center>
      ) : profile === undefined ? (
        <Center><AlponaLoader label="opening ashtami date" /></Center>
      ) : (
        <Onboarding
          profile={profile}
          only={only}
          onProfile={setProfile}
          onStep={top}
          onUnderAge={() => { setUnderAge(true); top() }}
          onCancel={() => router.back()}
          onFinish={() => (only && router.canGoBack() ? router.back() : router.replace('/date/deck'))}
        />
      )}
    </DatePage>
  )
}
