import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useRef, useState, type ComponentRef } from 'react'
import { AppState, KeyboardAvoidingView, Linking, Platform, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { AlponaLoader } from '../../../../components/kit/brand'
import { Ground } from '../../../../components/kit/Ground'
import { T } from '../../../../components/kit/T'
import { FloatingTop } from '../../../../components/shell/FloatingTop'
import { SafetyActions } from '../../../../components/date/Sheets'
import { failure, firstMoveLine, socialUrl } from '../../../../components/date/shared'
import {
  BackLink, Center, DatePage, DBtn, disp, EmptyCard, Face, lineStrong, PlanCard, Problem, SIDE, text, useDateInsets,
} from '../../../../components/date/ui'
import { LIMITS, ashtami, type ChatMessage, type MatchView } from '../../../../lib/ashtami'
import { useT } from '../../../../lib/i18n'
import { colors, fonts } from '../../../../lib/theme'

/*
 * One match's chat: who, the plan, the handle once it unlocks, messages that
 * vanish 24 hours after they're sent, and the composer pinned to the bottom.
 * Twin of frontend/app/(main)/experience/swipe/matches/[id]/ChatClient.tsx.
 * No Realtime on the phone, so it asks while on screen: every few seconds
 * while messages are arriving, backing off to half a minute when it's quiet.
 */
const POLL_MS = 4000
const POLL_MAX_MS = 30_000

const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).toLowerCase()

type Pending = ChatMessage & { pending: true }

export default function Chat() {
  const { id: matchId = '' } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const t = useT()
  const pad = useDateInsets()
  const [match, setMatch] = useState<MatchView | null>(null)
  const [messages, setMessages] = useState<(ChatMessage | Pending)[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'gone'>('loading')
  const [draft, setDraft] = useState('')
  const [focused, setFocused] = useState(false)
  /* the draft grows with what's typed, 48 to 132px, like the web's field-sizing: content */
  const [draftH, setDraftH] = useState(48)
  const [problem, setProblem] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const sending = useRef(false)
  const delay = useRef(POLL_MS)
  const lastSeen = useRef<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await ashtami.chat(matchId)
      setNow(Date.now())
      const newest = res.messages.at(-1)?.id ?? null
      delay.current = newest !== lastSeen.current ? POLL_MS : Math.min(delay.current * 1.5, POLL_MAX_MS)
      lastSeen.current = newest
      setMatch(res.match)
      setMessages((current) => [...res.messages, ...current.filter((m) => 'pending' in m)])
      setState('ready')
    } catch (e) {
      const { status, message } = failure(e)
      if (status === 404 || status === 410) setState('gone')
      else setProblem(message)
    }
  }, [matchId])

  useFocusEffect(useCallback(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let active = true
    const tick = async () => {
      clearTimeout(timer)
      if (AppState.currentState === 'active') await load()
      clearTimeout(timer)
      if (active) timer = setTimeout(tick, delay.current)
    }
    void tick()
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return
      delay.current = POLL_MS
      void tick()
    })
    return () => { active = false; clearTimeout(timer); sub.remove() }
  }, [load]))

  async function send() {
    const body = draft.trim()
    if (!body || sending.current || !match?.canWrite) return
    sending.current = true
    setProblem(null)
    const temp: Pending = { id: `pending-${Date.now()}`, mine: true, body, sentAt: new Date().toISOString(), expiresAt: '', pending: true }
    setMessages((m) => [...m, temp])
    setDraft('')
    try {
      const res = await ashtami.write(matchId, body)
      setMessages((m) => [...m.filter((x) => x.id !== temp.id && x.id !== res.message.id), res.message])
      if (res.match) setMatch(res.match)
      /* a reply is likeliest now */
      delay.current = POLL_MS
    } catch (e) {
      setMessages((m) => m.filter((x) => x.id !== temp.id))
      setDraft(body)
      setProblem(failure(e).message)
    } finally {
      sending.current = false
    }
  }

  async function extend() {
    try {
      const res = await ashtami.extend(matchId)
      if (res.match) setMatch(res.match)
    } catch (e) {
      setProblem(failure(e).message)
    }
  }

  /* the plan and a first name, to a friend, from this phone. Never through us. */
  async function tellAFriend() {
    if (!match) return
    const message = `going to ${match.plan.pandal} on ${match.plan.night}, ${match.plan.time}, with ${match.them.firstName}, a match from ashtami date on my kolkata. if you don't hear from me by 11, call me.`
    try {
      await Share.share({ message })
    } catch {
      setNote('that didn’t go. screenshot the plan instead.')
    }
  }

  const toMatches = () => (router.canGoBack() ? router.back() : router.replace('/date/matches'))

  if (done) {
    return (
      <DatePage>
        <View style={s.list}>
          <T accessibilityRole="alert" style={disp(31, 1, -0.035)}>{done}</T>
          <DBtn label="back to your matches" kind="secondary" onPress={() => router.replace('/date/matches')} />
        </View>
      </DatePage>
    )
  }

  if (state === 'gone') {
    return (
      <DatePage>
        <View style={s.list}>
          <BackLink label="your matches" onPress={toMatches} />
          <T accessibilityRole="header" style={[disp(43, 0.95, -0.05), { paddingTop: 3 }]}>this chat is gone.</T>
          <T style={text(16, colors.ash, 1.55)}>it faded before anyone wrote, or one of you ended it.</T>
          <DBtn label="back to the deck" kind="secondary" onPress={() => router.replace('/date/deck')} />
        </View>
      </DatePage>
    )
  }

  if (!match) {
    return (
      <DatePage>
        <Center>
          {problem ? (
            <EmptyCard title="the chat didn't open." body={problem}>
              <DBtn label="try again" kind="secondary" onPress={() => { setProblem(null); void load() }} />
            </EmptyCard>
          ) : <AlponaLoader label="opening the chat" />}
        </Center>
      </DatePage>
    )
  }

  const theirs = match.handles.theirs
  const blockedLine = match.writeBlocked === 'their-move'
    ? `${match.them.firstName} makes the first move here. you'll see it when it comes.`
    : match.writeBlocked === 'expired' ? 'this match faded before anyone wrote.' : match.writeBlocked === 'closed' ? 'pujo’s over, and so is the chat.' : null

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Ground />
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={[s.stage, { paddingTop: pad.top, paddingBottom: 16 }]}
      >
        <View style={{ gap: 8 }}>
          <BackLink label="matches" onPress={toMatches} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Face photo={match.them.photo} name={match.them.firstName} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <T noBn accessibilityRole="header" style={disp(26, 1.1, -0.025)}>{match.them.firstName}{match.them.age ? `, ${match.them.age}` : ''}</T>
              <T style={[text(13.5, colors.ash, 1.35), { marginTop: 2 }]}>{match.them.area}{match.them.archetype ? `, ${match.them.archetype}` : ''}</T>
            </View>
          </View>
          <SafetyActions profileId={match.them.id} name={match.them.firstName} matchId={match.id} style={{ marginLeft: -10 }} onDone={(_, message) => setDone(message)} />
        </View>

        <PlanCard match={match} label="the plan">
          <DBtn label="tell a friend where you'll be" kind="quiet" onPress={() => void tellAFriend()} />
        </PlanCard>

        {theirs ? (
          <View style={s.handleCard}>
            <T style={text(12.5, colors.taxi, 1.4, 0.02)}>take it to {theirs.kind}</T>
            {/* selectable: there's no clipboard on the phone without another library, so a long-press copies it */}
            <T noBn selectable style={disp(26, 1.2, -0.02)}>@{theirs.handle}</T>
            <View style={s.handleActions}>
              <DBtn label={`open ${theirs.kind}`} kind="secondary" small onPress={() => void Linking.openURL(socialUrl(theirs.kind, theirs.handle))} />
              <DBtn label="share" kind="text" small onPress={() => void Share.share({ message: `@${theirs.handle}` })} />
            </View>
          </View>
        ) : match.handles.locked ? <T style={s.hint}>handles unlock with the first message.</T> : null}

        <T accessibilityRole="text" style={s.hint}>{firstMoveLine(match, now)}</T>
        {match.canExtend ? <DBtn label="give it one more day" kind="secondary" small onPress={() => void extend()} /> : null}

        <View style={s.messages} accessibilityLabel={`messages with ${match.them.firstName}`}>
          {messages.map((m) => {
            const pending = 'pending' in m
            return (
              <View key={m.id} style={[s.bubble, m.mine ? s.mine : s.theirs, pending && { opacity: 0.6 }]}>
                <T noBn style={text(16, m.mine ? colors.obsidian : colors.pearl, 1.45)}>{m.body}</T>
                <T noBn style={[text(11.5, m.mine ? 'rgba(13,16,18,0.62)' : colors.ash, 1.3), { alignSelf: 'flex-end', fontVariant: ['tabular-nums'] }]}>{pending ? t('sending') : clock(m.sentAt)}</T>
              </View>
            )
          })}
        </View>

        <Problem text={problem} />
        {note ? <T style={s.hint}>{note}</T> : null}
        <FloatingTop />
      </ScrollView>

      {match.canWrite ? (
        <View style={[s.composer, { paddingBottom: 12 + pad.bottom }]}>
          <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill} colors={['rgba(13,16,18,0)', colors.obsidian, colors.obsidian]} locations={[0, 0.28, 1]} />
          {/* wrapped: on the web a bare input paints under the absolutely placed gradient */}
          <View style={{ flex: 1 }}>
            <TextInput
              accessibilityLabel={`message ${match.them.firstName}`}
              style={[s.draft, { height: draftH }, focused && { borderColor: colors.crimson }]}
              onContentSizeChange={(e) => setDraftH(Math.min(132, Math.max(48, Math.ceil(e.nativeEvent.contentSize.height) + 2)))}
              multiline
              maxLength={LIMITS.messageMax}
              placeholder={t(match.status === 'waiting' ? 'say something specific. the plan is right there.' : 'text only. no links.')}
              placeholderTextColor={colors.ash}
              selectionColor={colors.crimson}
              value={draft}
              onChangeText={setDraft}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
            />
          </View>
          <DBtn label="send" minHeight={48} round={22} disabled={!draft.trim()} onPress={() => void send()} />
        </View>
      ) : blockedLine ? (
        <View style={[s.composerNote, { paddingBottom: 16 + pad.bottom }]}>
          <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill} colors={['rgba(13,16,18,0)', colors.obsidian, colors.obsidian]} locations={[0, 0.28, 1]} />
          <T style={text(15, colors.ash, 1.45)}>{blockedLine}</T>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  list: { paddingHorizontal: SIDE, gap: 16, alignItems: 'flex-start' },
  stage: { flexGrow: 1, paddingHorizontal: 16, gap: 12 },
  handleCard: {
    gap: 4, paddingVertical: 16, paddingHorizontal: 24, borderRadius: 20,
    backgroundColor: colors.bordeauxDeep, borderWidth: 1, borderColor: 'rgba(251,228,227,0.16)',
  },
  handleActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 6 },
  hint: text(14, colors.ash, 1.5),
  messages: { flexGrow: 1, paddingVertical: 8, gap: 8 },
  bubble: { maxWidth: '82%', paddingTop: 10, paddingHorizontal: 14, paddingBottom: 8, gap: 2 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.pearl, borderTopLeftRadius: 18, borderTopRightRadius: 18, borderBottomRightRadius: 6, borderBottomLeftRadius: 18 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.slate, borderTopLeftRadius: 18, borderTopRightRadius: 18, borderBottomRightRadius: 18, borderBottomLeftRadius: 6 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingTop: 12, paddingHorizontal: 16 },
  draft: {
    minHeight: 48, maxHeight: 132, paddingTop: 12, paddingBottom: 12, paddingHorizontal: 16, borderRadius: 22,
    borderWidth: 1, borderColor: lineStrong, backgroundColor: colors.ink,
    fontFamily: fonts.text, fontSize: 16, lineHeight: 22, color: colors.pearl,
  },
  composerNote: { paddingTop: 16, paddingHorizontal: 16 },
})
