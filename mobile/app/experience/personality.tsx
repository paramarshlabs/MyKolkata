import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Button, Screen, Title } from '../../components/ui'
import { API_URL } from '../../lib/env'
import { supabase } from '../../lib/supabase'
import { colors } from '../../lib/theme'
import { CORE_FLOW, DIMENSIONS, MODEL_VERSION, PREFERENCE_FLOW, QUESTION_INDEX, RAPID_FLOW } from '../../lib/personality/config'
import {
  CONTENT, PALETTES, STATUS_LABELS, aName, becauseLine, dnaWord, peopleFor, sentence, streakLine,
  BADGE_LABELS, type Status,
} from '../../lib/personality/content'
import { RECOMMENDATIONS, listenUrl, mapsUrl, type Diet } from '../../lib/personality/recommendations'
import { dnaPetals } from '../../lib/personality/scoring'
import {
  badgesFrom, clearAllStored, isMinor, loadFriend, loadProgress, loadSaved, persistSaved, quoteFor, saveFriend, saveProgress,
  scoreAnswers, shareCardFrom, statusFrom, clearProgress, type Feedback, type Progress, type Saved,
} from '../../lib/personality/store'
import { pujoSync, SYNC_COMPONENTS, type SyncComponent } from '../../lib/personality/sync'
import { decodeCard, encodeCard, type ShareCard } from '../../lib/personality/token'
import type { Question } from '../../lib/personality/types'

/*
 * The Pujo Personality, natively: thirteen questions, the rapid round, the
 * tie-breaker when it is close, the reveal, and everything after it. Scored
 * on the phone and kept there (lib/personality/store.ts), the twin of
 * frontend/components/pujo-personality/PujoPersonality.tsx. A signed-in
 * person's answers also sit on their account (user_metadata.pujo), as on web.
 */

type Phase = 'loading' | 'quiz' | 'rapid' | 'tiebreak' | 'reading' | 'result'

const READING_MS = 1950
const TUNE = PREFERENCE_FLOW.filter((q) => ['pref_status', 'pref_diet', 'pref_age'].includes(q.id))

export default function Personality() {
  const router = useRouter()
  const params = useLocalSearchParams<{ with?: string }>()
  const [phase, setPhase] = useState<Phase>('loading')
  const [progress, setProgress] = useState<Progress | null>(null)
  const [saved, setSaved] = useState<Saved | null>(null)
  const [friend, setFriend] = useState<ShareCard | null>(null)
  const progressRef = useRef<Progress | null>(null)
  const savedRef = useRef<Saved | null>(null)
  const result = useMemo(() => (saved ? scoreAnswers(saved.answers) : null), [saved])

  const commit = (next: Progress | null) => {
    progressRef.current = next
    setProgress(next)
    if (next) void saveProgress(next)
    else void clearProgress()
  }

  const keep = (next: Saved | null) => {
    savedRef.current = next
    setSaved(next)
    if (next) void persistSaved(next)
  }

  /* arrival: a friend's card from the link, then a saved Pujo, a quiz in
     progress, or a fresh quiz. A signed-in person with a Pujo on the account
     and nothing on the phone gets it back, as on web. */
  useEffect(() => {
    let active = true
    ;(async () => {
      const withToken = typeof params.with === 'string' ? params.with : null
      if (withToken && decodeCard(withToken)) await saveFriend(withToken)
      const friendCard = decodeCard(withToken ?? (await loadFriend()))
      const stored = await loadSaved()
      const inProgress = await loadProgress()
      if (!active) return
      setFriend(friendCard)
      if (stored) {
        savedRef.current = stored
        setSaved(stored)
        setPhase('result')
        return
      }
      if (inProgress) {
        progressRef.current = inProgress
        setProgress(inProgress)
        setPhase(inProgress.stage)
        return
      }
      start()
      /* nothing on this phone: bring back the account copy, if there is one */
      const { data } = await supabase.auth.getUser()
      const kept = data.user?.user_metadata?.pujo
      if (!active || savedRef.current || (progressRef.current && Object.keys(progressRef.current.answers).length > 0)) return
      if (kept?.answers) {
        const restored: Saved = { v: 1, answers: kept.answers, prefs: {}, revealedAt: Date.parse(kept.savedAt) || Date.now() }
        keep(restored)
        commit(null)
        setPhase('result')
      }
    })().catch(() => setPhase('quiz'))
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function start() {
    commit({ v: 1, stage: 'quiz', index: 0, answers: {}, startedAt: Date.now() })
    setPhase('quiz')
  }

  function answer(question: Question, optionIds: string[]) {
    const p = progressRef.current
    if (!p) return
    commit({ ...p, answers: { ...p.answers, [question.id]: optionIds } })
  }

  function next() {
    const p = progressRef.current
    if (!p) return
    if (p.index < CORE_FLOW.length - 1) commit({ ...p, index: p.index + 1 })
    else {
      commit({ ...p, stage: 'rapid', index: 0 })
      setPhase('rapid')
    }
  }

  function back() {
    const p = progressRef.current
    if (!p) return
    if (p.index === 0) {
      if (savedRef.current) setPhase('result')
      else router.back()
    } else commit({ ...p, index: p.index - 1 })
  }

  function rapidAnswer(question: Question, optionId: string) {
    const p = progressRef.current
    if (p) commit({ ...p, answers: { ...p.answers, [question.id]: [optionId] } })
  }

  function rapidDone() {
    const p = progressRef.current
    if (!p) return
    const scored = scoreAnswers(p.answers)
    if (scored.needsTiebreak && scored.tiebreak) {
      commit({ ...p, stage: 'tiebreak', tiebreak: scored.tiebreak.questionId })
      setPhase('tiebreak')
    } else reveal(p)
  }

  function tiebreakAnswer(question: Question, optionId: string) {
    const p = progressRef.current
    if (!p) return
    const nextProgress = { ...p, answers: { ...p.answers, [question.id]: [optionId] } }
    commit(nextProgress)
    reveal(nextProgress)
  }

  function reveal(p: Progress) {
    setPhase('reading')
    setTimeout(() => {
      const nextSaved: Saved = { v: 1, answers: p.answers, prefs: savedRef.current?.prefs ?? {}, revealedAt: Date.now() }
      keep(nextSaved)
      commit(null)
      setPhase('result')
      /* the account copy, so a second phone finds it (web does the same) */
      void supabase.auth.updateUser({ data: { pujo: { answers: nextSaved.answers, savedAt: new Date(nextSaved.revealedAt).toISOString() } } }).catch(() => {})
    }, READING_MS)
  }

  function setPref(key: string, value: string) {
    const s = savedRef.current
    if (!s) return
    keep({ ...s, prefs: { ...s.prefs, [key]: value } })
    if (key === 'pref_age' && value === 'under_18') {
      /* an under-18 Pujo never sits on the account */
      void supabase.auth.updateUser({ data: { pujo: null } }).catch(() => {})
    }
  }

  function setFeedback(feedback: Feedback) {
    const s = savedRef.current
    if (!s) return
    keep({ ...s, feedback })
  }

  async function remove() {
    Alert.alert('Delete your Pujo?', 'The answers on this phone and on your account go. You can always take the quiz again.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void clearAllStored()
          commit(null)
          savedRef.current = null
          setSaved(null)
          setFriend(null)
          void supabase.auth.updateUser({ data: { pujo: null } }).catch(() => {})
          router.back()
        },
      },
    ])
  }

  if (phase === 'result' && saved && result) {
    return <ResultView saved={saved} friend={friend} onPrefs={setPref} onFeedback={setFeedback} onRetake={start} onDelete={remove} />
  }

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        {phase === 'loading' ? (
          <View style={styles.center}><ActivityIndicator color={colors.taxi} /></View>
        ) : phase === 'reading' ? (
          <Reading />
        ) : progress && phase === 'quiz' ? (
          <QuestionScreen index={progress.index} answers={progress.answers} onAnswer={answer} onNext={next} onBack={back} />
        ) : progress && phase === 'rapid' ? (
          <RapidFire onAnswer={rapidAnswer} onDone={rapidDone} />
        ) : progress && phase === 'tiebreak' && progress.tiebreak ? (
          <Tiebreaker questionId={progress.tiebreak} onAnswer={tiebreakAnswer} />
        ) : (
          <View style={styles.center}><ActivityIndicator color={colors.taxi} /></View>
        )}
      </SafeAreaView>
    </Screen>
  )
}

/* ------------------------------------------------------------ questions -- */

const REACTION_MS = 1000

function Progress_({ index, total }: { index: number; total: number }) {
  return (
    <View style={styles.progress}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.progressStep, i < index && styles.progressDone, i === index && styles.progressNow]} />
      ))}
    </View>
  )
}

function QuestionScreen({ index, answers, onAnswer, onNext, onBack }: {
  index: number
  answers: Record<string, string[]>
  onAnswer: (question: Question, optionIds: string[]) => void
  onNext: () => void
  onBack: () => void
}) {
  const question = CORE_FLOW[index]
  return (
    <View style={{ flex: 1, padding: 16 }}>
      <View style={styles.quizTop}>
        <Pressable onPress={onBack} hitSlop={12}><Text style={styles.navText}>‹ Back</Text></Pressable>
        <Progress_ index={index} total={CORE_FLOW.length} />
      </View>
      <QuestionCard key={question.id} question={question} initial={answers[question.id] ?? []} onAnswer={onAnswer} onNext={onNext} />
    </View>
  )
}

function QuestionCard({ question, initial, onAnswer, onNext }: {
  question: Question
  initial: string[]
  onAnswer: (question: Question, optionIds: string[]) => void
  onNext: () => void
}) {
  const multi = question.type === 'multi'
  const [picked, setPicked] = useState<string[]>(initial)
  const [reaction, setReaction] = useState<string | null>(null)

  const settle = (optionIds: string[]) => {
    const last = question.options.find((o) => o.id === optionIds[optionIds.length - 1])
    onAnswer(question, optionIds)
    setReaction(last?.reaction ?? null)
    setTimeout(onNext, last?.reaction ? REACTION_MS : 240)
  }

  const choose = (optionId: string) => {
    if (multi) {
      const max = question.maxSelect ?? 2
      setPicked((was) => was.includes(optionId) ? was.filter((id) => id !== optionId) : [...was, optionId].slice(-max))
      return
    }
    if (reaction) return
    setPicked([optionId])
    settle([optionId])
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingBottom: 32 }}>
      <Text style={styles.prompt}>{question.prompt}</Text>
      {multi ? <Text style={styles.muted}>Pick up to {question.maxSelect ?? 2}.</Text> : null}
      {reaction ? <Text style={styles.reaction}>{reaction}</Text> : null}
      {question.options.map((option) => {
        const on = picked.includes(option.id)
        return (
          <Pressable key={option.id} onPress={() => choose(option.id)} style={[styles.option, on && styles.optionOn]}>
            <Text style={[styles.optionText, on && { color: colors.pop }]}>{option.text}</Text>
          </Pressable>
        )
      })}
      {multi ? <Button label="Next →" onPress={() => settle(picked)} disabled={!picked.length || Boolean(reaction)} /> : null}
    </ScrollView>
  )
}

/* ---------------------------------------------------------- rapid-fire -- */

function RapidFire({ onAnswer, onDone }: { onAnswer: (question: Question, optionId: string) => void; onDone: () => void }) {
  const [index, setIndex] = useState(0)
  const question = RAPID_FLOW[index]
  const [left, right] = question.options

  const pick = (optionId: string) => {
    onAnswer(question, optionId)
    if (index === RAPID_FLOW.length - 1) onDone()
    else setIndex(index + 1)
  }

  return (
    <View style={{ flex: 1, padding: 16, gap: 16 }}>
      <View style={styles.quizTop}>
        <Text style={styles.h3}>Quick. Don’t think.</Text>
        <Pressable onPress={onDone} hitSlop={12}><Text style={styles.navText}>Skip</Text></Pressable>
      </View>
      <View key={question.id} style={styles.swipeCard}>
        <Text style={styles.prompt}>{question.prompt}</Text>
        <View style={styles.swipeChoices}>
          <Pressable style={styles.swipeChoice} onPress={() => pick(left.id)}><Text style={styles.optionText}>← {left.text}</Text></Pressable>
          <Pressable style={styles.swipeChoice} onPress={() => pick(right.id)}><Text style={styles.optionText}>{right.text} →</Text></Pressable>
        </View>
      </View>
      <View style={styles.dots}>
        {RAPID_FLOW.map((q, i) => <View key={q.id} style={[styles.dot, i <= index && styles.dotOn]} />)}
      </View>
    </View>
  )
}

/* ---------------------------------------------------------- tie-breaker -- */

function Tiebreaker({ questionId, onAnswer }: { questionId: string; onAnswer: (question: Question, optionId: string) => void }) {
  const question = QUESTION_INDEX.get(questionId)
  if (!question) return null
  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <Text style={styles.muted}>It’s close. One more.</Text>
      <Text style={styles.prompt}>{question.prompt}</Text>
      {question.options.map((option) => (
        <Pressable key={option.id} style={styles.option} onPress={() => onAnswer(question, option.id)}>
          <Text style={styles.optionText}>{option.text}</Text>
        </Pressable>
      ))}
    </View>
  )
}

/* ------------------------------------------------------- reading screen -- */

const READING = ['Checking your roll-to-pandal ratio', 'Asking the dhaakis', 'Counting your plastic chairs']

function Reading() {
  const [line, setLine] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setLine((n) => Math.min(n + 1, READING.length - 1)), 650)
    return () => clearInterval(id)
  }, [])
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.taxi} />
      <Text style={styles.muted}>{READING[line]}…</Text>
    </View>
  )
}

/* -------------------------------------------------------------- result -- */

function ResultView({ saved, friend, onPrefs, onFeedback, onRetake, onDelete }: {
  saved: Saved
  friend: ShareCard | null
  onPrefs: (key: string, value: string) => void
  onFeedback: (feedback: Feedback) => void
  onRetake: () => void
  onDelete: () => void
}) {
  const result = scoreAnswers(saved.answers)
  const id = result.primary
  const content = CONTENT[id]
  const palette = PALETTES[id]
  const petals = dnaPetals(result.vector)
  const badges = badgesFrom(saved.answers)
  const recs = RECOMMENDATIONS[id]
  const diet = (saved.prefs.pref_diet as Diet | undefined) ?? null
  const people = peopleFor(id)
  const sync = friend ? pujoSync({ primary: id, vector: result.vector }, { primary: friend.primary, vector: friend.vector }) : null

  const share = async () => {
    const token = encodeCard(shareCardFrom(result, saved))
    const link = `${API_URL}/experience/you/${token}`
    try {
      await Share.share({ message: `I’m ${aName(id)} — ${content.tagline}. What’s your Pujo personality? ${link}` })
    } catch { /* dismissed */ }
  }

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
          <Title>Your Pujo personality</Title>

          {/* the hero */}
          <View style={[styles.hero, { backgroundColor: palette?.ground ?? colors.slate }]}>
            <Text style={styles.heroKicker}>{result.band === 'clear' ? 'No doubt about it' : result.band === 'close' ? 'By a whisker' : 'Leaning'}</Text>
            <Text style={styles.heroName}>{content.name}</Text>
            <Text style={styles.heroBn}>{content.bn} · {content.bnGloss}</Text>
            <Text style={styles.heroTagline}>{content.tagline}</Text>
            {result.secondary ? (
              <Text style={styles.heroSecondary}>{streakLine(result.secondary)} — {CONTENT[result.secondary].name}</Text>
            ) : null}
            <Text style={styles.heroOneLine}>{content.oneLine}</Text>
          </View>

          {/* badges from the rapid round */}
          {badges.length ? (
            <View style={styles.section}>
              <Text style={styles.h2}>Your badges</Text>
              <View style={styles.chips}>
                {badges.map((b) => <View key={b} style={styles.chip}><Text style={styles.chipText}>{BADGE_LABELS[b]}</Text></View>)}
              </View>
            </View>
          ) : null}

          {/* the Pujo DNA: a bar per dimension, against a typical respondent */}
          <View style={styles.section}>
            <Text style={styles.h2}>Your Pujo DNA</Text>
            {DIMENSIONS.map((dim) => {
              const petal = petals[dim.id]
              return (
                <View key={dim.id} style={styles.dnaRow}>
                  <View style={styles.dnaLabel}>
                    <Text style={styles.dnaName}>{dim.name}</Text>
                    <Text style={styles.mutedSmall}>{dnaWord(petal)}</Text>
                  </View>
                  <View style={styles.dnaTrack}>
                    <View style={[styles.dnaFill, { width: `${Math.round(petal * 100)}%` }]} />
                    <View style={styles.dnaMid} />
                  </View>
                </View>
              )
            })}
          </View>

          {/* why you got this */}
          <View style={styles.section}>
            <Text style={styles.h2}>Why this one</Text>
            {result.because.map(({ dim, value }) => {
              const def = DIMENSIONS.find((d) => d.id === dim)
              const quote = quoteFor(dim, value, saved.answers)
              return (
                <View key={dim} style={styles.because}>
                  <Text style={styles.becauseLine}>{def?.name}: {becauseLine(dim, value)}</Text>
                  {quote ? <Text style={styles.muted}>You said: “{quote}”</Text> : null}
                </View>
              )
            })}
          </View>

          {/* a friend's card, next to yours */}
          {friend && sync ? (
            <View style={styles.section}>
              <Text style={styles.h2}>With {aName(friend.primary)}</Text>
              <Text style={styles.syncScore}>{Math.round(sync.match * 100)}% in step</Text>
              {(Object.keys(SYNC_COMPONENTS) as SyncComponent[]).map((key) => (
                <View key={key} style={styles.syncRow}>
                  <Text style={styles.dnaName}>{SYNC_COMPONENTS[key].label}</Text>
                  <Text style={styles.muted}>{sync.words[key]}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* the recommendations: routes, pandals, plates and more */}
          <View style={styles.section}>
            <Text style={styles.h2}>Your Pujo, planned</Text>
            <Text style={styles.muted}>Re-checked pandal by pandal before Shashthi.</Text>
            {recs.routes.map((route) => (
              <View key={route.id} style={styles.route}>
                <Text style={styles.routeTitle}>{route.title}</Text>
                <Text style={styles.meta}>{route.when} · {route.zone}</Text>
                <Text style={styles.muted}>{route.why}</Text>
                {route.stops.map((stop, i) => (
                  <Pressable key={`${route.id}-${i}`} onPress={() => Linking.openURL(mapsUrl(stop.name, stop.area))}>
                    <Text style={styles.stop}>{i + 1}. {stop.name} <Text style={styles.mutedSmall}>({stop.area})</Text></Text>
                    <Text style={styles.stopNote}>{stop.note}</Text>
                  </Pressable>
                ))}
              </View>
            ))}
            <Text style={styles.h3}>Pandals for you</Text>
            {recs.pandals.map((p) => (
              <Pressable key={p.name} onPress={() => Linking.openURL(mapsUrl(p.name, p.area))}>
                <Text style={styles.stop}>{p.name} <Text style={styles.mutedSmall}>({p.area})</Text></Text>
                <Text style={styles.stopNote}>{p.note}</Text>
              </Pressable>
            ))}
            <Text style={styles.h3}>Plates</Text>
            {recs.plates.filter((plate) => !diet || diet === 'nonveg' || plate.diet === diet || plate.diet === 'veg').map((plate) => (
              <Pressable key={plate.name} onPress={() => Linking.openURL(mapsUrl(plate.name, plate.area))}>
                <Text style={styles.stop}>{plate.name} <Text style={styles.mutedSmall}>({plate.area} · {plate.moment})</Text></Text>
                <Text style={styles.stopNote}>{plate.note}</Text>
              </Pressable>
            ))}
            <Text style={styles.h3}>Also try</Text>
            {recs.alsoTry.map((idea, i) => <Text key={i} style={styles.muted}>· {idea.text}</Text>)}
            <Pressable onPress={() => Linking.openURL(listenUrl(recs.playlist.name))}>
              <Text style={styles.link}>♪ {recs.playlist.name} — listen</Text>
            </Pressable>
          </View>

          {/* your people */}
          <View style={styles.section}>
            <Text style={styles.h2}>Your people</Text>
            {(['kin', 'complement', 'spark'] as const).map((kind) =>
              people[kind].length ? (
                <Text key={kind} style={styles.muted}>
                  {kind === 'kin' ? 'The same Pujo' : kind === 'complement' ? 'A good fit' : 'Opposites, the fun kind'}: {people[kind].map((p) => CONTENT[p].name).join(', ')}
                </Text>
              ) : null,
            )}
          </View>

          {/* the tuning questions: status, diet, age */}
          <View style={styles.section}>
            <Text style={styles.h2}>A little about you</Text>
            {TUNE.map((q) => (
              <View key={q.id} style={{ gap: 8 }}>
                <Text style={styles.muted}>{q.prompt}</Text>
                <View style={styles.chips}>
                  {q.options.map((option) => {
                    const on = saved.prefs[q.id] === option.id
                    return (
                      <Pressable key={option.id} style={[styles.chip, on && styles.chipOn]} onPress={() => onPrefs(q.id, option.id)}>
                        <Text style={[styles.chipText, on && { color: colors.pop }]}>{option.text}</Text>
                      </Pressable>
                    )
                  })}
                </View>
              </View>
            ))}
            {isMinor(saved.prefs) ? <Text style={styles.mutedSmall}>Under 18: your Pujo stays on this phone only, and it’s gone when the app closes.</Text> : null}
            {statusFrom(saved.prefs) ? <Text style={styles.meta}>{STATUS_LABELS[statusFrom(saved.prefs) as Status]}</Text> : null}
          </View>

          {/* did we get it right? */}
          <View style={styles.section}>
            <Text style={styles.h2}>Did we get you?</Text>
            <View style={styles.chips}>
              {(['yes', 'mostly', 'no'] as const).map((value) => {
                const on = saved.feedback?.value === value
                return (
                  <Pressable key={value} style={[styles.chip, on && styles.chipOn]} onPress={() => onFeedback({ value })}>
                    <Text style={[styles.chipText, on && { color: colors.pop }]}>{value === 'yes' ? 'That’s me' : value === 'mostly' ? 'Mostly' : 'Not quite'}</Text>
                  </Pressable>
                )
              })}
            </View>
          </View>

          {/* the lore */}
          <View style={styles.section}>
            <Text style={styles.h2}>The {content.name}</Text>
            <Text style={styles.muted}>{sentence(content.philosophy)}</Text>
            <Text style={styles.muted}>{sentence(content.belief)}</Text>
            <Text style={styles.muted}>Best hour: {content.hour}</Text>
          </View>

          <View style={[styles.section, { gap: 12 }]}>
            <Button label="Share your Pujo" onPress={share} />
            <Pressable onPress={onRetake}><Text style={styles.link}>Take it again</Text></Pressable>
            <Pressable onPress={onDelete}><Text style={[styles.link, { color: colors.crimson }]}>Delete my Pujo</Text></Pressable>
            <Text style={styles.mutedSmall}>Model {MODEL_VERSION}. Your answers stay on this phone; only the card you share leaves it.</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  muted: { color: colors.ash, fontSize: 14, lineHeight: 20 },
  mutedSmall: { color: colors.ash, fontSize: 12 },
  meta: { color: colors.taxi, fontSize: 13 },
  link: { color: colors.taxi, fontSize: 15 },
  h2: { color: colors.pop, fontSize: 20, fontWeight: '700' },
  h3: { color: colors.pop, fontSize: 17, fontWeight: '600', marginTop: 8 },
  navText: { color: colors.taxi, fontSize: 15 },
  quizTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  progress: { flexDirection: 'row', gap: 4, flex: 1, marginLeft: 16 },
  progressStep: { flex: 1, height: 3, borderRadius: 2, backgroundColor: colors.slate },
  progressDone: { backgroundColor: colors.taxi },
  progressNow: { backgroundColor: colors.crimson },
  prompt: { color: colors.pop, fontSize: 22, fontWeight: '700', lineHeight: 30 },
  reaction: { color: colors.taxi, fontSize: 15, fontStyle: 'italic' },
  option: { backgroundColor: colors.slate, borderRadius: 14, padding: 16 },
  optionOn: { backgroundColor: colors.bordeaux, borderColor: colors.crimson, borderWidth: 1 },
  optionText: { color: colors.pearl, fontSize: 16, lineHeight: 22 },
  swipeCard: { backgroundColor: colors.slate, borderRadius: 20, padding: 24, gap: 24 },
  swipeChoices: { flexDirection: 'row', gap: 12 },
  swipeChoice: { flex: 1, backgroundColor: colors.ink, borderRadius: 14, padding: 16, alignItems: 'center' },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.slate },
  dotOn: { backgroundColor: colors.taxi },
  hero: { margin: 16, borderRadius: 24, padding: 24, gap: 8 },
  heroKicker: { color: colors.taxi, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1 },
  heroName: { color: colors.pop, fontSize: 34, fontWeight: '800' },
  heroBn: { color: colors.pearl, fontSize: 16 },
  heroTagline: { color: colors.pearl, fontSize: 17, fontStyle: 'italic', marginTop: 4 },
  heroSecondary: { color: colors.taxi, fontSize: 14, marginTop: 4 },
  heroOneLine: { color: colors.ash, fontSize: 14, lineHeight: 20, marginTop: 8 },
  section: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: colors.slate, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipOn: { backgroundColor: colors.bordeaux, borderColor: colors.crimson, borderWidth: 1 },
  chipText: { color: colors.pearl, fontSize: 14 },
  dnaRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dnaLabel: { width: 140 },
  dnaName: { color: colors.pearl, fontSize: 14, fontWeight: '600' },
  dnaTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.slate, overflow: 'hidden', justifyContent: 'center' },
  dnaFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: colors.taxi, borderRadius: 4 },
  dnaMid: { position: 'absolute', left: '50%', width: 1, top: 0, bottom: 0, backgroundColor: colors.ash },
  because: { gap: 2 },
  becauseLine: { color: colors.pearl, fontSize: 15 },
  syncScore: { color: colors.taxi, fontSize: 24, fontWeight: '800' },
  syncRow: { gap: 2 },
  route: { backgroundColor: colors.slate, borderRadius: 16, padding: 14, gap: 6 },
  routeTitle: { color: colors.pop, fontSize: 16, fontWeight: '700' },
  stop: { color: colors.pearl, fontSize: 15, marginTop: 6 },
  stopNote: { color: colors.ash, fontSize: 13, marginLeft: 14 },
})
