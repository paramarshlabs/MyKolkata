import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { AppState, Pressable, StyleSheet, View } from 'react-native'
import { AlponaLoader } from '../../../components/kit/brand'
import { T } from '../../../components/kit/T'
import { failure, firstMoveLine } from '../../../components/date/shared'
import { BackLink, DatePage, DBtn, disp, EmptyCard, Face, line, Problem, SIDE, text } from '../../../components/date/ui'
import { ashtami, type MatchView } from '../../../lib/ashtami'
import { colors } from '../../../lib/theme'

/*
 * Your matches, newest conversation first, each with its plan and whose move
 * it is. Twin of frontend/app/(main)/experience/swipe/matches/MatchesClient.tsx.
 */
export default function Matches() {
  const router = useRouter()
  const [matches, setMatches] = useState<MatchView[] | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())

  const load = useCallback(async () => {
    try {
      const res = await ashtami.matches()
      setMatches(res.matches)
      setProblem(null)
    } catch (e) {
      setProblem(failure(e).message)
    }
    setNow(Date.now())
  }, [])

  /* a new match or message shows up without a refresh, and straight away on coming back */
  useFocusEffect(useCallback(() => {
    void load()
    const timer = setInterval(() => { if (AppState.currentState === 'active') void load() }, 10_000)
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') void load() })
    return () => { clearInterval(timer); sub.remove() }
  }, [load]))

  const toDeck = () => (router.canGoBack() ? router.back() : router.replace('/date/deck'))

  return (
    <DatePage>
      <View style={s.stage}>
        <BackLink label="the deck" onPress={toDeck} />
        <T accessibilityRole="header" style={[disp(43, 0.95, -0.05), { paddingTop: 3 }]}>your matches.</T>
        <T style={text(16, colors.ash, 1.55)}>a match with no first message fades after 24 hours. chats go 24 hours after they&apos;re sent.</T>

        {!matches && !problem ? <AlponaLoader label="finding your matches" /> : null}
        <Problem text={problem} />

        {matches && !matches.length ? (
          <EmptyCard title="no matches yet." body="the deck is where it starts. say “for me” to a few people and see who says it back.">
            <DBtn label="back to the deck" kind="secondary" onPress={toDeck} />
          </EmptyCard>
        ) : null}

        {matches && matches.length > 0 ? (
          <View style={s.list}>
            {matches.map((m) => (
              <Pressable key={m.id} accessibilityRole="link" onPress={() => router.push(`/date/chat/${encodeURIComponent(m.id)}`)} style={s.row}>
                {({ pressed }) => (
                  <>
                    <Face photo={m.them.photo} name={m.them.firstName} />
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <T noBn style={disp(21, 1.2, -0.015, pressed ? colors.white : colors.pearl)}>{m.them.firstName}{m.them.age ? `, ${m.them.age}` : ''}</T>
                        {m.unread ? <View style={s.newTag}><T style={text(12, colors.obsidian, 1.3)}>new</T></View> : null}
                      </View>
                      <T noBn style={text(13.5, colors.ash, 1.35)}>{m.plan.pandal}, {m.plan.night}</T>
                      <T numberOfLines={1} style={text(14, colors.pearl, 1.35)}>
                        {m.lastMessage ? `${m.lastMessage.mine ? 'you: ' : ''}${m.lastMessage.body}` : firstMoveLine(m, now)}
                      </T>
                    </View>
                  </>
                )}
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </DatePage>
  )
}

const s = StyleSheet.create({
  stage: { paddingHorizontal: SIDE, gap: 16, alignItems: 'flex-start' },
  list: { alignSelf: 'stretch', marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12, minHeight: 76, borderBottomWidth: 1, borderBottomColor: line },
  newTag: { paddingVertical: 1, paddingHorizontal: 8, borderRadius: 999, backgroundColor: colors.taxi },
})
