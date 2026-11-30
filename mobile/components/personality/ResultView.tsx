import { useRouter } from 'expo-router'
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useAuth } from '../../lib/auth'
import { ARCHETYPE_IDS, PREFERENCE_FLOW } from '../../lib/personality/config'
import { CONTENT, PALETTES, aName } from '../../lib/personality/content'
import { shareCardFrom, type Feedback, type FeedbackValue, type Saved } from '../../lib/personality/store'
import type { ShareCard } from '../../lib/personality/token'
import type { ArchetypeId, PujoResult } from '../../lib/personality/types'
import { supabase } from '../../lib/supabase'
import { colors, edge, fonts } from '../../lib/theme'
import { Btn, Chip } from '../kit/controls'
import { T } from '../kit/T'
import { ArchetypeHero } from './ArchetypeHero'
import { PeopleBand, StoryBand } from './Bands'
import { Band, Note, Says, SectionHead, TextBtn } from './bits'
import { Compare } from './Compare'
import { DnaChart } from './DnaChart'
import { ResultGlimpse } from './Glimpse'
import { OpenPage, useOpenInsets } from './OpenPage'
import { Recommendations } from './Recommendations'
import { heroSceneFor } from './scenes'
import { ShareSheet, type ShareMode } from './ShareSheet'

/*
 * The result: the hero, the glimpse, the story, the DNA, the people, what
 * you'd say, tuning, the plan, invites and keeping it. The twin of
 * frontend/components/pujo-personality/ResultView.tsx at phone width.
 */

/* the only preferences the launch uses: the card's status, the plates' diet, and age */
const TUNE = PREFERENCE_FLOW.filter((q) => ['pref_status', 'pref_diet', 'pref_age'].includes(q.id))
const FEEDBACK: [FeedbackValue, string][] = [['yes', 'That’s literally me'], ['mostly', 'Mostly'], ['no', 'Not me']]

type Props = {
  saved: Saved
  result: PujoResult
  fresh: boolean
  friend: ShareCard | null
  onPrefs: (key: string, value: string) => void
  onFeedback: (feedback: Feedback) => void
  onRetake: () => void
  onDelete: () => void
}

export function ResultView({ saved, result, fresh, friend, onPrefs, onFeedback, onRetake, onDelete }: Props) {
  const id = result.primary
  const card = useMemo(() => shareCardFrom(result, saved), [result, saved])
  const age = saved.prefs.pref_age ?? null
  const minor = age === 'under_18'
  const [sheet, setSheet] = useState<ShareMode | null>(null)
  const pad = useOpenInsets()
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const storyY = useRef(0)
  const planY = useRef(0)
  const to = (y: number) => scroll.current?.scrollTo({ y: Math.max(0, y - pad.top), animated: true })

  return (
    <OpenPage ref={scroll}>
      <ArchetypeHero
        id={id}
        photo={heroSceneFor(id)}
        result
        reveal={fresh}
        voice="you"
        card={{ secondary: result.secondary, status: card.status, badges: card.badges, pure: result.pure, close: result.band === 'close' }}
      >
        <Btn label="Share my Pujo" arrow onPress={() => setSheet('card')} />
        <TextBtn label="Read your story" color={PALETTES[id].text} onPress={() => to(storyY.current)} />
      </ArchetypeHero>

      <ResultGlimpse result={result} saved={saved} onPlan={() => to(planY.current)} />

      {friend && !minor ? (
        <Band>
          <SectionHead title="You and your friend" />
          <View style={{ marginTop: 40 }}><Compare you={card} them={friend} /></View>
        </Band>
      ) : null}

      <View onLayout={(e) => { storyY.current = e.nativeEvent.layout.y }}>
        <StoryBand id={id} voice="you" />
      </View>

      <Band style={{ backgroundColor: colors.obsidian }}>
        <SectionHead title="Your Pujo DNA" lede="Fourteen petals, one for each part of your Pujo, drawn against how most people answer." />
        <View style={{ marginTop: 28 }}><DnaChart vector={result.vector} /></View>
      </Band>

      <PeopleBand id={id} voice="you" />

      <Band>
        <SectionHead title="What you'd say" />
        <Says lines={CONTENT[id].says.slice(0, 3)} />
        <FeedbackBlock primary={id} feedback={saved.feedback} onFeedback={onFeedback} />
      </Band>

      <Band style={{ paddingTop: 0 }}>
        <SectionHead title="Tune your Pujo" lede="All optional. It stays on your phone." />
        <View style={{ marginTop: 32, gap: 24 }}>
          {TUNE.map((q) => (
            <View key={q.id}>
              <T style={s.label}>{q.prompt.replace(/:$/, '')}</T>
              <View style={s.chips}>
                {q.options.map((o) => <Chip key={o.id} label={o.text} active={saved.prefs[q.id] === o.id} onPress={() => onPrefs(q.id, o.id)} />)}
              </View>
            </View>
          ))}
        </View>
        {minor ? <Note style={{ marginTop: 24 }}>Here's your Pujo. Save the card to your phone. When you're 18, you can keep it here too.</Note> : null}
      </Band>

      <View onLayout={(e) => { planY.current = e.nativeEvent.layout.y }}>
        <Band kind="closing">
          <SectionHead title="Your Pujo" lede={`Three routes, eight pandals and the plates to go with them, picked for ${aName(id)}.`} />
          <Recommendations id={id} diet={saved.prefs.pref_diet} showPlaylist={false} />
        </Band>
      </View>

      <Band style={{ paddingBottom: 56 }}>
        <SectionHead title="Bring someone" />
        <View style={{ marginTop: 32, gap: 10 }}>
          <Invite title="Share your card" line="For your Story, or the family group." onPress={() => setSheet('card')} />
          {!minor ? (
            <>
              <Invite title="Compare with a friend" line="See how your Pujos fit." onPress={() => setSheet('compare')} />
              <Invite title="Guess my Pujo" line="Make a friend guess. They'll be wrong." onPress={() => setSheet('guess')} />
            </>
          ) : null}
        </View>
      </Band>

      <View style={{ paddingHorizontal: edge, paddingBottom: 48 }}>
        <View style={s.keepCopy}>
          <T style={s.keepTitle}>Your answers, your phone</T>
          <T style={s.keepText}>
            {`Your answers are kept on this phone. Nothing about your Pujo is stored on our side unless you keep it on your account.${minor ? ' Under 18, it is kept only until you close the app.' : ''}`}
          </T>
        </View>
        <View style={{ marginTop: 24, gap: 24, alignItems: 'flex-start' }}>
          <KeepIt saved={saved} minor={minor} />
          <View style={s.keepActions}>
            <Btn label="Take it again" kind="secondary" onPress={onRetake} />
            <DeleteButton onDelete={onDelete} />
          </View>
        </View>
      </View>

      {sheet ? <ShareSheet mode={sheet} card={card} age={age} onAge={(band) => onPrefs('pref_age', band)} onClose={() => setSheet(null)} /> : null}
    </OpenPage>
  )
}

function Invite({ title, line, onPress }: { title: string; line: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.invite, pressed && { borderColor: 'rgba(242,241,237,0.38)', backgroundColor: colors.slate }]}>
      {({ pressed }) => (
        <>
          <T noBn style={[s.inviteArrow, pressed && { color: colors.taxi, transform: [{ translateX: 4 }] }]}>→</T>
          <T style={s.inviteTitle}>{title}</T>
          <T style={[s.inviteLine, pressed && { color: colors.pearl }]}>{line}</T>
        </>
      )}
    </Pressable>
  )
}

/* ---------------------------------------------------------- That's me? -- */

function FeedbackBlock({ primary, feedback, onFeedback }: { primary: ArchetypeId; feedback?: Feedback; onFeedback: (f: Feedback) => void }) {
  const [picking, setPicking] = useState(feedback?.value === 'no' && !feedback.pick)
  return (
    <View style={s.feedback}>
      <T variant="h3">That's me?</T>
      <View style={[s.chips, { marginTop: 16 }]}>
        {FEEDBACK.map(([value, label]) => (
          <Chip key={value} label={label} active={feedback?.value === value} onPress={() => { onFeedback({ value }); setPicking(value === 'no') }} />
        ))}
      </View>
      {picking ? (
        <View style={{ marginTop: 20 }}>
          <T variant="caption">I'm more of a…</T>
          <View style={[s.chips, { marginTop: 12 }]}>
            {ARCHETYPE_IDS.filter((a) => a !== primary).map((a) => (
              <Chip key={a} label={CONTENT[a].name} active={feedback?.pick === a} onPress={() => { onFeedback({ value: 'no', pick: a }); setPicking(false) }} />
            ))}
          </View>
        </View>
      ) : null}
      {feedback && !picking ? <T variant="caption" style={{ marginTop: 16 }}>Thank you. It helps us tune the nine.</T> : null}
    </View>
  )
}

/* ------------------------------------------------------------ keep it -- */

type KeepState = 'unknown' | 'none' | 'kept' | 'saving' | 'failed'

function KeepIt({ saved, minor }: { saved: Saved; minor: boolean }) {
  const { session, loading } = useAuth()
  const router = useRouter()
  const [state, setState] = useState<KeepState>('unknown')
  const answersKey = JSON.stringify(saved.answers)

  useEffect(() => {
    if (!session || minor) return
    let active = true
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return
      const kept = data.user?.user_metadata?.pujo
      setState(kept && JSON.stringify(kept.answers) === answersKey ? 'kept' : 'none')
    }).catch(() => active && setState('none'))
    return () => { active = false }
  }, [session, minor, answersKey])

  if (minor || loading) return null
  if (!session) return <Btn label="Sign in to keep it" kind="secondary" onPress={() => router.push('/login')} />

  const keep = async () => {
    setState('saving')
    const { error } = await supabase.auth.updateUser({ data: { pujo: { v: 1, answers: saved.answers, savedAt: new Date().toISOString() } } })
    setState(error ? 'failed' : 'kept')
  }
  return (
    <View>
      <Btn
        kind="secondary"
        label={state === 'kept' ? 'Kept on your account' : state === 'saving' ? 'Keeping it' : 'Keep it on your account'}
        onPress={keep}
        disabled={state === 'saving' || state === 'kept'}
      />
      {state === 'failed' ? <T variant="caption" style={{ marginTop: 8 }}>That didn't save. Try again in a moment.</T> : null}
    </View>
  )
}

function DeleteButton({ onDelete }: { onDelete: () => void }) {
  const [confirming, setConfirming] = useState(false)
  if (!confirming) return <TextBtn label="Delete my Pujo" onPress={() => setConfirming(true)} />
  return (
    <View style={s.confirm}>
      <T variant="caption">Delete it from this phone and your account?</T>
      <Btn label="Delete" kind="secondary" small onPress={onDelete} />
      <Btn label="Keep it" kind="text" small onPress={() => setConfirming(false)} />
    </View>
  )
}

const s = StyleSheet.create({
  label: { marginBottom: 8, fontSize: 14, lineHeight: 21, letterSpacing: 0.21, color: colors.ash },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  feedback: { marginTop: 64, padding: 20, borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)', borderRadius: 20, backgroundColor: colors.ink },
  invite: {
    minHeight: 118, justifyContent: 'flex-end', gap: 8, paddingTop: 32, paddingHorizontal: 20, paddingBottom: 24,
    borderWidth: 1, borderColor: 'rgba(242,241,237,0.14)', borderRadius: 12, backgroundColor: colors.ink,
  },
  inviteArrow: { position: 'absolute', top: 18, right: 24, fontFamily: fonts.display, fontSize: 22, lineHeight: 22, color: colors.ash },
  inviteTitle: { fontFamily: fonts.display, fontSize: 21, lineHeight: 25.2, color: colors.white },
  inviteLine: { fontSize: 15, lineHeight: 22.5, color: colors.ash },
  keepCopy: { paddingTop: 28, borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.2)' },
  keepTitle: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34.5, letterSpacing: -0.75, color: colors.white },
  keepText: { marginTop: 16, fontSize: 16, lineHeight: 26.4, color: colors.ash },
  keepActions: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 12, columnGap: 24, alignSelf: 'stretch',
    paddingTop: 16, borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.12)',
  },
  confirm: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 8, columnGap: 12 },
})
