import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Image } from 'expo-image'
import { Button, Failure, Loading, Screen, Title } from '../../components/ui'
import { ashtami, type Deck, type MatchView, type PublicCard } from '../../lib/ashtami'
import { colors } from '../../lib/theme'

/*
 * The deck, natively: one card at a time, dragged right to like, left to
 * pass, the shiuli (one a day) for the person you don't want to lose in the
 * crowd. Twin of frontend/components/ashtami-date/Deck.tsx.
 */
export default function DeckScreen() {
  const router = useRouter()
  const [deck, setDeck] = useState<Deck | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [match, setMatch] = useState<MatchView | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setDeck(await ashtami.deck())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }, [])

  useFocusEffect(useCallback(() => { void load() }, [load]))

  const swiped = (answer: { match: MatchView | null; created: boolean; shiuliLeft: number }) => {
    setDeck((was) => was ? { ...was, cards: was.cards.slice(1), shiuliLeft: answer.shiuliLeft } : was)
    if (answer.match && answer.created) setMatch(answer.match)
  }

  const card = deck?.cards[0] ?? null

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.topRow}>
          <Title>Your deck</Title>
          <Pressable onPress={() => router.push('/date/matches')} hitSlop={12}><Text style={styles.link}>Matches</Text></Pressable>
        </View>
        {loading && !deck ? <Loading /> : error ? <Failure message={error} onRetry={load} /> : !deck ? null : deck.closed ? (
          <View style={styles.center}>
            <Text style={styles.emptyTitle}>The season has closed.</Text>
            <Text style={styles.muted}>Dashami is over, and the deck has gone with it. See you next year.</Text>
          </View>
        ) : deck.paused ? (
          <View style={styles.center}>
            <Text style={styles.emptyTitle}>The deck is paused.</Text>
            <Text style={styles.muted}>It opens with the season.</Text>
          </View>
        ) : !card ? (
          <View style={styles.center}>
            <Text style={styles.emptyTitle}>That’s everyone, for now.</Text>
            <Text style={styles.muted}>New cards join through the day. Come back after a phuchka.</Text>
            <Button label="Check again" onPress={load} />
          </View>
        ) : (
          <SwipeCard key={card.id} card={card} shiuliLeft={deck.shiuliLeft} onSwiped={swiped} onError={setError} />
        )}
        {match ? <MatchMoment match={match} onChat={() => { setMatch(null); router.push(`/date/chat/${match.id}`) }} onKeep={() => setMatch(null)} /> : null}
      </SafeAreaView>
    </Screen>
  )
}

const DRAG_THRESHOLD = 120

function SwipeCard({ card, shiuliLeft, onSwiped, onError }: {
  card: PublicCard
  shiuliLeft: number
  onSwiped: (answer: { match: MatchView | null; created: boolean; shiuliLeft: number }) => void
  onError: (message: string | null) => void
}) {
  const pan = useRef(new Animated.ValueXY()).current
  const [busy, setBusy] = useState(false)
  const [photoIndex, setPhotoIndex] = useState(0)

  const swipe = async (liked: boolean, shiuli = false) => {
    if (busy) return
    setBusy(true)
    onError(null)
    Animated.timing(pan, { toValue: { x: liked ? 500 : -500, y: 0 }, duration: 180, useNativeDriver: true }).start()
    try {
      const answer = await ashtami.swipe(card.id, liked, shiuli)
      onSwiped(answer)
    } catch (e) {
      pan.setValue({ x: 0, y: 0 })
      onError(e instanceof Error ? e.message : 'That swipe didn’t land. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const responder = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 12,
    onPanResponderMove: Animated.event([null, { dx: pan.x }], { useNativeDriver: false }),
    onPanResponderRelease: (_e, g) => {
      if (g.dx > DRAG_THRESHOLD) void swipe(true)
      else if (g.dx < -DRAG_THRESHOLD) void swipe(false)
      else Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: true }).start()
    },
  })).current

  const rotate = pan.x.interpolate({ inputRange: [-200, 0, 200], outputRange: ['-8deg', '0deg', '8deg'] })
  const photo = card.photos[photoIndex] ?? card.photos[0] ?? null

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <Animated.View style={[styles.card, { transform: [{ translateX: pan.x }, { rotate }] }]} {...responder.panHandlers}>
        <Pressable style={styles.photoWrap} onPress={() => setPhotoIndex((i) => (i + 1) % Math.max(1, card.photos.length))}>
          {photo ? <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" transition={150} /> : <View style={[styles.photo, { backgroundColor: colors.bordeaux }]} />}
          {card.pick ? <Text style={styles.pickBadge}>aajker special</Text> : null}
          {card.shiuliFromThem ? <Text style={styles.shiuliBadge}>sent you a shiuli</Text> : null}
          {card.photos.length > 1 ? (
            <View style={styles.photoDots}>
              {card.photos.map((p, i) => <View key={p} style={[styles.dot, i === photoIndex && styles.dotOn]} />)}
            </View>
          ) : null}
        </Pressable>
        <View style={styles.cardBody}>
          <Text style={styles.name}>{card.firstName}, {card.age}</Text>
          <Text style={styles.meta}>{card.area} · {card.plan}</Text>
          <Text style={styles.promptText}>{card.prompt.text}</Text>
          <Text style={styles.answer}>{card.prompt.answer}</Text>
          <View style={styles.chips}>
            {card.vibes.map((v) => <View key={v} style={styles.chip}><Text style={styles.chipText}>{v}</Text></View>)}
          </View>
          {card.archetype ? <Text style={styles.muted}>Pujo personality: {card.archetype}</Text> : null}
          {card.reason ? <Text style={styles.reason}>{card.reason}</Text> : null}
        </View>
      </Animated.View>
      <View style={styles.buttons}>
        <Pressable style={[styles.roundBtn, styles.passBtn]} onPress={() => void swipe(false)} disabled={busy}>
          <Text style={styles.roundBtnText}>✕</Text>
        </Pressable>
        <Pressable style={[styles.roundBtn, styles.shiuliBtn, shiuliLeft < 1 && { opacity: 0.4 }]} onPress={() => void swipe(true, true)} disabled={busy || shiuliLeft < 1}>
          <Text style={styles.shiuliText}>✿</Text>
          <Text style={styles.shiuliCount}>{shiuliLeft}</Text>
        </Pressable>
        <Pressable style={[styles.roundBtn, styles.likeBtn]} onPress={() => void swipe(true)} disabled={busy}>
          <Text style={styles.roundBtnText}>♥</Text>
        </Pressable>
      </View>
      <Text style={styles.hint}>Drag right to like, left to pass. The shiuli is your one a day.</Text>
    </View>
  )
}

function MatchMoment({ match, onChat, onKeep }: { match: MatchView; onChat: () => void; onKeep: () => void }) {
  return (
    <View style={styles.overlay}>
      <View style={styles.moment}>
        <Text style={styles.momentTitle}>It’s a match.</Text>
        <Text style={styles.momentBody}>You and {match.them.firstName} liked each other.</Text>
        <Text style={styles.momentPlan}>The plan: {match.plan.pandal}, {match.plan.night}, {match.plan.time}.</Text>
        {match.firstMove === 'you' ? <Text style={styles.muted}>The first word is yours.</Text>
          : match.firstMove === 'them' ? <Text style={styles.muted}>The first word is theirs. You can nudge with an extension.</Text>
          : <Text style={styles.muted}>Either of you can write first.</Text>}
        <Button label="Say hello" onPress={onChat} />
        <Pressable onPress={onKeep}><Text style={styles.link}>Keep swiping</Text></Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 16 },
  link: { color: colors.taxi, fontSize: 15 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  emptyTitle: { color: colors.pop, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  muted: { color: colors.ash, fontSize: 14, textAlign: 'center' },
  card: { flex: 1, backgroundColor: colors.slate, borderRadius: 24, overflow: 'hidden' },
  photoWrap: { flex: 3 },
  photo: { width: '100%', height: '100%' },
  pickBadge: { position: 'absolute', top: 12, left: 12, backgroundColor: colors.taxi, color: colors.obsidian, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden', fontSize: 12 },
  shiuliBadge: { position: 'absolute', top: 12, right: 12, backgroundColor: colors.crimson, color: colors.pop, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden', fontSize: 12 },
  photoDots: { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.ash },
  dotOn: { backgroundColor: colors.pop },
  cardBody: { flex: 2, padding: 16, gap: 6 },
  name: { color: colors.pop, fontSize: 24, fontWeight: '800' },
  meta: { color: colors.taxi, fontSize: 13 },
  promptText: { color: colors.ash, fontSize: 13, marginTop: 4 },
  answer: { color: colors.pearl, fontSize: 16, lineHeight: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { backgroundColor: colors.ink, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { color: colors.pearl, fontSize: 12 },
  reason: { color: colors.taxi, fontSize: 13, fontStyle: 'italic' },
  buttons: { flexDirection: 'row', justifyContent: 'center', gap: 28, alignItems: 'center' },
  roundBtn: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  passBtn: { backgroundColor: colors.slate },
  likeBtn: { backgroundColor: colors.crimson },
  shiuliBtn: { backgroundColor: colors.taxi, width: 54, height: 54, borderRadius: 27 },
  roundBtnText: { color: colors.pop, fontSize: 24, fontWeight: '700' },
  shiuliText: { color: colors.obsidian, fontSize: 22, fontWeight: '800' },
  shiuliCount: { position: 'absolute', bottom: 2, right: 6, color: colors.obsidian, fontSize: 11, fontWeight: '800' },
  hint: { color: colors.ash, fontSize: 12, textAlign: 'center' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(13,16,18,0.92)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  moment: { backgroundColor: colors.ink, borderRadius: 24, padding: 28, gap: 12, alignItems: 'center', width: '100%' },
  momentTitle: { color: colors.taxi, fontSize: 28, fontWeight: '800' },
  momentBody: { color: colors.pop, fontSize: 17, textAlign: 'center' },
  momentPlan: { color: colors.pearl, fontSize: 15, textAlign: 'center' },
})
