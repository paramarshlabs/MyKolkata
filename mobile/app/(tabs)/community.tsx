import { useCallback, useEffect, useState } from 'react'
import { Linking, Pressable, RefreshControl, StyleSheet, View } from 'react-native'
import { Kalash } from '../../components/community/Kalash'
import { PageHead } from '../../components/community/PageHead'
import { blankField, FormError, Panel, StoryCard, StoryFields, type Draft, type PublicStory } from '../../components/community/Story'
import { AlponaLoader } from '../../components/kit/brand'
import { Btn } from '../../components/kit/controls'
import { T } from '../../components/kit/T'
import { Page } from '../../components/shell/Page'
import { api } from '../../lib/api'
import { colors, edge, radius, shadow } from '../../lib/theme'

/*
 * /community, natively: the communities a person can join, then the day's
 * story wall (a story lives for 24 hours). Signed-in readers learn which
 * stories are theirs and can edit or delete them; posting needs a sign-in,
 * which the app's gate has already taken care of. Twin of
 * web/app/(main)/community/CommunityClient.tsx.
 */

export type { PublicStory }

type Community = {
  _id: string
  name: string
  description?: string | null
  link?: string | null
  icon?: string | null
}

/* the platform, said in words — no logos, and no icon without a job */
const platformNames: Record<string, string> = {
  FaInstagram: 'Instagram',
  FaMeetup: 'Meetup',
  FaGithub: 'GitHub',
}

const EMPTY: Draft = { title: '', content: '', link: '' }

export default function Community() {
  const [communities, setCommunities] = useState<Community[] | null>(null)
  const [communitiesFailed, setCommunitiesFailed] = useState(false)
  const [stories, setStories] = useState<PublicStory[] | null>(null)
  const [storiesFailed, setStoriesFailed] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  /* ticks each minute so a story leaves the wall the moment it expires */
  const [now, setNow] = useState(() => Date.now())

  const load = useCallback(async () => {
    await Promise.all([
      api<Community[]>('/communities?limit=50')
        .then((list) => { setCommunities(Array.isArray(list) ? list : []); setCommunitiesFailed(false) })
        .catch(() => setCommunitiesFailed(true)),
      api<{ stories: PublicStory[] }>('/stories')
        .then((wall) => { setStories(wall.stories); setStoriesFailed(false) })
        .catch(() => { setStoriesFailed(true); setStories((was) => was ?? []) }),
    ])
  }, [])

  useEffect(() => {
    load()
    const tick = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(tick)
  }, [load])

  const refresh = async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  const post = async () => {
    const blank = blankField(draft)
    if (blank) return setSubmitError(blank)
    setSubmitting(true)
    setSubmitError(null)
    try {
      const data = await api<{ story: PublicStory }>('/stories', {
        method: 'POST',
        body: JSON.stringify({ title: draft.title, story: draft.content, link: draft.link }),
      })
      setStories((current) => [data.story, ...(current ?? []).filter((s) => s.id !== data.story.id)])
      setShowForm(false)
      setDraft(EMPTY)
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Your story didn’t post. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const active = (stories ?? []).filter((s) => new Date(s.expiresAt).getTime() > now)

  return (
    <Page
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.ash} />}
    >
      <View style={{ paddingHorizontal: edge }}>
        <PageHead
          title="Community"
          lede="The city is written by the people in it. Join a community, or tell a Kolkata story of your own."
        />

        <View style={s.section}>
          <T variant="h2">Communities</T>
          {communitiesFailed && !communities ? (
            <Panel style={[s.empty, { marginTop: 24 }]}>
              <T variant="h3">Communities didn&apos;t load.</T>
              <T variant="body">Check your connection, then pull down to refresh.</T>
            </Panel>
          ) : !communities ? (
            <AlponaLoader label="Finding the communities" style={{ marginTop: 24 }} />
          ) : (
            <View style={s.communities}>
              {communities.map((c) => (
                <Pressable
                  key={c._id}
                  accessibilityRole="link"
                  disabled={!c.link}
                  onPress={() => c.link && Linking.openURL(c.link)}
                  style={({ pressed }) => [s.community, pressed && s.communityPressed]}
                >
                  {({ pressed }) => (
                    <>
                      <T variant="cardTitle" noBn>{c.name}</T>
                      {c.description ? <T variant="cardDesc" noBn>{c.description}</T> : null}
                      <T variant="meta" style={{ marginTop: 12, lineHeight: 21 }} color={pressed ? colors.taxi : undefined}>
                        {`${(c.icon && platformNames[c.icon]) || 'Community'}, opens in a new tab`}
                      </T>
                    </>
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View style={s.section}>
          <View style={s.storiesHead}>
            <T variant="h2">Share your story</T>
            <Btn
              kind="secondary"
              icon={showForm ? 'close' : 'plus'}
              label={showForm ? 'Close' : 'Write a story'}
              onPress={() => setShowForm(!showForm)}
            />
          </View>

          {showForm ? (
            <Panel style={s.form}>
              <StoryFields draft={draft} onChange={setDraft} titlePlaceholder="The tram that still stops at Shyambazar" />
              <FormError>{submitError}</FormError>
              <Btn label={submitting ? 'Posting…' : 'Post your story'} arrow onPress={post} disabled={submitting} />
            </Panel>
          ) : null}

          {!stories ? (
            <AlponaLoader label="Gathering today’s stories" style={{ marginTop: 24 }} />
          ) : active.length ? (
            <View style={s.stories} accessibilityLabel="Stories from the last 24 hours">
              {active.map((story) => (
                <StoryCard
                  key={story.id}
                  story={story}
                  onSaved={(saved) => setStories((current) => (current ?? []).map((x) => (x.id === saved.id ? saved : x)))}
                  onDeleted={(id) => setStories((current) => (current ?? []).filter((x) => x.id !== id))}
                  onBlocked={() => void load()}
                />
              ))}
            </View>
          ) : storiesFailed ? (
            <Panel style={[s.empty, { marginTop: 32 }]}>
              <T variant="h3">Stories didn&apos;t load.</T>
              <T variant="body">Check your connection, then pull down to refresh.</T>
            </Panel>
          ) : (
            <Panel style={[s.empty, { marginTop: 32 }]}>
              <Kalash size={56} />
              <T variant="h3">No stories yet.</T>
              <T variant="body">Start with your para — the tea stall, the pandal, the house with the green shutters.</T>
            </Panel>
          )}
        </View>
      </View>
    </Page>
  )
}

const s = StyleSheet.create({
  section: { paddingTop: 56 },
  communities: { marginTop: 32, gap: 16 },
  community: {
    gap: 4, padding: 24, borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)', borderRadius: radius.md,
    backgroundColor: colors.ink, ...shadow.card,
  },
  communityPressed: { borderColor: 'rgba(242,241,237,0.22)', backgroundColor: colors.slate },
  storiesHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  form: { marginTop: 32, gap: 24 },
  /* .mk-panel.mk-empty: left aligned, 24px in */
  empty: { alignItems: 'flex-start', gap: 12, padding: 24 },
  stories: { marginTop: 32, gap: 16 },
})
