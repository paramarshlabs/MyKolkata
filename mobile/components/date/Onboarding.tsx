import { Image } from 'expo-image'
import * as ImageManipulator from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { useEffect, useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import {
  ARCHETYPE_HINTS, GENDERS, LIMITS, NIGHTS, PROMPTS, SHOW_ME, SOCIALS, VIBES, ZONES, ashtami,
  type Gender, type Night, type OwnPhoto, type OwnProfile, type PromptId, type ShowMe, type SocialKind, type VibeId, type ZoneId,
} from '../../lib/ashtami'
import { CONTENT } from '../../lib/personality/content'
import { isArchetypeId } from '../../lib/personality/config'
import { loadSaved, scoreAnswers } from '../../lib/personality/store'
import { colors, fonts, radius } from '../../lib/theme'
import { Field } from '../kit/controls'
import { UiIcon } from '../kit/Icon'
import { T } from '../kit/T'
import { failure, NIGHT_DAYS, pujoDay } from './shared'
import { CheckLine, DBtn, disp, glass, line, lineStrong, Pick, Problem, SIDE, text } from './ui'

/*
 * The five steps (frontend/components/ashtami-date/Onboarding.tsx), each saved
 * to /api/ashtami-date/me as it's done. `only` edits one step from "you" and
 * goes straight back.
 */

type Props = {
  profile: OwnProfile | null
  only?: number
  onProfile: (profile: OwnProfile) => void
  onFinish: () => void
  onUnderAge: () => void
  onCancel?: () => void
  onStep?: () => void
}

const TITLES: Record<number, [string, string]> = {
  1: ['first, the boring bit.', 'when were you born?'],
  2: ['what do we call you?', 'first name only. then who you are, and who you want to see.'],
  3: ['one to three photos.', 'your face, clearly, in the first one. the others can be the pandal.'],
  4: ['your ashtami.', 'the night, the area, the vibe.'],
  5: ['no bio. just a line.', 'one line, written for a plan. then the rules.'],
}

export function Onboarding({ profile, only, onProfile, onFinish, onUnderAge, onCancel, onStep }: Props) {
  const [step, setStep] = useState(() => only ?? Math.min(profile?.step ?? 1, 5))
  const [title, sub] = TITLES[step]

  /* each step starts at the top */
  useEffect(() => { onStep?.() }, [step]) // eslint-disable-line react-hooks/exhaustive-deps

  function saved(next: OwnProfile) {
    onProfile(next)
    if (only) return onFinish()
    if (step < 5) setStep(step + 1)
    else onFinish()
  }

  const back = only ? onCancel : step > 1 ? () => setStep(step - 1) : undefined
  const editing = Boolean(only)

  return (
    <View style={o.onboard}>
      <View style={o.progress}>
        {[1, 2, 3, 4, 5].map((n) => <View key={n} style={[o.bar, n <= step && { backgroundColor: colors.pearl }]} />)}
      </View>
      <T style={[text(13, colors.ash, 1.4, 0.02), { marginTop: 12 }]}>{only ? 'editing your card' : `step ${step} of 5`}</T>
      <T accessibilityRole="header" style={[disp(45, 0.94, -0.05), { marginTop: 12, paddingTop: 3 }]}>{title}</T>
      <T style={[text(16, colors.ash, 1.55), { marginTop: 12 }]}>{sub}</T>

      {step === 1 && <BirthStep profile={profile} onSaved={saved} onUnderAge={onUnderAge} back={back} />}
      {step === 2 && <NameStep profile={profile} onSaved={saved} back={back} editing={editing} />}
      {step === 3 && profile && <PhotoStep profile={profile} onProfile={onProfile} onSaved={saved} back={back} editing={editing} />}
      {step === 4 && <AshtamiStep profile={profile} onSaved={saved} back={back} editing={editing} />}
      {step === 5 && <LineStep profile={profile} onSaved={saved} back={back} editing={editing} />}
    </View>
  )
}

/* ------------------------------------------------------------- shared -- */

type StepProps = { profile: OwnProfile | null; onSaved: (p: OwnProfile) => void; back?: () => void; editing?: boolean }

function Form({ children }: { children: ReactNode }) {
  return <View style={o.form}>{children}</View>
}

function Actions({ busy, label, back, onSubmit, disabled = false }: { busy: boolean; label: string; back?: () => void; onSubmit: () => void; disabled?: boolean }) {
  return (
    <View style={o.actions}>
      <DBtn label={busy ? 'saving' : label} arrow minHeight={52} onPress={onSubmit} disabled={busy || disabled} />
      {back ? <DBtn label="back" kind="quiet" onPress={back} /> : null}
    </View>
  )
}

function useSave(onSaved: (p: OwnProfile) => void) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function save(step: number, fields: Record<string, unknown>, onFail?: (status: number) => boolean) {
    setBusy(true)
    setError(null)
    try {
      const res = await ashtami.saveStep(step, fields)
      setBusy(false)
      onSaved(res.profile)
    } catch (e) {
      setBusy(false)
      const { status, message } = failure(e)
      if (onFail?.(status)) return
      setError(message)
    }
  }
  return { busy, error, setError, save }
}

/* a fieldset: the legend, then the chips */
function Group({ legend, children, tilt }: { legend: ReactNode; children: ReactNode; tilt?: boolean }) {
  return (
    <View>
      <View style={{ marginBottom: 12 }}>{typeof legend === 'string' ? <T style={o.legend}>{legend}</T> : legend}</View>
      <View style={[o.chipRow, tilt && { gap: 12 }]}>{children}</View>
    </View>
  )
}

function Label({ children }: { children: string }) {
  return <T style={[o.legend, { marginBottom: -12 }]}>{children}</T>
}

/* ------------------------------------------------------------ step 1 -- */

const pad = (v: string) => v.padStart(2, '0')
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function BirthStep({ profile, onSaved, onUnderAge, back }: StepProps & { onUnderAge: () => void }) {
  const [day, setDay] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState('')
  const { busy, error, setError, save } = useSave(onSaved)

  if (profile) {
    const [y, m, d] = profile.birthDate.split('-')
    const said = `${Number(d)} ${MONTHS[Number(m) - 1] ?? ''} ${y}`
    return (
      <Form>
        <T style={o.stepText}>you told us {said}. it&apos;s set now; nobody else ever sees it, only your age.</T>
        <Actions busy={false} label="next" back={back} onSubmit={() => onSaved(profile)} />
      </Form>
    )
  }

  function submit() {
    if (!/^\d{1,2}$/.test(day) || !/^\d{1,2}$/.test(month) || !/^\d{4}$/.test(year)) {
      return setError('day, month and year, in numbers.')
    }
    /* nothing is kept on this phone; under 18, nothing is kept on ours either */
    void save(1, { birthDate: `${year}-${pad(month)}-${pad(day)}` }, (status) => {
      if (status === 403) onUnderAge()
      return status === 403
    })
  }

  const digits = (set: (v: string) => void, max: number) => (v: string) => set(v.replace(/\D/g, '').slice(0, max))

  return (
    <Form>
      <View style={o.dob}>
        {([['day', '19', day, setDay, 2, 1], ['month', '10', month, setMonth, 2, 1], ['year', '2001', year, setYear, 4, 1.5]] as const).map(([label, hint, value, set, max, flex]) => (
          <View key={label} style={{ flex, gap: 6 }}>
            <T style={text(13, colors.ash, 1.3)}>{label}</T>
            <Field
              accessibilityLabel={label}
              keyboardType="number-pad"
              placeholder={hint}
              value={value}
              onChangeText={digits(set, max)}
              maxLength={max}
              style={o.dobInput}
            />
          </View>
        ))}
      </View>
      <T style={o.stepText}>18 and over only. we keep the date and show nobody anything but your age.</T>
      <Problem text={error} />
      <Actions busy={busy} label="next" back={back} onSubmit={submit} />
    </Form>
  )
}

/* ------------------------------------------------------------ step 2 -- */

function NameStep({ profile, onSaved, back, editing }: StepProps) {
  const [firstName, setFirstName] = useState(profile?.firstName ?? '')
  const [gender, setGender] = useState<Gender | null>(profile?.gender ?? null)
  const [showMe, setShowMe] = useState<ShowMe | null>(profile?.showMe ?? null)
  const { busy, error, setError, save } = useSave(onSaved)

  function submit() {
    if (!firstName.trim()) return setError('your first name, please.')
    if (!gender) return setError('pick the one that fits you.')
    if (!showMe) return setError('pick who you want to see.')
    void save(2, { firstName, gender, showMe })
  }

  return (
    <Form>
      <Label>first name</Label>
      <Field accessibilityLabel="first name" autoComplete="given-name" autoCapitalize="words" maxLength={20} value={firstName} onChangeText={setFirstName} style={o.bigField} />
      <Group legend="i am">
        {GENDERS.map((g) => <Pick key={g.id} label={g.label} on={gender === g.id} onPress={() => setGender(g.id)} />)}
      </Group>
      <Group legend="show me">
        {SHOW_ME.map((s) => <Pick key={s.id} label={s.label} on={showMe === s.id} onPress={() => setShowMe(s.id)} />)}
      </Group>
      <Problem text={error} />
      <Actions busy={busy} label={editing ? 'save' : 'next'} back={back} onSubmit={submit} />
    </Form>
  )
}

/* ------------------------------------------------------------ step 3 -- */

function PhotoStep({ profile, onProfile, onSaved, back, editing }: StepProps & { profile: OwnProfile; onProfile: (p: OwnProfile) => void }) {
  const [busySlot, setBusySlot] = useState<number | null>(null)
  const { busy, error, setError, save } = useSave(onSaved)
  const photos = [...profile.photos].sort((a, b) => a.position - b.position)

  async function add(slot: number) {
    setError(null)
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) return setError('photos need your say-so. allow it in settings.')
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, allowsEditing: false })
    const asset = picked.assets?.[0]
    if (picked.canceled || !asset) return
    setBusySlot(slot)
    try {
      /* redrawn on this phone before it goes anywhere: right way up, long edge
         1600px, a fresh JPEG — EXIF, GPS and the rest drop off in the redraw */
      const edge = LIMITS.photoUploadEdge
      const scale = Math.min(1, edge / Math.max(asset.width, asset.height))
      if (Math.min(asset.width, asset.height) * scale < 320) throw new Error('that photo’s too small. try a bigger one.')
      const resized = await ImageManipulator.manipulateAsync(
        asset.uri,
        [{ resize: { width: Math.round(asset.width * scale), height: Math.round(asset.height * scale) } }],
        { compress: LIMITS.photoUploadQuality, format: ImageManipulator.SaveFormat.JPEG },
      )
      const { photo } = await ashtami.addPhoto({ uri: resized.uri, width: resized.width, height: resized.height })
      onProfile({ ...profile, photos: [...profile.photos, photo] })
    } catch (e) {
      setError(e instanceof Error && !('status' in e) ? e.message : failure(e).message)
    } finally {
      setBusySlot(null)
    }
  }

  async function remove(photo: OwnPhoto) {
    setError(null)
    try {
      await ashtami.removePhoto(photo.id)
      onProfile({ ...profile, photos: profile.photos.filter((p) => p.id !== photo.id) })
    } catch (e) {
      setError(failure(e).message)
    }
  }

  const slot = (i: number) => {
    const photo = photos[i]
    return (
      <View key={photo?.id ?? `empty-${i}`} style={[o.slot, { flex: 1 }]}>
        {photo ? (
          <>
            {photo.url
              ? <Image source={{ uri: photo.url }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={`your photo ${i + 1}`} />
              : <View style={o.slotEmpty}><T style={text(13, colors.ash)}>saved</T></View>}
            <Pressable accessibilityRole="button" accessibilityLabel={`remove photo ${i + 1}`} onPress={() => void remove(photo)} style={o.slotRemove}>
              <T style={text(13, colors.pearl, 1.2)}>remove</T>
            </Pressable>
          </>
        ) : (
          <Pressable
            accessibilityRole="button"
            disabled={busySlot !== null}
            onPress={() => void add(i)}
            style={({ pressed }) => [o.slotAdd, pressed && { borderColor: colors.pearl }]}
          >
            <T noBn style={disp(36, 1, 0, colors.pearl)}>+</T>
            <T style={[text(14, colors.pearl, 1.3), { textAlign: 'center' }]}>{busySlot === i ? 'adding' : i === 0 && !photos.length ? 'add your face' : 'add a photo'}</T>
          </Pressable>
        )}
      </View>
    )
  }

  return (
    <Form>
      {/* the cover takes the left, two smaller ones stack on the right (1.35fr 1fr, 5:4) */}
      <View style={o.slots}>
        <View style={{ flex: 1.35 }}>{slot(0)}</View>
        <View style={{ flex: 1, gap: 12 }}>{slot(1)}{slot(2)}</View>
      </View>
      <T style={o.stepText}>we strip the location and camera data before anything is stored. photos stay private: only people in your deck and your matches see them, through links that stop working after half an hour.</T>
      <Problem text={error} />
      <Actions busy={busy} label={editing ? 'done' : 'next'} back={back} onSubmit={() => void save(3, {})} disabled={photos.length < LIMITS.photosMin || busySlot !== null} />
    </Form>
  )
}

/* ------------------------------------------------------------ step 4 -- */

type Found = { id: string; name: string }

function AshtamiStep({ profile, onSaved, back, editing }: StepProps) {
  const [night, setNight] = useState<Night | null>(profile?.night ?? null)
  const [zone, setZone] = useState<ZoneId | null>(profile?.zone ?? null)
  const [vibes, setVibes] = useState<VibeId[]>(profile?.vibes ?? [])
  const [archetype, setArchetype] = useState<string | null>(profile?.archetype ?? null)
  const [found, setFound] = useState<Found | null>(null)
  const { busy, error, setError, save } = useSave(onSaved)

  /* a Pujo Personality result on this phone, if there is one: offered, never assumed */
  useEffect(() => {
    let cancelled = false
    void loadSaved().then((saved) => {
      if (cancelled || !saved) return
      const id = scoreAnswers(saved.answers).primary
      if (!isArchetypeId(id)) return
      setFound({ id, name: CONTENT[id].name })
    }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  function applyArchetype(id: string) {
    setArchetype(id)
    const hint = ARCHETYPE_HINTS[id]
    if (!hint) return
    if (!night) setNight(hint.night)
    if (!vibes.length) setVibes(hint.vibes)
  }

  function toggle(vibe: VibeId) {
    setVibes((v) => (v.includes(vibe) ? v.filter((x) => x !== vibe) : v.length >= LIMITS.vibesMax ? v : [...v, vibe]))
  }

  function submit() {
    if (!night) return setError('pick your night.')
    if (!zone) return setError('pick where you’ll be.')
    if (vibes.length < LIMITS.vibesMin) return setError(`pick at least ${LIMITS.vibesMin} vibes.`)
    void save(4, { night, zone, vibes, archetype })
  }

  return (
    <Form>
      {found ? (
        <View style={o.found}>
          <T style={o.stepText}>your pujo personality says {found.name.toLowerCase()}.</T>
          <CheckLine on={archetype === found.id} onPress={() => (archetype === found.id ? setArchetype(null) : applyArchetype(found.id))}>
            show it on my card, and fill in the rest from it
          </CheckLine>
        </View>
      ) : null}
      <Group legend="which night?" tilt>
        {NIGHTS.map((n, i) => <Ticket key={n} night={n} even={i % 2 === 1} on={night === n} onPress={() => setNight(n)} />)}
      </Group>
      <Group legend="where will you be?">
        {ZONES.map((z) => <Pick key={z.id} label={z.label} on={zone === z.id} onPress={() => setZone(z.id)} />)}
      </Group>
      <Group legend={
        <T style={o.legend}>pick {LIMITS.vibesMin} to {LIMITS.vibesMax} vibes  <T style={[o.legend, { color: colors.taxi, fontVariant: ['tabular-nums'] }]}>{vibes.length} picked</T></T>
      }>
        {VIBES.map((v) => (
          <Pick key={v.id} label={v.label} on={vibes.includes(v.id)} onPress={() => toggle(v.id)} disabled={!vibes.includes(v.id) && vibes.length >= LIMITS.vibesMax} />
        ))}
      </Group>
      <Problem text={error} />
      <Actions busy={busy} label={editing ? 'save' : 'next'} back={back} onSubmit={submit} />
    </Form>
  )
}

/* the four nights, as tickets with a notch bitten out of each side, tilted like they were dropped */
function Ticket({ night, on, even, onPress }: { night: Night; on: boolean; even: boolean; onPress: () => void }) {
  const fg = on ? colors.obsidian : colors.pearl
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={[o.ticket, { backgroundColor: on ? colors.taxi : colors.ink, transform: [{ rotate: even ? '2.5deg' : '-2deg' }] }]}
    >
      <T bn noBn style={{ fontSize: 22, lineHeight: 31, color: fg }}>{NIGHT_DAYS[night].bn}</T>
      <T noBn style={disp(18, 1.1, -0.01, fg)}>{night}</T>
      <T noBn style={[text(12, fg, 1.3), { marginTop: 2, opacity: 0.75 }]}>{pujoDay(night)}</T>
      <View style={[o.notch, { left: -7 }]} />
      <View style={[o.notch, { right: -7 }]} />
    </Pressable>
  )
}

/* ------------------------------------------------------------ step 5 -- */

function LineStep({ profile, onSaved, back, editing }: StepProps) {
  const [promptId, setPromptId] = useState<PromptId | null>(profile?.promptId ?? null)
  const [answer, setAnswer] = useState(profile?.promptAnswer ?? '')
  const [kind, setKind] = useState<SocialKind>(profile?.socialKind ?? 'instagram')
  const [handle, setHandle] = useState(profile?.socialHandle ?? '')
  const [consent, setConsent] = useState(false)
  const { busy, error, setError, save } = useSave(onSaved)
  const prompt = PROMPTS.find((p) => p.id === promptId)

  function submit() {
    if (!promptId) return setError('pick a line to finish.')
    if (answer.trim().length < 2) return setError('finish the line. a few words is plenty.')
    if (!consent) return setError('tick the box to say you’re in.')
    void save(5, { promptId, promptAnswer: answer, socialKind: handle.trim() ? kind : null, socialHandle: handle.trim() || null, consent })
  }

  /* the web's <select> of two: a tap swaps it */
  const other = SOCIALS.find((s) => s.id !== kind)!

  return (
    <Form>
      <Group legend="pick one">
        {PROMPTS.map((p) => <Pick key={p.id} label={p.text} on={promptId === p.id} onPress={() => setPromptId(p.id)} />)}
      </Group>
      {prompt ? (
        <>
          <Label>{prompt.text}</Label>
          <Field
            accessibilityLabel={prompt.text}
            multiline
            maxLength={LIMITS.promptMax}
            placeholder="the bagbazar bhog. i will stand there for an hour."
            value={answer}
            onChangeText={setAnswer}
            style={o.answer}
          />
          <T noBn style={[text(12.5, colors.ash, 1.3), { marginTop: -16, textAlign: 'right', fontVariant: ['tabular-nums'] }]}>{LIMITS.promptMax - [...answer].length} left</T>
        </>
      ) : null}

      <View style={{ gap: 12 }}>
        <T style={o.legend}>your handle, if you want</T>
        <View style={o.handleRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`which app: ${kind}. tap for ${other.label}`}
            onPress={() => setKind(other.id)}
            style={o.select}
          >
            <T noBn style={text(16, colors.pearl, 1.2, 0.01)}>{SOCIALS.find((s) => s.id === kind)!.label}</T>
            <UiIcon name="chevron" size={16} color={colors.ash} />
          </Pressable>
          <Field
            accessibilityLabel="username"
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            placeholder="@username"
            value={handle}
            onChangeText={setHandle}
            style={{ flex: 1, width: undefined }}
          />
        </View>
        <T style={o.stepText}>only a match sees it, and only after the first message. leave it empty and you can talk here instead.</T>
      </View>

      <View style={o.rules}>
        <T style={[disp(20, 1.2, 0), { marginBottom: 8 }]}>the rules, quickly</T>
        <View style={{ gap: 6 }}>
          {[
            'the first time, meet at a busy pandal, before 9 pm.',
            'group plans are welcome. bring your friends.',
            'a no is a no. so is no reply.',
            'report or block anyone, any time. a person reads every report.',
            'we check dates of birth, not ids. trust your gut, and tell a friend where you\'ll be.',
          ].map((rule) => (
            <View key={rule} style={{ flexDirection: 'row', gap: 9 }}>
              <T noBn style={text(15, colors.pearl, 1.5)}>•</T>
              <T style={[text(15, colors.pearl, 1.5), { flex: 1 }]}>{rule}</T>
            </View>
          ))}
        </View>
      </View>
      <CheckLine on={consent} onPress={() => setConsent((c) => !c)}>i&apos;m 18 or over, i&apos;ve read the rules, and i&apos;m in.</CheckLine>
      <Problem text={error} />
      <Actions busy={busy} label={editing ? 'save' : 'put me in the deck'} back={back} onSubmit={submit} />
    </Form>
  )
}

const o = StyleSheet.create({
  onboard: { paddingTop: 8, paddingHorizontal: SIDE },
  progress: { flexDirection: 'row', gap: 6 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: line },
  form: { marginTop: 32, gap: 24 },
  stepText: text(14.5, colors.ash, 1.55),
  legend: text(14, colors.ash, 1.4, 0.015),
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 24, rowGap: 12 },
  bigField: { fontFamily: fonts.display, fontSize: 26, letterSpacing: -0.52, paddingVertical: 12, paddingHorizontal: 16 },
  dob: { flexDirection: 'row', gap: 12, maxWidth: 420 },
  dobInput: { fontFamily: fonts.display, fontSize: 28, letterSpacing: -0.28, textAlign: 'center', paddingVertical: 12, paddingHorizontal: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ticket: { minWidth: 118, paddingVertical: 12, paddingLeft: 18, paddingRight: 20, borderRadius: radius.sm, alignItems: 'flex-start', overflow: 'hidden' },
  /* the bite: a 7px circle in the page's colour at each side */
  notch: { position: 'absolute', top: '50%', marginTop: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: colors.obsidian },
  slots: { flexDirection: 'row', gap: 12, aspectRatio: 5 / 4, maxWidth: 520 },
  slot: { overflow: 'hidden', borderRadius: radius.md, backgroundColor: colors.ink },
  slotEmpty: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  slotAdd: {
    ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 8,
    borderWidth: 1.5, borderStyle: 'dashed', borderColor: lineStrong, borderRadius: radius.md,
  },
  slotRemove: {
    position: 'absolute', right: 8, bottom: 8, minHeight: 36, paddingHorizontal: 12, justifyContent: 'center',
    borderRadius: radius.sm, borderWidth: 1, borderColor: lineStrong, backgroundColor: glass,
  },
  found: { gap: 8, padding: 16, borderRadius: radius.md, backgroundColor: colors.bordeauxDeep, borderWidth: 1, borderColor: 'rgba(251,228,227,0.18)' },
  answer: { minHeight: 86, fontFamily: fonts.display, fontSize: 21, lineHeight: 28, letterSpacing: -0.21, textAlignVertical: 'top' },
  handleRow: { flexDirection: 'row', gap: 8 },
  select: {
    flex: 0.6, minWidth: 118, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 16, paddingRight: 12,
    borderRadius: radius.sm, backgroundColor: colors.wash, borderWidth: 1, borderColor: colors.lineSoft,
  },
  rules: {
    paddingVertical: 16, paddingHorizontal: 24, borderRadius: radius.md, backgroundColor: colors.ink,
    borderWidth: 1, borderColor: line, borderLeftWidth: 3, borderLeftColor: colors.taxi,
  },
})
