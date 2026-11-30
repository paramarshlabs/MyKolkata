import { useRouter } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useAuth } from '../../lib/auth'
import { CONTENT, sentence, streakLine } from '../../lib/personality/content'
import { loadSaved, scoreAnswers, type AnswerMap } from '../../lib/personality/store'
import { colors, fonts } from '../../lib/theme'
import { Btn } from '../kit/controls'
import { T } from '../kit/T'
import { Panel } from '../community/Story'
import { Sigil } from './Sigil'

/* Your Pujo, on your profile: the result from this phone if you took the quiz
   here, or the one you kept on your account if you took it somewhere else.
   Nothing new is saved from here. Twin of frontend/app/(main)/profile/ProfilePujo.tsx. */
export function ProfilePujo() {
  const router = useRouter()
  const { session } = useAuth()
  const [local, setLocal] = useState<AnswerMap | null | undefined>(undefined)

  useEffect(() => {
    let active = true
    loadSaved().then((saved) => active && setLocal(saved?.answers ?? null))
    return () => { active = false }
  }, [])

  const kept = (session?.user.user_metadata as { pujo?: { answers?: unknown } } | undefined)?.pujo?.answers
  const account = kept && typeof kept === 'object' ? (kept as AnswerMap) : null
  const answers = local ?? account
  const source = local ? 'device' : account ? 'account' : null
  const result = useMemo(() => (answers ? scoreAnswers(answers) : null), [answers])

  /* still reading the phone */
  if (local === undefined) return null

  return (
    <View style={s.section}>
      <T variant="h2">Your Pujo</T>
      {result ? (
        <Panel style={s.card}>
          <Sigil id={result.primary} size={88} />
          <View style={{ alignSelf: 'stretch' }}>
            <T bn noBn size={28} style={s.bn}>{CONTENT[result.primary].bn}</T>
            <T noBn style={s.name}>{CONTENT[result.primary].name}</T>
            <T variant="body" noBn style={{ marginTop: 8 }}>
              {CONTENT[result.primary].tagline}
              {result.secondary ? <T variant="body" noBn color={colors.ash}>{` ${sentence(streakLine(result.secondary))}.`}</T> : null}
            </T>
            <View style={s.actions}>
              <Btn label="See your Pujo" arrow onPress={() => router.push('/experience/personality')} />
              <Btn kind="text" label={`About the ${CONTENT[result.primary].name}`} onPress={() => router.push(`/experience/archetype/${result.primary}`)} />
            </View>
            <T variant="meta" style={{ marginTop: 12 }}>
              {source === 'account'
                ? 'Kept on your account.'
                : 'On this device. To see it on your other devices, choose Keep it on your account on your result.'}
            </T>
          </View>
        </Panel>
      ) : (
        <Panel style={s.card}>
          <View>
            <T bn noBn size={28} style={s.bn}>তুমি কোন পুজো?</T>
            <T variant="body" style={{ marginTop: 8 }}>
              Thirteen questions, nine ways to do Pujo. Take the quiz and your Pujo shows up here.
            </T>
            <View style={s.actions}>
              <Btn label="Take the quiz" arrow onPress={() => router.push('/experience/personality')} />
            </View>
          </View>
        </Panel>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  section: { paddingTop: 64 },
  /* .pujoCard at phone width: a column, sigil above the words */
  card: { marginTop: 32, gap: 20, alignItems: 'flex-start' },
  bn: { fontFamily: fonts.bengaliStrong, lineHeight: 39, color: colors.blush },
  name: { fontFamily: fonts.display, fontSize: 26, lineHeight: 29, letterSpacing: -0.52, color: colors.white },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 16 },
})
