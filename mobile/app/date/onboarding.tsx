import * as ImageManipulator from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { Button, Loading, Screen, Title } from '../../components/ui'
import {
  ARCHETYPE_HINTS, GENDERS, LIMITS, NIGHTS, PROMPTS, SHOW_ME, SOCIALS, VIBES, ZONES, ashtami,
  type Gender, type Night, type OwnProfile, type PromptId, type ShowMe, type SocialKind, type VibeId, type ZoneId,
} from '../../lib/ashtami'
import { loadSaved } from '../../lib/personality/store'
import { scoreAnswers } from '../../lib/personality/store'
import { CONTENT } from '../../lib/personality/content'
import { isArchetypeId } from '../../lib/personality/config'
import { colors } from '../../lib/theme'

/*
 * Onboarding for Find your Ashtami date, natively: five steps, one at a time,
 * each saved to /api/ashtami-date/me as it's done. Twin of
 * frontend/components/ashtami-date/Onboarding.tsx. With ?edit=1 it opens on
 * the card as it stands, and every save goes back.
 */

const TITLES: Record<number, [string, string]> = {
  1: ['First, the gate', '18 and over only. We keep the date and show nobody anything but your age.'],
  2: ['Who are you', 'A first name, and who you want to see.'],
  3: ['Your photos', 'One to three. We strip the location and camera data before anything is stored.'],
  4: ['Your Ashtami', 'Your night, your part of the city, your vibes.'],
  5: ['One line', 'Finish a line, tick the box, and you’re in.'],
}

export default function Onboarding() {
  const router = useRouter()
  const params = useLocalSearchParams<{ edit?: string }>()
  const editing = params.edit === '1'
  const [profile, setProfile] = useState<OwnProfile | null>(null)
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    ;(async () => {
      try {
        const { profile } = await ashtami.me()
        if (profile) {
          setProfile(profile)
          setStep(Math.min(profile.step, 5))
        } else {
          setStep(1)
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Something went wrong.')
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const saved = useCallback((next: OwnProfile, advance: boolean) => {
    setProfile(next)
    setError(null)
    if (editing) router.back()
    else if (advance) {
      if (next.complete || step >= 5) router.replace('/date/deck')
      else setStep((s) => Math.min(s + 1, 5))
    }
  }, [editing, router, step])

  if (loading) return <Screen><SafeAreaView style={{ flex: 1 }}><Loading /></SafeAreaView></Screen>

  const [title, sub] = TITLES[step]
  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>{editing ? 'Your card' : title}</Title>
        <View style={styles.progress}>
          {[1, 2, 3, 4, 5].map((n) => <View key={n} style={[styles.tick, n <= step && styles.tickOn]} />)}
        </View>
        <Text style={styles.muted}>{editing ? 'Edit a step; a save takes you back.' : `Step ${step} of 5 · ${sub}`}</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={{ flex: 1 }}>
          {step === 1 && <BirthStep profile={profile} onSaved={saved} onError={setError} />}
          {step === 2 && <NameStep profile={profile} onSaved={saved} onError={setError} />}
          {step === 3 && profile && <PhotoStep profile={profile} onProfile={setProfile} onSaved={saved} onError={setError} />}
          {step === 4 && <AshtamiStep profile={profile} onSaved={saved} onError={setError} />}
          {step === 5 && <LineStep profile={profile} onSaved={saved} onError={setError} />}
        </View>
        {!editing && step > 1 ? (
          <Pressable style={styles.backRow} onPress={() => setStep((s) => Math.max(1, s - 1))}><Text style={styles.link}>‹ Back</Text></Pressable>
        ) : null}
      </SafeAreaView>
    </Screen>
  )
}

type StepProps = {
  profile: OwnProfile | null
  onSaved: (profile: OwnProfile, advance: boolean) => void
  onError: (message: string | null) => void
}

/* ------------------------------------------------------------ step 1 -- */

function BirthStep({ profile, onSaved, onError }: StepProps) {
  const [day, setDay] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState('')
  const [busy, setBusy] = useState(false)

  /* the date is set once; afterwards it's only shown, never editable here */
  if (profile?.birthDate) {
    return (
      <View style={styles.step}>
        <Text style={styles.body}>Your date of birth is set; nobody else ever sees it, only your age{profile.age ? ` (${profile.age})` : ''}.</Text>
        <Button label="Next" onPress={() => onSaved(profile, true)} />
      </View>
    )
  }

  const save = async () => {
    const d = Number(day), m = Number(month), y = Number(year)
    if (!d || !m || !y || d > 31 || m > 12 || y < 1900) return onError('That date doesn’t look right. Day, month, year.')
    const birthDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    setBusy(true)
    onError(null)
    try {
      const { profile } = await ashtami.saveStep(1, { birthDate })
      onSaved(profile, true)
    } catch (e) {
      const status = e instanceof Error && 'status' in e ? (e as { status: number }).status : 0
      onError(status === 403 ? 'This one’s for 18 and over. Nothing you typed has been saved.' : e instanceof Error ? e.message : 'Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={styles.step}>
      <View style={styles.dateRow}>
        <TextInput style={styles.dateInput} value={day} onChangeText={setDay} placeholder="DD" placeholderTextColor={colors.ash} keyboardType="number-pad" maxLength={2} />
        <TextInput style={styles.dateInput} value={month} onChangeText={setMonth} placeholder="MM" placeholderTextColor={colors.ash} keyboardType="number-pad" maxLength={2} />
        <TextInput style={[styles.dateInput, { flex: 2 }]} value={year} onChangeText={setYear} placeholder="YYYY" placeholderTextColor={colors.ash} keyboardType="number-pad" maxLength={4} />
      </View>
      <Button label={busy ? 'Checking…' : 'I’m 18 or over'} onPress={save} disabled={busy} />
    </View>
  )
}

/* ------------------------------------------------------------ step 2 -- */

function NameStep({ profile, onSaved, onError }: StepProps) {
  const [firstName, setFirstName] = useState(profile?.firstName ?? '')
  const [gender, setGender] = useState<Gender | null>(profile?.gender ?? null)
  const [showMe, setShowMe] = useState<ShowMe | null>(profile?.showMe ?? null)
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    onError(null)
    try {
      const { profile } = await ashtami.saveStep(2, { firstName, gender, showMe })
      onSaved(profile, true)
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.step}>
      <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} placeholder="First name" placeholderTextColor={colors.ash} autoCapitalize="words" maxLength={20} />
      <Text style={styles.label}>You are</Text>
      <View style={styles.chips}>
        {GENDERS.map((g) => <Chip key={g.id} label={g.label} on={gender === g.id} onPress={() => setGender(g.id)} />)}
      </View>
      <Text style={styles.label}>Show me</Text>
      <View style={styles.chips}>
        {SHOW_ME.map((s) => <Chip key={s.id} label={s.label} on={showMe === s.id} onPress={() => setShowMe(s.id)} />)}
      </View>
      <Button label={busy ? 'Saving…' : 'Save'} onPress={save} disabled={busy || !firstName.trim() || !gender || !showMe} />
    </ScrollView>
  )
}

/* ------------------------------------------------------------ step 3 -- */

function PhotoStep({ profile, onProfile, onSaved, onError }: StepProps & { onProfile: (p: OwnProfile) => void }) {
  const [busy, setBusy] = useState(false)
  const photos = profile?.photos ?? []

  const add = async () => {
    onError(null)
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) return onError('Photos need your say-so. Allow it in Settings.')
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, allowsEditing: false })
    const asset = picked.assets?.[0]
    if (picked.canceled || !asset) return
    setBusy(true)
    try {
      /* redrawn on this phone before it goes anywhere: right way up, long edge
         1600px, a fresh JPEG — EXIF, GPS and the rest drop off in the redraw */
      const edge = LIMITS.photoUploadEdge
      const scale = Math.min(1, edge / Math.max(asset.width, asset.height))
      if (Math.min(asset.width, asset.height) * scale < 320) throw new Error('That photo’s too small. Try a bigger one.')
      const resized = await ImageManipulator.manipulateAsync(
        asset.uri,
        [{ resize: { width: Math.round(asset.width * scale), height: Math.round(asset.height * scale) } }],
        { compress: LIMITS.photoUploadQuality, format: ImageManipulator.SaveFormat.JPEG },
      )
      const { photo } = await ashtami.addPhoto({ uri: resized.uri, width: resized.width, height: resized.height })
      if (profile) onProfile({ ...profile, photos: [...photos, photo] })
    } catch (e) {
      onError(e instanceof Error ? e.message : 'That photo didn’t upload. Try another.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id: string) => {
    try {
      await ashtami.removePhoto(id)
      if (profile) onProfile({ ...profile, photos: photos.filter((p) => p.id !== id) })
    } catch (e) {
      onError(e instanceof Error ? e.message : 'That didn’t delete. Try again.')
    }
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.step}>
      <View style={styles.photoRow}>
        {photos.map((photo) => (
          <Pressable key={photo.id} onLongPress={() => Alert.alert('Remove this photo?', undefined, [
            { text: 'Keep it', style: 'cancel' },
            { text: 'Remove', style: 'destructive', onPress: () => void remove(photo.id) },
          ])}>
            {photo.url ? <Image source={{ uri: photo.url }} style={styles.photo} contentFit="cover" /> : <View style={[styles.photo, styles.photoBlank]} />}
          </Pressable>
        ))}
        {photos.length < LIMITS.photosMax ? (
          <Pressable style={[styles.photo, styles.photoAdd]} onPress={add} disabled={busy}>
            <Text style={styles.photoAddText}>{busy ? '…' : '+'}</Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.muted}>{photos.length} of {LIMITS.photosMax}. Long-press one to remove it. Photos stay private: only people in your deck and your matches see them, through links that stop working after half an hour.</Text>
      <Button label={photos.length >= LIMITS.photosMin ? 'Save' : `Add at least ${LIMITS.photosMin} photo`} onPress={async () => {
        onError(null)
        try {
          const { profile } = await ashtami.saveStep(3, {})
          onSaved(profile, true)
        } catch (e) {
          onError(e instanceof Error ? e.message : 'Try again.')
        }
      }} disabled={photos.length < LIMITS.photosMin} />
    </ScrollView>
  )
}

/* ------------------------------------------------------------ step 4 -- */

function AshtamiStep({ profile, onSaved, onError }: StepProps) {
  const [hint, setHint] = useState<{ night: Night; vibes: VibeId[]; archetype: string } | null>(null)
  const [night, setNight] = useState<Night | null>(profile?.night ?? null)
  const [zone, setZone] = useState<ZoneId | null>(profile?.zone ?? null)
  const [vibes, setVibes] = useState<VibeId[]>(profile?.vibes ?? [])
  const [busy, setBusy] = useState(false)

  /* a Pujo Personality on the phone fills in a starting point, never an answer */
  useEffect(() => {
    void loadSaved().then((saved) => {
      if (!saved) return
      const primary = scoreAnswers(saved.answers).primary
      const found = ARCHETYPE_HINTS[primary]
      if (!found || !isArchetypeId(primary)) return
      setHint({ ...found, archetype: primary })
      if (!profile?.night) setNight((n) => n ?? found.night)
      if (!profile?.vibes?.length) setVibes((v) => (v.length ? v : found.vibes))
    }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggle = (id: VibeId) => setVibes((was) =>
    was.includes(id) ? was.filter((v) => v !== id) : was.length < LIMITS.vibesMax ? [...was, id] : was)

  const save = async () => {
    setBusy(true)
    onError(null)
    try {
      const { profile } = await ashtami.saveStep(4, { night, zone, vibes, archetype: hint?.archetype ?? null })
      onSaved(profile, true)
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.step}>
      {hint ? <Text style={styles.muted}>Your Pujo personality says {CONTENT[hint.archetype as keyof typeof CONTENT]?.name.toLowerCase()}. It picked a starting point; change anything.</Text> : null}
      <Text style={styles.label}>Your night</Text>
      <View style={styles.chips}>
        {NIGHTS.map((n) => <Chip key={n} label={n} on={night === n} onPress={() => setNight(n)} />)}
      </View>
      <Text style={styles.label}>Where you’ll be</Text>
      <View style={styles.chips}>
        {ZONES.map((z) => <Chip key={z.id} label={z.label} on={zone === z.id} onPress={() => setZone(z.id)} />)}
      </View>
      <Text style={styles.label}>Your vibes ({LIMITS.vibesMin}–{LIMITS.vibesMax})</Text>
      <View style={styles.chips}>
        {VIBES.map((v) => <Chip key={v.id} label={v.label} on={vibes.includes(v.id)} onPress={() => toggle(v.id)} />)}
      </View>
      <Button label={busy ? 'Saving…' : 'Save'} onPress={save} disabled={busy || !night || !zone || vibes.length < LIMITS.vibesMin} />
    </ScrollView>
  )
}

/* ------------------------------------------------------------ step 5 -- */

function LineStep({ profile, onSaved, onError }: StepProps) {
  const [promptId, setPromptId] = useState<PromptId | null>(profile?.promptId ?? null)
  const [answer, setAnswer] = useState(profile?.promptAnswer ?? '')
  const [socialKind, setSocialKind] = useState<SocialKind | null>(profile?.socialKind ?? null)
  const [handle, setHandle] = useState(profile?.socialHandle ?? '')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    onError(null)
    try {
      const { profile } = await ashtami.saveStep(5, { promptId, promptAnswer: answer, socialKind, socialHandle: handle, consent: true })
      onSaved(profile, true)
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.step}>
      <Text style={styles.label}>Finish a line</Text>
      <View style={styles.chips}>
        {PROMPTS.map((p) => <Chip key={p.id} label={p.text} on={promptId === p.id} onPress={() => setPromptId(p.id)} />)}
      </View>
      <TextInput
        style={styles.input}
        value={answer}
        onChangeText={setAnswer}
        placeholder="Your answer"
        placeholderTextColor={colors.ash}
        maxLength={LIMITS.promptMax}
        multiline
      />
      <Text style={styles.label}>A handle, if you like (only a match sees it, after the first message)</Text>
      <View style={styles.chips}>
        {SOCIALS.map((s) => <Chip key={s.id} label={s.label} on={socialKind === s.id} onPress={() => setSocialKind(socialKind === s.id ? null : s.id)} />)}
      </View>
      {socialKind ? (
        <TextInput style={styles.input} value={handle} onChangeText={setHandle} placeholder="@handle" placeholderTextColor={colors.ash} autoCapitalize="none" />
      ) : null}
      <Pressable style={styles.consent} onPress={() => setConsent((c) => !c)}>
        <View style={[styles.box, consent && styles.boxOn]}>{consent ? <Text style={styles.boxTick}>✓</Text> : null}</View>
        <Text style={styles.muted}>I’m in. I’m 18 or over, I’ll be decent, and I know the season’s data goes a week after Dashami.</Text>
      </Pressable>
      <Button label={busy ? 'Saving…' : 'Put me in the deck'} onPress={save} disabled={busy || !promptId || !answer.trim() || !consent} />
    </ScrollView>
  )
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.chip, on && styles.chipOn]} onPress={onPress}>
      <Text style={[styles.chipText, on && { color: colors.pop }]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingBottom: 8 },
  tick: { flex: 1, height: 3, borderRadius: 2, backgroundColor: colors.slate },
  tickOn: { backgroundColor: colors.taxi },
  muted: { color: colors.ash, fontSize: 13, paddingHorizontal: 16, paddingBottom: 8 },
  error: { color: colors.crimson, fontSize: 14, paddingHorizontal: 16, paddingBottom: 8 },
  step: { padding: 16, gap: 14 },
  body: { color: colors.pearl, fontSize: 15, lineHeight: 22 },
  label: { color: colors.pearl, fontSize: 15, fontWeight: '600' },
  input: { backgroundColor: colors.slate, color: colors.pop, borderRadius: 12, padding: 14, fontSize: 16 },
  dateRow: { flexDirection: 'row', gap: 10 },
  dateInput: { flex: 1, backgroundColor: colors.slate, color: colors.pop, borderRadius: 12, padding: 14, fontSize: 18, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: colors.slate, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  chipOn: { backgroundColor: colors.bordeaux, borderColor: colors.crimson, borderWidth: 1 },
  chipText: { color: colors.pearl, fontSize: 14 },
  photoRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  photo: { width: 104, height: 138, borderRadius: 14 },
  photoBlank: { backgroundColor: colors.slate },
  photoAdd: { backgroundColor: colors.ink, borderColor: colors.slate, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  photoAddText: { color: colors.taxi, fontSize: 32 },
  consent: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: colors.ash, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  boxOn: { backgroundColor: colors.taxi, borderColor: colors.taxi },
  boxTick: { color: colors.obsidian, fontWeight: '800' },
  backRow: { padding: 16 },
  link: { color: colors.taxi, fontSize: 15 },
})
