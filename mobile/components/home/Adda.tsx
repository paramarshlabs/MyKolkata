import { useRouter } from 'expo-router'
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { Btn } from '../kit/controls'
import { T } from '../kit/T'
import { colors, fonts, radius } from '../../lib/theme'
import { LiveHead } from './Heads'
import { ago, isBengali } from './when'

export type Thread = { id: string; title: string; url: string; flair: string | null; at: string | null }
export type AddaFeed = { subreddit: string; threads: Thread[] }
export type TodayStory = { id: string; title: string; createdAt: string }

const SUBREDDIT = 'kolkata'

/* a thread on Reddit or a story posted here, as one line of talk */
type Talk = { id: string; title: string; url: string | null; meta: string }

function TalkTitle({ text, lead }: { text: string; lead?: boolean }) {
  return isBengali(text)
    ? <T bn noBn size={lead ? 24 : 18} color={colors.white} numberOfLines={lead ? 5 : undefined} style={{ fontFamily: fonts.bengali }}>{text}</T>
    : <T noBn numberOfLines={lead ? 5 : undefined} style={lead ? s.leadTitle : s.title}>{text}</T>
}

/*  What the paras are saying: the week's most upvoted thread on r/kolkata as
    the lead, then the stories people posted here today and the rest of the
    week's threads, in one list. Titles only, and every one leads out to where
    the talk is. Renders nothing when both are empty.                        */
export function Adda({ feed, stories, now }: { feed: AddaFeed | null; stories: TodayStory[]; now: Date }) {
  const router = useRouter()
  const threads = feed?.threads ?? []
  if (!threads.length && !stories.length) return null
  const subreddit = feed?.subreddit ?? SUBREDDIT

  const fromReddit: Talk[] = threads.map((thread) => ({
    id: `r-${thread.id}`, title: thread.title, url: thread.url,
    meta: [thread.flair, thread.at ? ago(thread.at, now) : null].filter(Boolean).join(', ') || `r/${subreddit}`,
  }))
  const fromHere: Talk[] = stories.map((story) => ({
    id: `s-${story.id}`, title: story.title, url: null,
    meta: `On My Kolkata, ${ago(story.createdAt, now).toLowerCase()}`,
  }))
  const [lead, ...others] = fromReddit.length ? fromReddit : fromHere
  const rest = fromReddit.length ? [...fromHere.slice(0, 2), ...others].slice(0, 6) : others.slice(0, 6)
  /* Reddit opens outside; a story here opens the wall on the Community tab */
  const open = (talk: Talk) => (talk.url ? Linking.openURL(talk.url) : router.navigate('/community'))

  return (
    <View style={s.live}>
      <LiveHead
        title="What the paras are saying"
        source={threads.length ? `The week's top threads on r/${subreddit}, and stories posted here today.` : 'Stories people posted here today.'}
        action={<Btn kind="text" label="Post a story" onPress={() => router.navigate('/community')} />}
      />
      <Pressable accessibilityRole="link" onPress={() => open(lead)} style={({ pressed }) => [s.lead, pressed && s.leadPressed]}>
        {({ pressed }) => (
          <>
            <T variant="caption">{fromReddit.length ? `Most upvoted on r/${subreddit} this week` : 'Posted on My Kolkata today'}</T>
            <TalkTitle text={lead.title} lead />
            <T variant="caption" noBn color={pressed ? colors.taxi : colors.ash}>{lead.meta}</T>
          </>
        )}
      </Pressable>
      {rest.length ? (
        <View style={{ marginTop: 24, gap: 2 }}>
          {rest.map((talk) => (
            <Pressable key={talk.id} accessibilityRole="link" onPress={() => open(talk)} style={({ pressed }) => [s.item, pressed && { backgroundColor: 'rgba(242,241,237,0.04)' }]}>
              {({ pressed }) => (
                <>
                  <TalkTitle text={talk.title} />
                  <T variant="meta" noBn color={pressed ? colors.taxi : colors.ash}>{talk.meta}</T>
                </>
              )}
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  live: { paddingBottom: 64 },
  lead: { gap: 16, padding: 24, borderRadius: radius.lg, backgroundColor: colors.ink, borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)' },
  leadPressed: { backgroundColor: colors.slate, borderColor: 'rgba(242,241,237,0.14)' },
  leadTitle: { fontFamily: fonts.display, color: colors.white, fontSize: 24, lineHeight: 28.8, letterSpacing: -0.48 },
  item: { gap: 2, paddingVertical: 12, paddingHorizontal: 16, marginHorizontal: -16, borderRadius: radius.sm },
  title: { fontFamily: fonts.display, color: colors.white, fontSize: 18, lineHeight: 23.4, letterSpacing: -0.18 },
})
