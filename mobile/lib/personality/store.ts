import AsyncStorage from '@react-native-async-storage/async-storage'
import { CALIBRATION, QUESTION_INDEX } from './config'
import { RAPID_BADGES, STATUSES, type Badge, type Status } from './content'
import { balancedEvidence, evaluate } from './scoring'
import type { ShareCard } from './token'
import type { Answer, ArchetypeId, DimensionId, PujoResult } from './types'

/*
 * What the Pujo Personality keeps on the phone, and nowhere else — the native
 * twin of frontend/lib/pujo-personality/session.ts. AsyncStorage plays both
 * the localStorage and sessionStorage roles: a quiz in progress lives under
 * one key, the revealed result under another. Under 18 the result is kept in
 * memory only, matching the web's session-only rule.
 */

export type AnswerMap = Record<string, string[]>
export type Prefs = Record<string, string>
export type FeedbackValue = 'yes' | 'mostly' | 'no'
export type Feedback = { value: FeedbackValue; pick?: ArchetypeId }

export type Saved = {
  v: 1
  answers: AnswerMap
  prefs: Prefs
  feedback?: Feedback
  revealedAt: number
}

export type Stage = 'quiz' | 'rapid' | 'tiebreak'

export type Progress = {
  v: 1
  stage: Stage
  index: number
  answers: AnswerMap
  tiebreak?: string | null
  startedAt: number
}

const KEY_RESULT = 'mk.pujo.result'
const KEY_PROGRESS = 'mk.pujo.progress'
const KEY_FRIEND = 'mk.pujo.friend'

/* under-18 results live here only, gone when the app closes */
let minorSaved: Saved | null = null

export const toAnswers = (map: AnswerMap): Answer[] =>
  Object.entries(map).map(([questionId, optionIds]) => ({ questionId, optionIds }))

export function scoreAnswers(map: AnswerMap): PujoResult {
  return evaluate(toAnswers(map))
}

export function badgesFrom(map: AnswerMap): Badge[] {
  return Object.entries(RAPID_BADGES).flatMap(([questionId, options]) => {
    const badge = options[map[questionId]?.[0] ?? '']
    return badge ? [badge] : []
  })
}

export function statusFrom(prefs: Prefs): Status | null {
  const value = prefs.pref_status as Status | undefined
  return value && (STATUSES as readonly string[]).includes(value) ? value : null
}

export const isMinor = (prefs: Prefs) => prefs.pref_age === 'under_18'

export function shareCardFrom(result: PujoResult, saved: Pick<Saved, 'answers' | 'prefs'>): ShareCard {
  return {
    primary: result.primary,
    secondary: result.secondary,
    band: result.band,
    vector: result.vector,
    badges: badgesFrom(saved.answers),
    status: statusFrom(saved.prefs),
  }
}

export async function loadSaved(): Promise<Saved | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY_RESULT)
    if (raw) {
      const saved = JSON.parse(raw) as Saved
      if (saved?.v === 1 && saved.answers) return { ...saved, prefs: saved.prefs ?? {} }
    }
  } catch { /* nothing remembered */ }
  return minorSaved
}

export async function persistSaved(saved: Saved): Promise<void> {
  if (isMinor(saved.prefs)) {
    minorSaved = saved
    try { await AsyncStorage.removeItem(KEY_RESULT) } catch { /* as above */ }
    return
  }
  minorSaved = null
  try { await AsyncStorage.setItem(KEY_RESULT, JSON.stringify(saved)) } catch { /* the quiz still works */ }
}

export async function loadProgress(): Promise<Progress | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY_PROGRESS)
    const progress = raw ? (JSON.parse(raw) as Progress) : null
    return progress?.v === 1 ? progress : null
  } catch {
    return null
  }
}

export async function saveProgress(progress: Progress): Promise<void> {
  try { await AsyncStorage.setItem(KEY_PROGRESS, JSON.stringify(progress)) } catch { /* as above */ }
}

export async function clearProgress(): Promise<void> {
  try { await AsyncStorage.removeItem(KEY_PROGRESS) } catch { /* as above */ }
}

export async function loadFriend(): Promise<string | null> {
  try { return await AsyncStorage.getItem(KEY_FRIEND) } catch { return null }
}

export async function saveFriend(token: string): Promise<void> {
  try { await AsyncStorage.setItem(KEY_FRIEND, token) } catch { /* as above */ }
}

export async function clearAllStored(): Promise<void> {
  minorSaved = null
  try { await AsyncStorage.multiRemove([KEY_RESULT, KEY_PROGRESS, KEY_FRIEND]) } catch { /* as above */ }
}

/* -------------------------------------------------- why you got this -- */

/* The answer that pushed hardest along a dimension, in the direction the
   person landed: "You said: ...". Core questions only; the rapid round is
   for badges. */
export function quoteFor(dim: DimensionId, value: number, map: AnswerMap): string | null {
  const direction = value >= (CALIBRATION.neutral[dim]?.mean ?? 0.5) ? 1 : -1
  let best: string | null = null
  let strongest = 0.02
  for (const [questionId, optionIds] of Object.entries(map)) {
    const question = QUESTION_INDEX.get(questionId)
    if (!question || question.block !== 'core') continue
    const table = balancedEvidence(question)
    for (const optionId of optionIds) {
      const evidence = table[optionId]?.[dim]
      if (!evidence) continue
      const push = (evidence[0] - 0.5) * evidence[1] * direction
      if (push > strongest) {
        strongest = push
        best = question.options.find((o) => o.id === optionId)?.text ?? null
      }
    }
  }
  return best
}
