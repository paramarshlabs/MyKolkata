import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react'
import { ScrollView } from 'react-native'
import { OpenPage, useOpenInsets } from '../../../components/personality/OpenPage'
import { QuestionScreen, RapidFire, Reading, Tiebreaker } from '../../../components/personality/Quiz'
import { ResultView } from '../../../components/personality/ResultView'
import { CORE_FLOW } from '../../../lib/personality/config'
import {
  clearAllStored, clearProgress, loadFriend, loadProgress, loadSaved, persistSaved, saveFriend, saveProgress, scoreAnswers,
  type Feedback, type Progress, type Saved,
} from '../../../lib/personality/store'
import { decodeCard, type ShareCard } from '../../../lib/personality/token'
import type { Question } from '../../../lib/personality/types'
import { supabase } from '../../../lib/supabase'
import { edge } from '../../../lib/theme'

/*
 * The Pujo Personality, natively: thirteen questions, the rapid round, the
 * tie-breaker when it is close, the reveal, and everything after it. Scored
 * on the phone and kept there (lib/personality/store.ts), the twin of
 * frontend/components/pujo-personality/PujoPersonality.tsx. A signed-in
 * person's answers also sit on their account (user_metadata.pujo), as on web.
 */

type Phase = 'loading' | 'quiz' | 'rapid' | 'tiebreak' | 'reading' | 'result'

/* the drumroll: at most two seconds, because the scoring takes milliseconds */
const READING_MS = 1950

export default function Personality() {
  const router = useRouter()
  const params = useLocalSearchParams<{ with?: string }>()
  const pad = useOpenInsets()
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const [phase, setPhase] = useState<Phase>('loading')
  const [progress, setProgress] = useState<Progress | null>(null)
  const [saved, setSaved] = useState<Saved | null>(null)
  const [friend, setFriend] = useState<ShareCard | null>(null)
  /* true right after the reveal, for the hero's one unrequested moment */
  const [fresh, setFresh] = useState(false)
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

  const go = (next: Phase) => {
    setPhase(next)
    scroll.current?.scrollTo({ y: 0, animated: false })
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
    setFresh(false)
    go('quiz')
  }

  function answer(question: Question, optionIds: string[]) {
    const p = progressRef.current
    if (!p) return
    commit({ ...p, answers: { ...p.answers, [question.id]: optionIds } })
  }

  function next() {
    const p = progressRef.current
    if (!p) return
    if (p.index < CORE_FLOW.length - 1) {
      commit({ ...p, index: p.index + 1 })
      scroll.current?.scrollTo({ y: 0, animated: false })
    } else {
      commit({ ...p, stage: 'rapid', index: 0 })
      go('rapid')
    }
  }

  function back() {
    const p = progressRef.current
    if (!p) return
    if (p.index === 0) {
      if (savedRef.current) go('result')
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
      go('tiebreak')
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
    go('reading')
    setTimeout(() => {
      const nextSaved: Saved = { v: 1, answers: p.answers, prefs: savedRef.current?.prefs ?? {}, revealedAt: Date.now() }
      keep(nextSaved)
      commit(null)
      setFresh(true)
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

  /* confirmed in place by the result's delete button, as on web */
  function remove() {
    void clearAllStored()
    commit(null)
    savedRef.current = null
    setSaved(null)
    setFriend(null)
    setFresh(false)
    void supabase.auth.updateUser({ data: { pujo: null } }).catch(() => {})
    router.back()
  }

  if (phase === 'result' && saved && result) {
    return (
      <ResultView
        saved={saved}
        result={result}
        fresh={fresh}
        friend={friend}
        onPrefs={setPref}
        onFeedback={setFeedback}
        onRetake={start}
        onDelete={remove}
      />
    )
  }

  /* the quiz brings its own back button; the other stages get the page's */
  return (
    <OpenPage ref={scroll} contentContainerStyle={{ paddingTop: pad.top + 24, paddingHorizontal: edge }}>
      {phase === 'reading' ? (
        <Reading />
      ) : progress && phase === 'quiz' ? (
        <QuestionScreen index={progress.index} answers={progress.answers} onAnswer={answer} onNext={next} onBack={back} />
      ) : progress && phase === 'rapid' ? (
        <RapidFire onAnswer={rapidAnswer} onDone={rapidDone} />
      ) : progress && phase === 'tiebreak' && progress.tiebreak ? (
        <Tiebreaker questionId={progress.tiebreak} onAnswer={tiebreakAnswer} />
      ) : null}
    </OpenPage>
  )
}
