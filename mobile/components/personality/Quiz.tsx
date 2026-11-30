import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, Easing, PanResponder, Pressable, StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { CORE_FLOW, QUESTION_INDEX, RAPID_FLOW } from '../../lib/personality/config'
import type { AnswerMap } from '../../lib/personality/store'
import type { Question } from '../../lib/personality/types'
import { colors, fonts, shadow } from '../../lib/theme'
import { Btn, IconBtn } from '../kit/controls'
import { UiIcon } from '../kit/Icon'
import { T } from '../kit/T'
import { TextBtn } from './bits'

/*
 * The quiz screens, the twin of frontend/components/pujo-personality/Quiz.tsx
 * (styles/PujoPersonality.module.css "quiz"): the questions with an alpona
 * progress rule, the rapid-fire swipes, the tie-breaker and the drumroll.
 */

/* long enough to read the reaction line, short enough to keep moving */
const REACTION_MS = 1000

/* each card slides in from the right, as pp-card does */
function useEnter() {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 420, easing: Easing.bezier(0.65, 0, 0.35, 1), useNativeDriver: true }).start()
  }, [v])
  return { opacity: v, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }
}

/* Progress as an alpona rule, one segment per question. No "3 of 13". */
function Progress({ index, total }: { index: number; total: number }) {
  return (
    <View style={s.progress} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: total, now: index + 1 }}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[s.step, i < index && { backgroundColor: colors.pearl }, i === index && { backgroundColor: colors.taxi }]} />
      ))}
    </View>
  )
}

type QuestionProps = {
  index: number
  answers: AnswerMap
  onAnswer: (question: Question, optionIds: string[]) => void
  onNext: () => void
  onBack: () => void
}

export function QuestionScreen({ index, answers, onAnswer, onNext, onBack }: QuestionProps) {
  const question = CORE_FLOW[index]
  return (
    <View>
      <View style={s.quizTop}>
        <IconBtn icon="back" label={index === 0 ? 'Back to the start' : 'Previous question'} bare onPress={onBack} style={{ marginLeft: -11 }} />
        <Progress index={index} total={CORE_FLOW.length} />
      </View>
      {/* keyed, so every question starts with fresh state */}
      <QuestionCard key={question.id} question={question} initial={answers[question.id] ?? []} onAnswer={onAnswer} onNext={onNext} />
    </View>
  )
}

function QuestionCard({ question, initial, onAnswer, onNext }: { question: Question; initial: string[]; onAnswer: QuestionProps['onAnswer']; onNext: () => void }) {
  const multi = question.type === 'multi'
  const [picked, setPicked] = useState<string[]>(initial)
  const [reaction, setReaction] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const enter = useEnter()
  useEffect(() => () => clearTimeout(timer.current), [])

  const settle = (optionIds: string[]) => {
    const last = question.options.find((o) => o.id === optionIds[optionIds.length - 1])
    onAnswer(question, optionIds)
    setReaction(last?.reaction ?? null)
    timer.current = setTimeout(onNext, last?.reaction ? REACTION_MS : 240)
  }

  const choose = (optionId: string) => {
    if (multi) {
      const max = question.maxSelect ?? 2
      setPicked((was) => (was.includes(optionId) ? was.filter((id) => id !== optionId) : [...was, optionId].slice(-max)))
      return
    }
    if (reaction) return
    setPicked([optionId])
    settle([optionId])
  }

  return (
    <Animated.View style={enter}>
      <T variant="h2" style={{ maxWidth: 24 * 13 }} accessibilityRole="header">{question.prompt}</T>
      {multi ? <T style={s.hint}>Pick up to {question.maxSelect ?? 2}.</T> : null}

      {/* the reaction line keeps its space, so the answers never jump */}
      <View style={s.reaction} accessibilityLiveRegion="polite">
        {reaction ? (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ width: 3, alignSelf: 'stretch', backgroundColor: colors.crimson }} />
            <T style={s.reactionLine}>{reaction}</T>
          </View>
        ) : null}
      </View>

      <View style={{ gap: 10 }}>
        {question.options.map((option) => {
          const on = picked.includes(option.id)
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => choose(option.id)}
              style={({ pressed }) => [s.option, pressed && !on && s.optionPressed, on && s.optionOn]}
            >
              <T style={[s.optionText, on && { color: colors.white }]}>{option.text}</T>
            </Pressable>
          )
        })}
      </View>

      {multi ? <Btn label="Next" arrow onPress={() => settle(picked)} disabled={!picked.length || Boolean(reaction)} style={{ marginTop: 24 }} /> : null}
    </Animated.View>
  )
}

/* -------------------------------------------------------- rapid-fire -- */

/* Five quick either-ors, for badges. Swipe or tap. */
export function RapidFire({ onAnswer, onDone }: { onAnswer: (question: Question, optionId: string) => void; onDone: (skipped: boolean) => void }) {
  const [index, setIndex] = useState(0)
  const [lean, setLean] = useState(0)
  const drag = useRef(new Animated.Value(0)).current
  const question = RAPID_FLOW[index]
  const [left, right] = question.options
  const enter = useEnter()

  const pick = (optionId: string) => {
    onAnswer(question, optionId)
    drag.setValue(0)
    setLean(0)
    if (index === RAPID_FLOW.length - 1) onDone(false)
    else setIndex(index + 1)
  }
  const pickRef = useRef(pick)
  pickRef.current = pick
  const sides = useRef({ left: left.id, right: right.id })
  sides.current = { left: left.id, right: right.id }

  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderMove: (_, g) => { drag.setValue(g.dx); setLean(g.dx < -40 ? -1 : g.dx > 40 ? 1 : 0) },
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) > 70) pickRef.current(g.dx < 0 ? sides.current.left : sides.current.right)
      else { Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start(); setLean(0) }
    },
    onPanResponderTerminate: () => { Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start(); setLean(0) },
  })).current

  return (
    <View>
      <View style={s.rapidHead}>
        <T variant="h3">Quick. Don't think.</T>
        <TextBtn label="Skip" onPress={() => onDone(true)} />
      </View>
      <Animated.View key={question.id} style={enter}>
        <Animated.View
          {...pan.panHandlers}
          style={[s.swipe, {
            transform: [
              { translateX: Animated.multiply(drag, 0.6) },
              { rotate: drag.interpolate({ inputRange: [-500, 500], outputRange: ['-10deg', '10deg'] }) },
            ],
          }]}
        >
          <T variant="h2" style={{ marginBottom: 32 }}>{question.prompt}</T>
          <View style={s.choices}>
            <Choice lean={lean < 0} onPress={() => pick(left.id)}>
              <UiIcon name="back" size={18} color={lean < 0 ? colors.white : colors.pearl} />
              <T style={[s.choiceText, lean < 0 && { color: colors.white }]}>{left.text}</T>
            </Choice>
            <Choice lean={lean > 0} onPress={() => pick(right.id)}>
              <T style={[s.choiceText, lean > 0 && { color: colors.white }]}>{right.text}</T>
              <View style={{ transform: [{ scaleX: -1 }] }}><UiIcon name="back" size={18} color={lean > 0 ? colors.white : colors.pearl} /></View>
            </Choice>
          </View>
        </Animated.View>
      </Animated.View>
      <View style={s.dots}>
        {RAPID_FLOW.map((q, i) => <View key={q.id} style={[s.dot, i <= index && { backgroundColor: colors.pearl }]} />)}
      </View>
    </View>
  )
}

function Choice({ lean, onPress, children, tall }: { lean?: boolean; onPress: () => void; children: ReactNode; tall?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.choice, tall && { minHeight: 132 }, (lean || pressed) && { borderColor: colors.taxi }]}>
      {children}
    </Pressable>
  )
}

/* -------------------------------------------------------- tie-breaker -- */

export function Tiebreaker({ questionId, onAnswer }: { questionId: string; onAnswer: (question: Question, optionId: string) => void }) {
  const question = QUESTION_INDEX.get(questionId)
  const enter = useEnter()
  if (!question) return null
  return (
    <Animated.View style={enter}>
      <T style={s.kicker}>It's close. One more.</T>
      <T variant="h2" style={{ maxWidth: 24 * 13 }} accessibilityRole="header">{question.prompt}</T>
      <View style={[s.choices, { marginTop: 32 }]}>
        {question.options.map((option) => (
          <Choice key={option.id} tall onPress={() => onAnswer(question, option.id)}>
            <T style={s.choiceText}>{option.text}</T>
          </Choice>
        ))}
      </View>
    </Animated.View>
  )
}

/* ------------------------------------------------ reading your Pujo -- */

const READING = ['Checking your roll-to-pandal ratio', 'Asking the dhaakis', 'Counting your plastic chairs']

/* A drumroll, not a pretend computation: the alpona line draws itself once, across the pause. */
export function Reading() {
  const [line, setLine] = useState(0)
  /* dash units are the path's own length (~135), as pathLength isn't native; driven
     through state because an animated svg Path leaks props into the DOM on web */
  const [offset, setOffset] = useState(135)
  useEffect(() => {
    const id = setInterval(() => setLine((n) => Math.min(n + 1, READING.length - 1)), 650)
    const draw = new Animated.Value(0)
    const sub = draw.addListener(({ value }) => setOffset(135 * (1 - value)))
    Animated.timing(draw, { toValue: 1, duration: 1800, easing: Easing.bezier(0.32, 0.72, 0, 1), useNativeDriver: false }).start()
    return () => { clearInterval(id); draw.removeListener(sub) }
  }, [])
  return (
    <View style={s.reading} accessibilityLiveRegion="polite">
      <Svg viewBox="0 0 120 34" width={180} height={52}>
        <Path
          d="M4 17 C18 4 30 4 40 17 C50 30 62 30 72 17 C82 4 94 4 104 17 C108 22 112 22 116 17"
          fill="none" stroke={colors.pearl} strokeOpacity={0.8} strokeWidth={1.6} strokeLinecap="round"
          strokeDasharray="135" strokeDashoffset={offset}
        />
      </Svg>
      <T style={{ fontSize: 17, lineHeight: 24, color: colors.pearl, textAlign: 'center' }}>{READING[line]}…</T>
    </View>
  )
}

const s = StyleSheet.create({
  quizTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 32 },
  progress: { flex: 1, flexDirection: 'row', gap: 6 },
  step: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(242,241,237,0.14)' },
  hint: { marginTop: 8, fontSize: 14, color: colors.ash },
  reaction: { minHeight: 60, marginTop: 16, marginBottom: 8, justifyContent: 'center' },
  reactionLine: { flex: 1, fontSize: 17, lineHeight: 24.65, color: colors.blush },
  option: { minHeight: 56, paddingVertical: 14, paddingHorizontal: 18, borderWidth: 1, borderColor: 'rgba(242,241,237,0.2)', borderRadius: 8, justifyContent: 'center' },
  optionPressed: { borderColor: 'rgba(242,241,237,0.45)', backgroundColor: 'rgba(242,241,237,0.04)' },
  optionOn: { borderColor: colors.taxi, backgroundColor: 'rgba(242,179,61,0.08)' },
  optionText: { fontFamily: fonts.text, fontSize: 16, lineHeight: 23.2, letterSpacing: 0.16, color: colors.pearl },
  rapidHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  swipe: {
    marginTop: 24, padding: 28, borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)', borderRadius: 20,
    backgroundColor: colors.ink, ...shadow.card,
  },
  choices: { flexDirection: 'row', gap: 12 },
  choice: {
    flex: 1, minHeight: 96, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16,
    borderWidth: 1, borderColor: 'rgba(242,241,237,0.2)', borderRadius: 12,
  },
  choiceText: { fontFamily: fonts.display, fontSize: 20, lineHeight: 24, letterSpacing: -0.2, color: colors.pearl, textAlign: 'center', flexShrink: 1 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 24 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(242,241,237,0.2)' },
  kicker: { marginBottom: 12, fontSize: 14, lineHeight: 19.6, letterSpacing: 0.21, color: colors.taxi },
  reading: { minHeight: 520, alignItems: 'center', justifyContent: 'center', gap: 24 },
})
