import { useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button, Loading, Screen } from '../../../components/ui'
import { LIMITS, REPORT_REASONS, ashtami, type ChatMessage, type MatchView, type ReportReason } from '../../../lib/ashtami'
import { colors } from '../../../lib/theme'

/*
 * One match's chat, natively: the plan at the top, messages that delete
 * themselves 24 hours after they're sent, the extension while it's still
 * anybody's move, and the safety actions (unmatch, block, report). Twin of
 * frontend/app/(main)/experience/swipe/matches/[id]/page.tsx.
 */
const POLL_MS = 5000

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const [match, setMatch] = useState<MatchView | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [reporting, setReporting] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  const load = useCallback(async (quiet = false) => {
    if (!id) return
    if (!quiet) setLoading(true)
    try {
      const data = await ashtami.chat(id)
      setMatch(data.match)
      setMessages(data.messages)
      if (!quiet) setError(null)
    } catch (e) {
      if (!quiet) setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      if (!quiet) setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
    timer.current = setInterval(() => void load(true), POLL_MS)
    return () => { if (timer.current) clearInterval(timer.current) }
  }, [load])

  const send = async () => {
    const body = draft.trim()
    if (!body || !id) return
    setDraft('')
    setError(null)
    try {
      const { message, match: next } = await ashtami.write(id, body)
      setMessages((was) => [...was, message])
      if (next) setMatch(next)
    } catch (e) {
      setDraft(body)
      setError(e instanceof Error ? e.message : 'That didn’t send. Try again.')
    }
  }

  const extend = async () => {
    if (!id) return
    try {
      const { match: next } = await ashtami.extend(id)
      if (next) setMatch(next)
      else await load(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t work. Try again.')
    }
  }

  const unmatch = () => {
    if (!match) return
    Alert.alert('Unmatch?', `You and ${match.them.firstName} both stop seeing this match.`, [
      { text: 'Stay', style: 'cancel' },
      {
        text: 'Unmatch',
        style: 'destructive',
        onPress: async () => {
          try {
            await ashtami.unmatch(match.id)
            router.back()
          } catch (e) {
            setError(e instanceof Error ? e.message : 'That didn’t work. Try again.')
          }
        },
      },
    ])
  }

  const block = () => {
    if (!match) return
    Alert.alert(
      `Block ${match.them.firstName}?`,
      'They vanish from your deck and your matches, and you from theirs. Any match between you ends.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            try {
              await ashtami.block(match.them.id)
              router.back()
            } catch (e) {
              setError(e instanceof Error ? e.message : 'That didn’t work. Try again.')
            }
          },
        },
      ],
    )
  }

  const writeHint = !match ? '' : match.canWrite
    ? match.status === 'waiting' ? 'The first word is yours.' : ''
    : match.writeBlocked === 'their-move' ? 'The first word is theirs. You can extend the wait once.'
    : match.writeBlocked === 'expired' ? 'This match ran out of time.'
    : 'This match is closed.'

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {loading ? <Loading /> : !match ? (
            <View style={styles.center}>
              <Text style={styles.muted}>{error ?? 'That match is gone.'}</Text>
              <Button label="Back to matches" onPress={() => router.back()} />
            </View>
          ) : (
            <>
              <View style={styles.head}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{match.them.firstName}{match.them.age ? `, ${match.them.age}` : ''} · {match.them.area}</Text>
                  <Text style={styles.plan}>{match.plan.pandal} · {match.plan.night}, {match.plan.time}</Text>
                  {match.status === 'waiting' && match.expiresAt ? (
                    <Text style={styles.clock}>First message by {new Date(match.expiresAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' })}</Text>
                  ) : null}
                  {match.handles.theirs ? <Text style={styles.handle}>{match.handles.theirs.kind}: {match.handles.theirs.handle}</Text> : null}
                  {match.handles.locked ? <Text style={styles.mutedSmall}>Handles unlock after the first message.</Text> : null}
                </View>
                <Pressable onPress={() => setReporting(true)} hitSlop={8}><Text style={styles.safety}>Safety</Text></Pressable>
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <FlatList
                data={messages}
                keyExtractor={(m) => m.id}
                contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1 }}
                ListEmptyComponent={
                  <View style={styles.center}>
                    <Text style={styles.muted}>No messages yet. Messages delete themselves 24 hours after they’re sent.</Text>
                  </View>
                }
                renderItem={({ item }) => (
                  <View style={[styles.bubble, item.mine ? styles.mine : styles.theirs]}>
                    <Text style={styles.bubbleText}>{item.body}</Text>
                    <Text style={styles.bubbleMeta}>{new Date(item.sentAt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })}</Text>
                  </View>
                )}
              />

              {match.status === 'waiting' && match.canExtend ? (
                <Pressable style={styles.extend} onPress={extend}>
                  <Text style={styles.extendText}>Give it another day (one extension)</Text>
                </Pressable>
              ) : null}

              <View style={styles.composer}>
                {match.canWrite ? (
                  <>
                    <TextInput
                      style={styles.input}
                      value={draft}
                      onChangeText={setDraft}
                      placeholder={writeHint || 'Write something'}
                      placeholderTextColor={colors.ash}
                      maxLength={LIMITS.messageMax}
                      multiline
                    />
                    <Pressable style={[styles.send, !draft.trim() && { opacity: 0.4 }]} onPress={send} disabled={!draft.trim()}>
                      <Text style={styles.sendText}>Send</Text>
                    </Pressable>
                  </>
                ) : (
                  <Text style={styles.muted}>{writeHint}</Text>
                )}
              </View>
            </>
          )}
        </KeyboardAvoidingView>
        <ReportSheet
          visible={reporting}
          match={match}
          onClose={() => setReporting(false)}
          onDone={(message) => { setReporting(false); Alert.alert('Reported', message); router.back() }}
          onUnmatch={unmatch}
          onBlock={block}
        />
      </SafeAreaView>
    </Screen>
  )
}

function ReportSheet({ visible, match, onClose, onDone, onUnmatch, onBlock }: {
  visible: boolean
  match: MatchView | null
  onClose: () => void
  onDone: (message: string) => void
  onUnmatch: () => void
  onBlock: () => void
}) {
  const [reason, setReason] = useState<ReportReason | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    if (!match || !reason) return
    setBusy(true)
    setError(null)
    try {
      const { message } = await ashtami.report(match.them.id, reason, note, match.id)
      onDone(message || 'Thank you. The right people will look at it.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t send. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.sheetWrap}>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Safety</Text>
          <Pressable style={styles.sheetAction} onPress={() => { onClose(); onUnmatch() }}><Text style={styles.sheetActionText}>Unmatch</Text></Pressable>
          <Pressable style={styles.sheetAction} onPress={() => { onClose(); onBlock() }}><Text style={[styles.sheetActionText, { color: colors.crimson }]}>Block {match?.them.firstName}</Text></Pressable>
          <Text style={styles.label}>Report — what happened?</Text>
          <View style={styles.chips}>
            {REPORT_REASONS.map((r) => (
              <Pressable key={r.id} style={[styles.chip, reason === r.id && styles.chipOn]} onPress={() => setReason(r.id)}>
                <Text style={styles.chipText}>{r.label}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            style={styles.note}
            value={note}
            onChangeText={setNote}
            placeholder="Anything the team should know (optional)"
            placeholderTextColor={colors.ash}
            maxLength={LIMITS.noteMax}
            multiline
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
            <Button label={busy ? 'Sending…' : 'Send report'} onPress={submit} disabled={busy || !reason} />
            <Pressable onPress={onClose}><Text style={styles.safety}>Close</Text></Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  muted: { color: colors.ash, fontSize: 14, textAlign: 'center' },
  mutedSmall: { color: colors.ash, fontSize: 12 },
  head: { flexDirection: 'row', gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: colors.slate },
  name: { color: colors.pop, fontSize: 17, fontWeight: '700' },
  plan: { color: colors.taxi, fontSize: 13, marginTop: 2 },
  clock: { color: colors.ash, fontSize: 12, marginTop: 2 },
  handle: { color: colors.pearl, fontSize: 13, marginTop: 2 },
  safety: { color: colors.taxi, fontSize: 14 },
  error: { color: colors.crimson, fontSize: 13, paddingHorizontal: 16, paddingTop: 6 },
  bubble: { maxWidth: '80%', borderRadius: 16, padding: 12, gap: 4 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.bordeaux },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.slate },
  bubbleText: { color: colors.pearl, fontSize: 15, lineHeight: 20 },
  bubbleMeta: { color: colors.ash, fontSize: 10, alignSelf: 'flex-end' },
  extend: { marginHorizontal: 16, marginBottom: 8, backgroundColor: colors.ink, borderRadius: 12, padding: 12, alignItems: 'center' },
  extendText: { color: colors.taxi, fontSize: 14, fontWeight: '600' },
  composer: { flexDirection: 'row', gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: colors.slate, alignItems: 'flex-end' },
  input: { flex: 1, backgroundColor: colors.slate, color: colors.pop, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, maxHeight: 120 },
  send: { backgroundColor: colors.crimson, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 10 },
  sendText: { color: colors.pop, fontWeight: '700', fontSize: 15 },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(13,16,18,0.7)' },
  sheet: { backgroundColor: colors.ink, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 14 },
  sheetTitle: { color: colors.pop, fontSize: 20, fontWeight: '700' },
  sheetAction: { backgroundColor: colors.slate, borderRadius: 12, padding: 14 },
  sheetActionText: { color: colors.pearl, fontSize: 15, fontWeight: '600' },
  label: { color: colors.pearl, fontSize: 15, fontWeight: '600', marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: colors.slate, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  chipOn: { backgroundColor: colors.bordeaux, borderColor: colors.crimson, borderWidth: 1 },
  chipText: { color: colors.pearl, fontSize: 13 },
  note: { backgroundColor: colors.slate, color: colors.pop, borderRadius: 12, padding: 12, fontSize: 14, minHeight: 70, textAlignVertical: 'top' },
})
