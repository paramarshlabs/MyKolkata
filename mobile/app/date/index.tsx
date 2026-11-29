import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button, Failure, Loading, Screen, Title } from '../../components/ui'
import { ashtami, type OwnProfile } from '../../lib/ashtami'
import { colors } from '../../lib/theme'

/*
 * Find your Ashtami date, natively: the landing and the way in. Your own
 * profile decides what you see — the 18+ gate and onboarding, or the deck
 * and your matches. Twin of frontend/components/ashtami-date/Landing.tsx
 * with the swipe page's entry points.
 */
export default function DateHome() {
  const router = useRouter()
  const [profile, setProfile] = useState<OwnProfile | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const { profile } = await ashtami.me()
      setProfile(profile)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
      setProfile(undefined)
    }
  }, [])

  useFocusEffect(useCallback(() => { void load() }, [load]))

  const remove = () => {
    Alert.alert(
      'Delete your Ashtami date profile?',
      'Your card, photos, matches and chats go, for good.',
      [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Delete everything',
          style: 'destructive',
          onPress: async () => {
            try {
              await ashtami.deleteProfile()
              setProfile(null)
            } catch (e) {
              setError(e instanceof Error ? e.message : 'That didn’t delete. Try again.')
            }
          },
        },
      ],
    )
  }

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>Find your Ashtami date</Title>
        {profile === undefined && !error ? <Loading /> : error ? <Failure message={error} onRetry={load} /> : (
          <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
            {!profile ? (
              <>
                <Text style={styles.lede}>Someone to go pandal-hopping with on Ashtami.</Text>
                <Text style={styles.muted}>18 and over. Opt-in. Your card shows a first name, an age, a coarse area, one line about you and your photos — never your date of birth, your handle or where exactly you are.</Text>
                <Text style={styles.muted}>The season opens with Saptami and closes when Dashami ends; a week later the season’s data is deleted.</Text>
                <Button label="I’m 18 or over — begin" onPress={() => router.push('/date/onboarding')} />
              </>
            ) : !profile.complete ? (
              <>
                <Text style={styles.lede}>Your card isn’t finished yet.</Text>
                <Text style={styles.muted}>You’re on step {Math.min(profile.step, 5)} of 5. It takes a minute: who you are, a photo or two, your night and one line.</Text>
                <Button label="Carry on" onPress={() => router.push('/date/onboarding')} />
              </>
            ) : (
              <>
                <Text style={styles.lede}>Namaskar, {profile.firstName}.</Text>
                {profile.hidden ? <Text style={styles.warn}>Your card is hidden while reports are looked at.</Text> : null}
                <View style={styles.actions}>
                  <Button label="See who’s out there" onPress={() => router.push('/date/deck')} />
                  <Pressable style={styles.action} onPress={() => router.push('/date/matches')}><Text style={styles.actionText}>Your matches</Text></Pressable>
                  <Pressable style={styles.action} onPress={() => router.push('/date/onboarding?edit=1')}><Text style={styles.actionText}>Edit your card</Text></Pressable>
                </View>
                <Text style={styles.muted}>Chats delete themselves 24 hours after each message. A match that nobody writes to is gone in a day.</Text>
                <Pressable onPress={remove}><Text style={[styles.muted, { color: colors.crimson }]}>Delete your profile and everything on it</Text></Pressable>
              </>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  lede: { color: colors.pop, fontSize: 20, fontWeight: '700', lineHeight: 28 },
  muted: { color: colors.ash, fontSize: 14, lineHeight: 20 },
  warn: { color: colors.taxi, fontSize: 14 },
  actions: { gap: 10 },
  action: { backgroundColor: colors.slate, borderRadius: 14, padding: 16 },
  actionText: { color: colors.pearl, fontSize: 16, fontWeight: '600' },
})
