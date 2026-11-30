import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, AppState, Easing, Pressable, StyleSheet, Vibration, View } from 'react-native'
import { AlponaLoader } from '../../../components/kit/brand'
import { Ground } from '../../../components/kit/Ground'
import { T } from '../../../components/kit/T'
import { FloatingTop } from '../../../components/shell/FloatingTop'
import { DeckCard, type CardHandle } from '../../../components/date/DeckCard'
import { CrossGlyph, ShiuliGlyph, SprigGlyph } from '../../../components/date/marks'
import { MatchMoment } from '../../../components/date/MatchMoment'
import { ProfileSheet, SafetyActions } from '../../../components/date/Sheets'
import { ASHTAMI_ISO, failure, useCountdown } from '../../../components/date/shared'
import { DBtn, disp, EmptyCard, line, lineStrong, NavPill, text, useDateInsets } from '../../../components/date/ui'
import { ashtami, type MatchView, type OwnProfile, type PublicCard } from '../../../lib/ashtami'
import { colors, radius } from '../../../lib/theme'

/*
 * The deck: one screen — the header, the card and the buttons, nothing to
 * scroll to. Twin of frontend/components/ashtami-date/Deck.tsx: the queue
 * tops itself up as it runs low, the swipe goes while the card is still
 * flying, and the matches pill keeps up on its own, so a "for me" said back
 * while you're here gets its moment too.
 */

type Status = 'loading' | 'ready' | 'error' | 'closed' | 'paused'

/* the server's deck size (frontend/lib/ashtami-date/config.ts): a shorter batch means nobody else right now */
const DECK_SIZE = 12
/* how often the matches pill asks, while the deck is on screen */
const MATCHES_EVERY_MS = 15_000

export default function DeckScreen() {
  const router = useRouter()
  const pad = useDateInsets()
  const [me, setMe] = useState<OwnProfile | null>(null)
  const [queue, setQueue] = useState<PublicCard[]>([])
  const [status, setStatus] = useState<Status>('loading')
  const [problem, setProblem] = useState<string | null>(null)
  const [shiuliLeft, setShiuliLeft] = useState(0)
  const [match, setMatch] = useState<MatchView | null>(null)
  const [matches, setMatches] = useState<number | null>(null)
  const [exhausted, setExhausted] = useState(false)
  /* likes sent and not yet answered: one of them may be a match */
  const [waiting, setWaiting] = useState(0)
  const [unread, setUnread] = useState(false)
  const [bump, setBump] = useState(0)
  const [sheet, setSheet] = useState(false)
  const swiped = useRef(new Set<string>())
  /* cards let go and still flying, each with what to call once it has left */
  const flying = useRef(new Map<string, () => void>())
  /* the matches already known here, so only a new one gets its moment */
  const known = useRef<Set<string> | null>(null)
  /* changes each time a match is made here, so an answer asked for before it can't undo it */
  const version = useRef(0)
  const queued = useRef<PublicCard[]>([])
  const fetching = useRef(false)
  const shiuliNext = useRef(false)
  const topCard = useRef<CardHandle>(null)
  const left = useCountdown(ASHTAMI_ISO)

  const load = useCallback((fresh: boolean) => {
    if (fetching.current) return
    fetching.current = true
    ashtami.deck().then((data) => {
      fetching.current = false
      setShiuliLeft(data.shiuliLeft)
      if (data.closed) return setStatus('closed')
      if (data.paused) return setStatus('paused')
      /* cards swiped here may not have reached the server yet: never show one twice */
      const unseen = data.cards.filter((c) => !swiped.current.has(c.id))
      const have = new Set(queued.current.map((c) => c.id))
      const incoming = unseen.filter((c) => !have.has(c.id))
      setExhausted(data.cards.length < DECK_SIZE || (!fresh && incoming.length === 0))
      setQueue((current) => (fresh ? unseen : [...current, ...incoming.filter((c) => !current.some((x) => x.id === c.id))]))
      setProblem(null)
      setStatus('ready')
    }, (e) => {
      fetching.current = false
      if (fresh) setStatus('error')
      setProblem(failure(e).message)
    })
  }, [])

  useEffect(() => { queued.current = queue }, [queue])

  /* your own card: for "you", and your photo in the match moment. No card yet, and it's back to the start. */
  const loadMe = useCallback(() => {
    ashtami.me().then(({ profile }) => {
      if (!profile || !profile.complete) return router.replace('/date')
      setMe(profile)
    }, () => {})
  }, [router])

  useEffect(() => { load(true) }, [load])

  const refreshMatches = useCallback(() => {
    const asked = version.current
    ashtami.matches().then(({ matches: list }) => {
      if (asked !== version.current) return
      const seen = known.current
      const fresh = seen ? list.filter((m) => !seen.has(m.id)) : []
      known.current = new Set(list.map((m) => m.id))
      setMatches(list.length)
      setUnread(list.some((m) => m.unread))
      if (fresh[0]) setMatch((current) => current ?? fresh[0])
    }, () => {})
  }, [])

  /* while the deck is on screen: your card (an edit may have just come back) and the matches pill, every 15s */
  useFocusEffect(useCallback(() => {
    loadMe()
    refreshMatches()
    const timer = setInterval(() => { if (AppState.currentState === 'active') refreshMatches() }, MATCHES_EVERY_MS)
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') refreshMatches() })
    return () => { clearInterval(timer); sub.remove() }
  }, [loadMe, refreshMatches]))

  /* a few cards before the end, fetch the next few */
  useEffect(() => {
    if (status === 'ready' && queue.length <= 3 && !exhausted) load(false)
  }, [queue.length, status, exhausted, load])

  const top = queue[0]

  const decide = (liked: boolean, shiuli = false) => {
    if (!top || match) return
    shiuliNext.current = liked && shiuli
    topCard.current?.throwOut(liked ? 1 : -1)
  }

  /* the card has been let go: the swipe goes now, so a match can land the moment the card has gone */
  function send(card: PublicCard, direction: 1 | -1) {
    const liked = direction === 1
    const shiuli = liked && shiuliNext.current
    shiuliNext.current = false
    swiped.current.add(card.id)
    const gone = new Promise<void>((resolve) => flying.current.set(card.id, resolve))
    void settle(card, liked, shiuli, gone)
  }

  /* off the screen: out of the queue */
  function drop(card: PublicCard) {
    setQueue((q) => q.filter((c) => c.id !== card.id))
    flying.current.get(card.id)?.()
    flying.current.delete(card.id)
  }

  async function settle(card: PublicCard, liked: boolean, shiuli: boolean, gone: Promise<void>) {
    if (liked) setWaiting((n) => n + 1)
    try {
      const res = await ashtami.swipe(card.id, liked, shiuli)
      setShiuliLeft(res.shiuliLeft)
      if (res.match && res.created) {
        await gone
        celebrate(res.match)
      }
    } catch (e) {
      /* gone means gone; anything else puts the card back on top, once it has finished leaving */
      if (failure(e).status !== 404) {
        await gone
        swiped.current.delete(card.id)
        setQueue((q) => [card, ...q.filter((c) => c.id !== card.id)])
        setProblem(failure(e).message)
      }
    }
    if (liked) setWaiting((n) => n - 1)
  }

  function celebrate(made: MatchView) {
    version.current += 1
    /* a poll can get there first; then it's already counted */
    const counted = known.current?.has(made.id) ?? false
    known.current?.add(made.id)
    setMatch(made)
    if (!counted) setMatches((n) => (n ?? 0) + 1)
    /* felt as well as seen */
    Vibration.vibrate([0, 24, 60, 40])
  }

  function afterSafety(card: PublicCard, message: string) {
    swiped.current.add(card.id)
    setQueue((q) => q.filter((c) => c.id !== card.id))
    setProblem(message)
  }

  const toMatches = () => router.push('/date/matches')

  return (
    <View style={{ flex: 1 }}>
      <Ground />
      <View style={[d.stage, { paddingTop: pad.top, paddingBottom: 12 + pad.bottom }]}>
        <View style={d.head}>
          <View style={{ minWidth: 0, flexShrink: 1 }}>
            <T accessibilityRole="header" style={disp(26, 1, -0.03)}>ashtami date</T>
            <View style={{ marginTop: 4, minHeight: 18 }}>
              {left ? (
                <T noBn style={text(13, colors.ash, 1.35)}>
                  {left.done ? 'it’s ' : `${left.d} days to `}
                  <T bn noBn style={{ fontSize: 14, lineHeight: 18, color: colors.blush }}>অষ্টমী</T>
                </T>
              ) : null}
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <NavPill label="matches" onPress={toMatches}>
              {matches ? <Count key={bump} n={matches} bump={bump > 0} /> : null}
              {unread ? <View style={d.unread} /> : null}
            </NavPill>
            <NavPill label="you" onPress={() => { if (me) setSheet(true) }} />
          </View>
        </View>

        <View style={d.area}>
          {status === 'loading' ? <View style={d.middle}><AlponaLoader label="finding people for ashtami" /></View> : null}

          {status === 'error' ? (
            <View style={d.middle}>
              <EmptyCard title="the deck didn't load." body={problem}>
                <DBtn label="try again" kind="secondary" onPress={() => { setStatus('loading'); load(true) }} />
              </EmptyCard>
            </View>
          ) : null}

          {status === 'closed' ? (
            <View style={d.middle}>
              <EmptyCard title="that's pujo, done." body="the deck closed after dashami. your matches stay for a week, then everything here is deleted.">
                <DBtn label="your matches" kind="secondary" onPress={toMatches} />
              </EmptyCard>
            </View>
          ) : null}

          {status === 'paused' ? (
            <View style={d.middle}>
              <EmptyCard title="your card is paused." body="a few people reported it, so a person is taking a look. if you think it's a mistake, write to us from the privacy page." />
            </View>
          ) : null}

          {/* the last card's "for me" is still being answered: it may be a match, so no "that's everyone" yet */}
          {status === 'ready' && !top && waiting > 0 ? <View style={d.middle}><AlponaLoader label="one sec" /></View> : null}

          {status === 'ready' && !top && waiting === 0 ? (
            <View style={d.middle}>
              <EmptyCard title="that's everyone, for now." body="more people join every day till ashtami. go get a cha and look again.">
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
                  <DBtn label="look again" kind="secondary" onPress={() => { setExhausted(false); load(false) }} />
                  {matches ? <DBtn label="your matches" kind="text" onPress={toMatches} /> : null}
                </View>
              </EmptyCard>
            </View>
          ) : null}

          {status === 'ready' ? queue.slice(0, 2).reverse().map((card) => (
            <DeckCard
              key={card.id}
              card={card}
              top={card.id === top?.id}
              ref={card.id === top?.id ? topCard : undefined}
              onLeave={(direction) => send(card, direction)}
              onCommit={() => drop(card)}
            />
          )) : null}
        </View>

        {status === 'ready' && top ? (
          <>
            <View style={d.controls}>
              <Control kind="pass" label="not for me" a11y={`not for me: ${top.firstName}`} onPress={() => decide(false)} glyph={<CrossGlyph color={colors.pearl} />} />
              <Control
                kind="shiuli"
                label={shiuliLeft ? 'shiuli' : 'shiuli spent'}
                a11y={shiuliLeft ? `send ${top.firstName} your shiuli, ${shiuliLeft} left today` : 'no shiuli left today'}
                disabled={shiuliLeft < 1}
                onPress={() => decide(true, true)}
                glyph={<ShiuliGlyph color={shiuliLeft < 1 ? colors.ash : colors.taxi} stem={shiuliLeft < 1 ? colors.ash : colors.taxi} />}
              />
              <Control kind="like" label="for me" a11y={`for me: ${top.firstName}`} onPress={() => decide(true)} glyph={<SprigGlyph color={colors.white} />} />
            </View>
            <View style={d.foot}>
              <T style={[text(12.5, colors.ash, 1.35), { flexShrink: 1 }]}>one shiuli a day, and they&apos;ll know.</T>
              <SafetyActions key={top.id} profileId={top.id} name={top.firstName} style={{ marginRight: -10 }} onDone={(_, message) => afterSafety(top, message)} />
            </View>
          </>
        ) : null}
        {problem && status === 'ready' && top ? <T accessibilityRole="alert" style={[text(13, colors.taxi, 1.35), { marginTop: -6 }]}>{problem}</T> : null}
      </View>
      <FloatingTop />

      {match ? (
        <MatchMoment
          key={match.id}
          match={match}
          myPhoto={me?.photos[0]?.url ?? null}
          onClose={() => { setMatch(null); setBump((b) => b + 1) }}
          onChat={() => { const id = match.id; setMatch(null); setBump((b) => b + 1); router.push(`/date/chat/${encodeURIComponent(id)}`) }}
        />
      ) : null}

      {sheet && me ? (
        <ProfileSheet
          profile={me}
          onClose={() => setSheet(false)}
          onEdit={(step) => { setSheet(false); router.push(`/date/onboarding?only=${step}`) }}
          onDeleted={() => { setSheet(false); router.replace('/date?deleted=1') }}
        />
      ) : null}
    </View>
  )
}

/* glyph over word, so all three read in full on a 360px phone */
function Control({ kind, label, a11y, glyph, onPress, disabled }: {
  kind: 'pass' | 'shiuli' | 'like'; label: string; a11y: string; glyph: ReactNode; onPress: () => void; disabled?: boolean
}) {
  const fg = kind === 'like' ? colors.white : kind === 'shiuli' ? (disabled ? colors.ash : colors.taxi) : colors.pearl
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        d.control,
        kind === 'pass' && { borderColor: pressed ? colors.pearl : lineStrong },
        kind === 'shiuli' && { borderWidth: 1.5, borderColor: disabled ? line : colors.taxi, backgroundColor: pressed ? 'rgba(242,179,61,0.12)' : 'transparent' },
        kind === 'like' && { backgroundColor: pressed ? colors.ruby : colors.crimson, borderColor: pressed ? colors.ruby : colors.crimson },
      ]}
    >
      {glyph}
      <T numberOfLines={1} style={text(14, fg, 1.1, 0.01)}>{label}</T>
    </Pressable>
  )
}

/* the matches count; a new match lands in it with a jump and a crimson flush */
function Count({ n, bump }: { n: number; bump: boolean }) {
  const v = useRef(new Animated.Value(bump ? 0 : 1)).current
  useEffect(() => {
    if (bump) Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.bezier(0.34, 1.56, 0.64, 1), useNativeDriver: false }).start()
  }, [bump, v])
  return (
    <Animated.View
      style={[d.count, {
        transform: [{ scale: v.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0.4, 1.6, 1] }) }],
        backgroundColor: v.interpolate({ inputRange: [0, 0.35, 1], outputRange: [colors.taxi, colors.crimson, colors.taxi] }),
      }]}
    >
      <T noBn style={[text(12, colors.obsidian, 1.2), { fontVariant: ['tabular-nums'] }]}>{n}</T>
    </Animated.View>
  )
}

const d = StyleSheet.create({
  stage: { flex: 1, gap: 10, paddingHorizontal: 16 },
  head: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  unread: { position: 'absolute', top: -4, right: -4, width: 11, height: 11, borderRadius: 6, backgroundColor: colors.crimson, borderWidth: 2, borderColor: colors.obsidian },
  count: { minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  area: { flex: 1, minHeight: 0, maxHeight: 760 },
  middle: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', gap: 8 },
  control: {
    flex: 1, minHeight: 62, paddingVertical: 6, paddingHorizontal: 8, gap: 3, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.md, borderWidth: 1, borderColor: 'transparent',
  },
  foot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 16, rowGap: 4 },
})
