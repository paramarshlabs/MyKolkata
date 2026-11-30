import { useState } from 'react'
import { Linking, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { LIMITS, REPORT_REASONS, ashtami, type OwnProfile } from '../../lib/ashtami'
import { API_URL } from '../../lib/env'
import { colors } from '../../lib/theme'
import { Field } from '../kit/controls'
import { T } from '../kit/T'
import { failure, NIGHT_DAYS, zoneLabel } from './shared'
import { DBtn, line, lineStrong, Problem, Sheet, sheetText, text } from './ui'

/*
 * "you" and the safety actions, as bottom sheets
 * (frontend/components/ashtami-date/ProfileSheet.tsx and Safety.tsx).
 */

const actions: ViewStyle = { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }

/* ---------------------------------------------------------------- you -- */

const PARTS: [number, string][] = [
  [2, 'name, and who you see'],
  [3, 'photos'],
  [4, 'your night, area and vibe'],
  [5, 'your line and your handle'],
]

/* "you": your card, the edits, and the way out. */
export function ProfileSheet({ profile, onEdit, onDeleted, onClose }: {
  profile: OwnProfile; onEdit: (step: number) => void; onDeleted: () => void; onClose: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function remove() {
    setBusy(true)
    try {
      await ashtami.deleteProfile()
      setBusy(false)
      onDeleted()
    } catch (e) {
      setBusy(false)
      setError(failure(e).message)
    }
  }

  if (confirming) {
    return (
      <Sheet title="delete your dating profile?" onClose={() => setConfirming(false)}>
        <T style={sheetText}>
          this deletes your card, your photos, every swipe, every match and every chat, straight away. it can&apos;t be undone. blocks and reports stay, so nobody you blocked can find you again.
        </T>
        <Problem text={error} />
        <View style={actions}>
          <DBtn label={busy ? 'deleting' : 'delete everything'} disabled={busy} onPress={() => void remove()} />
          <DBtn label="keep it" kind="secondary" onPress={() => setConfirming(false)} />
        </View>
      </Sheet>
    )
  }

  return (
    <Sheet title="your card" onClose={onClose}>
      <T noBn style={sheetText}>
        {profile.firstName}, {profile.age}. {profile.zone ? zoneLabel(profile.zone) : ''}{profile.night ? ', ' : ''}
        {profile.night ? <><T bn noBn style={{ fontSize: 15, lineHeight: 22, color: colors.pearl }}>{NIGHT_DAYS[profile.night].bn}</T> {profile.night}</> : null}.
      </T>
      {profile.hidden ? <T style={sheetText}>your card is paused while a person looks at a report.</T> : null}
      <View>
        {PARTS.map(([step, label]) => (
          <Pressable key={step} accessibilityRole="button" onPress={() => onEdit(step)} style={s.editRow}>
            {({ pressed }) => (
              <>
                <T style={text(16, pressed ? colors.white : colors.pearl, 1.3)}>{label}</T>
                <T noBn style={text(22, colors.ash, 1.1)}>›</T>
              </>
            )}
          </Pressable>
        ))}
      </View>
      <View style={actions}>
        <DBtn label="back to the deck" kind="secondary" onPress={onClose} />
        <DBtn label="delete my dating profile" kind="quiet" onPress={() => setConfirming(true)} />
      </View>
      <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(`${API_URL}/privacy#ashtami-date`)} style={{ alignSelf: 'flex-start' }}>
        <T style={[text(13.5, colors.white, 1.4), { textDecorationLine: 'underline' }]}>what we keep, and for how long</T>
      </Pressable>
    </Sheet>
  )
}

/* ------------------------------------------------------------- safety -- */

export type SafetyDone = 'reported' | 'blocked' | 'unmatched'
type Mode = 'report' | 'block' | 'unmatch' | null

/* Report, block and unmatch: always in reach, never more than two taps. */
export function SafetyActions({ profileId, name, matchId, onDone, style }: {
  profileId: string; name: string; matchId?: string; onDone: (done: SafetyDone, message: string) => void; style?: StyleProp<ViewStyle>
}) {
  const [mode, setMode] = useState<Mode>(null)
  const close = () => setMode(null)
  const finish = (done: SafetyDone, message: string) => { setMode(null); onDone(done, message) }
  return (
    <>
      <View style={[{ flexDirection: 'row', gap: 2 }, style]} accessibilityLabel={`safety, for ${name}`}>
        <SafetyLink label="report" onPress={() => setMode('report')} />
        <SafetyLink label="block" onPress={() => setMode('block')} />
        {matchId ? <SafetyLink label="unmatch" onPress={() => setMode('unmatch')} /> : null}
      </View>
      {mode === 'report' ? <ReportSheet profileId={profileId} name={name} matchId={matchId} onClose={close} onDone={finish} /> : null}
      {mode === 'block' ? <BlockSheet profileId={profileId} name={name} onClose={close} onDone={finish} /> : null}
      {mode === 'unmatch' && matchId ? <UnmatchSheet matchId={matchId} name={name} onClose={close} onDone={finish} /> : null}
    </>
  )
}

function SafetyLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={s.safety}>
      {({ pressed }) => (
        <T style={[text(14, pressed ? colors.pearl : colors.ash, 1.3), { textDecorationLine: 'underline', textDecorationColor: lineStrong }]}>{label}</T>
      )}
    </Pressable>
  )
}

type SheetProps = { profileId: string; name: string; matchId?: string; onClose: () => void; onDone: (done: SafetyDone, message: string) => void }

function useAct() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function act(run: () => Promise<void>) {
    setBusy(true)
    try {
      await run()
    } catch (e) {
      setError(failure(e).message)
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, setError, act }
}

function ReportSheet({ profileId, name, matchId, onClose, onDone }: SheetProps) {
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const { busy, error, setError, act } = useAct()

  function submit() {
    if (!reason) return setError('pick what went wrong.')
    void act(async () => {
      const res = await ashtami.report(profileId, reason, note, matchId)
      onDone('reported', res.message)
    })
  }

  return (
    <Sheet title={`report ${name}`} onClose={onClose}>
      <T style={sheetText}>a person reads every report. we hide {name} from you straight away{matchId ? ', and keep a copy of what they sent you here' : ''}.</T>
      <View style={{ gap: 2 }} accessibilityRole="radiogroup" accessibilityLabel="what went wrong">
        {REPORT_REASONS.map((r) => {
          const on = reason === r.id
          return (
            <Pressable key={r.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setReason(r.id)} style={s.option}>
              <View style={[s.radio, on && { borderColor: colors.crimson }]}>{on ? <View style={s.radioDot} /> : null}</View>
              <T style={text(16, colors.pearl, 1.3)}>{r.label}</T>
            </Pressable>
          )
        })}
      </View>
      <T style={[text(14, colors.ash, 1.4, 0.015), { marginBottom: -4 }]}>anything else, if you want</T>
      <Field accessibilityLabel="anything else, if you want" multiline maxLength={LIMITS.noteMax} value={note} onChangeText={setNote} style={{ minHeight: 96 }} />
      <Problem text={error} />
      <T style={sheetText}>
        in danger right now? call{' '}
        <T noBn style={{ color: colors.white, textDecorationLine: 'underline' }} onPress={() => void Linking.openURL('tel:112')}>112</T>.
      </T>
      <View style={actions}>
        <DBtn label="report and block" disabled={busy} onPress={submit} />
        <DBtn label="cancel" kind="secondary" onPress={onClose} />
      </View>
    </Sheet>
  )
}

function BlockSheet({ profileId, name, onClose, onDone }: SheetProps) {
  const { busy, error, act } = useAct()
  return (
    <Sheet title={`block ${name}?`} onClose={onClose}>
      <T style={sheetText}>you won&apos;t see each other anywhere in ashtami date, and any chat between you ends. {name} isn&apos;t told.</T>
      <Problem text={error} />
      <View style={actions}>
        <DBtn label="block" disabled={busy} onPress={() => void act(async () => {
          await ashtami.block(profileId)
          onDone('blocked', `${name} is blocked. neither of you will see the other again.`)
        })} />
        <DBtn label="cancel" kind="secondary" onPress={onClose} />
      </View>
    </Sheet>
  )
}

function UnmatchSheet({ matchId, name, onClose, onDone }: { matchId: string; name: string; onClose: () => void; onDone: SheetProps['onDone'] }) {
  const { busy, error, act } = useAct()
  return (
    <Sheet title={`unmatch ${name}?`} onClose={onClose}>
      <T style={sheetText}>the chat goes, and you won&apos;t come round in each other&apos;s deck again.</T>
      <Problem text={error} />
      <View style={actions}>
        <DBtn label="unmatch" disabled={busy} onPress={() => void act(async () => {
          await ashtami.unmatch(matchId)
          onDone('unmatched', `unmatched. the chat with ${name} is gone.`)
        })} />
        <DBtn label="cancel" kind="secondary" onPress={onClose} />
      </View>
    </Sheet>
  )
}

const s = StyleSheet.create({
  editRow: { minHeight: 52, paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: line },
  safety: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: line },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.ash, backgroundColor: colors.pearl, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.crimson },
})
