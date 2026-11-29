import { useCallback, useEffect, useState } from 'react'
import { Alert, FlatList, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button, Failure, Loading, Screen, Title } from '../../components/ui'
import { api } from '../../lib/api'
import { colors } from '../../lib/theme'

/*
 * /community, natively: the day's story wall (a story lives for 24 hours) and
 * the communities a person can join. Signed-in readers learn which stories
 * are theirs and can edit or delete them; posting needs a sign-in, which the
 * app's gate has already taken care of. Twin of
 * frontend/app/(main)/community/CommunityClient.tsx.
 */

const TITLE_MAX = 120
const STORY_MAX = 2000

export type PublicStory = {
  id: string
  title: string
  story: string
  externalUrl: string | null
  createdAt: string
  expiresAt: string
  editedAt: string | null
  mine: boolean
}

type Community = {
  _id: string
  name: string
  description?: string | null
  link?: string | null
  icon?: string | null
}

const platformNames: Record<string, string> = {
  FaInstagram: 'Instagram',
  FaMeetup: 'Meetup',
  FaGithub: 'GitHub',
}

function postedAt(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  })
}

export default function Community() {
  const [stories, setStories] = useState<PublicStory[] | null>(null)
  const [communities, setCommunities] = useState<Community[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [composing, setComposing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [wall, joined] = await Promise.all([
        api<{ stories: PublicStory[] }>('/stories'),
        api<Community[]>('/communities?limit=50').catch(() => [] as Community[]),
      ])
      setStories(wall.stories)
      setCommunities(Array.isArray(joined) ? joined : [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const saved = (story: PublicStory) => setStories((was) => was?.map((s) => (s.id === story.id ? story : s)) ?? null)
  const deleted = (id: string) => setStories((was) => was?.filter((s) => s.id !== id) ?? null)
  const posted = (story: PublicStory) => setStories((was) => [story, ...(was ?? [])])

  return (
    <Screen>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <Title>Community</Title>
        {loading && !stories ? <Loading /> : error && !stories ? <Failure message={error ?? 'Nothing yet.'} onRetry={load} /> : (
          <FlatList
            data={stories ?? []}
            keyExtractor={(s) => s.id}
            refreshing={loading}
            onRefresh={load}
            ListHeaderComponent={
              <View style={styles.header}>
                <Text style={styles.muted}>Stories stay up for 24 hours. Join a Kolkata community, or share a story from your para.</Text>
                <Button label="Share your story" onPress={() => setComposing(true)} />
              </View>
            }
            ListEmptyComponent={<Text style={[styles.muted, styles.pad]}>No stories yet today. Yours can be the first.</Text>}
            renderItem={({ item }) => <StoryCard story={item} onSaved={saved} onDeleted={deleted} />}
            ListFooterComponent={
              communities.length ? (
                <View style={styles.communities}>
                  <Text style={styles.h2}>Communities</Text>
                  {communities.map((c) => (
                    <Pressable key={c._id} style={styles.community} disabled={!c.link} onPress={() => c.link && Linking.openURL(c.link!)}>
                      <Text style={styles.communityName}>{c.name}</Text>
                      {c.description ? <Text style={styles.muted} numberOfLines={2}>{c.description}</Text> : null}
                      {c.icon && platformNames[c.icon] ? <Text style={styles.meta}>{platformNames[c.icon]}</Text> : null}
                    </Pressable>
                  ))}
                </View>
              ) : undefined
            }
          />
        )}
        <StoryComposer visible={composing} onClose={() => setComposing(false)} onPosted={posted} />
      </SafeAreaView>
    </Screen>
  )
}

function StoryCard({ story, onSaved, onDeleted }: {
  story: PublicStory
  onSaved: (story: PublicStory) => void
  onDeleted: (id: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({ title: story.title, content: story.story, link: story.externalUrl ?? '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    if (!draft.title.trim()) return setError('Give your story a title.')
    if (!draft.content.trim()) return setError('Write a few words of your story.')
    setBusy(true)
    setError(null)
    try {
      const data = await api<{ story: PublicStory }>(`/stories/${encodeURIComponent(story.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ title: draft.title, story: draft.content, link: draft.link }),
      })
      onSaved(data.story)
      setEditing(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your changes didn’t save. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const remove = () => {
    Alert.alert('Delete this story?', 'It comes down straight away.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy(true)
          try {
            await api(`/stories/${encodeURIComponent(story.id)}`, { method: 'DELETE' }).catch((e) => {
              /* already gone is as good as deleted */
              if (e instanceof Error && 'status' in e && (e as { status: number }).status === 404) return null
              throw e
            })
            onDeleted(story.id)
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Your story wasn’t deleted. Try again.')
            setBusy(false)
          }
        },
      },
    ])
  }

  if (editing) {
    return (
      <View style={styles.story}>
        <TextInput
          style={styles.input}
          value={draft.title}
          onChangeText={(title) => setDraft((d) => ({ ...d, title }))}
          maxLength={TITLE_MAX}
          placeholder="Title"
          placeholderTextColor={colors.ash}
        />
        <TextInput
          style={[styles.input, styles.textarea]}
          value={draft.content}
          onChangeText={(content) => setDraft((d) => ({ ...d, content }))}
          maxLength={STORY_MAX}
          multiline
          placeholder="Your story"
          placeholderTextColor={colors.ash}
        />
        <TextInput
          style={styles.input}
          value={draft.link}
          onChangeText={(link) => setDraft((d) => ({ ...d, link }))}
          placeholder="A link, if there is one (optional)"
          placeholderTextColor={colors.ash}
          autoCapitalize="none"
          keyboardType="url"
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.row}>
          <Button label={busy ? 'Saving…' : 'Save'} onPress={save} disabled={busy} />
          <Pressable onPress={() => { setEditing(false); setError(null) }}><Text style={styles.link}>Cancel</Text></Pressable>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.story}>
      <Text style={styles.storyTitle}>{story.title}</Text>
      <Text style={styles.meta}>{postedAt(story.createdAt)}{story.editedAt ? ' · edited' : ''} · down in a day</Text>
      <Text style={styles.storyBody}>{story.story}</Text>
      {story.externalUrl ? (
        <Pressable onPress={() => Linking.openURL(story.externalUrl!)}>
          <Text style={styles.link} numberOfLines={1}>{story.externalUrl}</Text>
        </Pressable>
      ) : null}
      {story.mine ? (
        <View style={styles.row}>
          <Pressable onPress={() => { setDraft({ title: story.title, content: story.story, link: story.externalUrl ?? '' }); setEditing(true) }}>
            <Text style={styles.link}>Edit</Text>
          </Pressable>
          <Pressable onPress={remove} disabled={busy}><Text style={[styles.link, { color: colors.crimson }]}>Delete</Text></Pressable>
        </View>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  )
}

function StoryComposer({ visible, onClose, onPosted }: {
  visible: boolean
  onClose: () => void
  onPosted: (story: PublicStory) => void
}) {
  const [draft, setDraft] = useState({ title: '', content: '', link: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const post = async () => {
    if (!draft.title.trim()) return setError('Give your story a title.')
    if (!draft.content.trim()) return setError('Write a few words of your story.')
    setBusy(true)
    setError(null)
    try {
      const data = await api<{ story: PublicStory }>('/stories', {
        method: 'POST',
        body: JSON.stringify({ title: draft.title, story: draft.content, link: draft.link }),
      })
      onPosted(data.story)
      setDraft({ title: '', content: '', link: '' })
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your story didn’t post. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <Screen>
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
            <Text style={styles.h2}>Share your story</Text>
            <Text style={styles.muted}>It stays up for 24 hours, then it’s gone.</Text>
            <TextInput
              style={styles.input}
              value={draft.title}
              onChangeText={(title) => setDraft((d) => ({ ...d, title }))}
              maxLength={TITLE_MAX}
              placeholder="Title"
              placeholderTextColor={colors.ash}
            />
            <TextInput
              style={[styles.input, styles.textarea]}
              value={draft.content}
              onChangeText={(content) => setDraft((d) => ({ ...d, content }))}
              maxLength={STORY_MAX}
              multiline
              placeholder="What happened, where, when it’s on…"
              placeholderTextColor={colors.ash}
            />
            <TextInput
              style={styles.input}
              value={draft.link}
              onChangeText={(link) => setDraft((d) => ({ ...d, link }))}
              placeholder="A link, if there is one (optional)"
              placeholderTextColor={colors.ash}
              autoCapitalize="none"
              keyboardType="url"
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.row}>
              <Button label={busy ? 'Posting…' : 'Post it'} onPress={post} disabled={busy} />
              <Pressable onPress={onClose}><Text style={styles.link}>Not now</Text></Pressable>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Screen>
    </Modal>
  )
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  pad: { paddingHorizontal: 16 },
  muted: { color: colors.ash, fontSize: 14 },
  meta: { color: colors.taxi, fontSize: 12, marginTop: 2 },
  h2: { color: colors.pop, fontSize: 20, fontWeight: '700', marginTop: 8 },
  story: { backgroundColor: colors.slate, borderRadius: 16, marginHorizontal: 16, marginBottom: 12, padding: 14, gap: 8 },
  storyTitle: { color: colors.pop, fontSize: 17, fontWeight: '600' },
  storyBody: { color: colors.pearl, fontSize: 15, lineHeight: 22 },
  link: { color: colors.taxi, fontSize: 14 },
  error: { color: colors.crimson, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 4 },
  input: { backgroundColor: colors.ink, color: colors.pop, borderRadius: 12, padding: 12, fontSize: 15 },
  textarea: { minHeight: 120, textAlignVertical: 'top' },
  communities: { paddingHorizontal: 16, paddingVertical: 8, gap: 10 },
  community: { backgroundColor: colors.slate, borderRadius: 16, padding: 14, gap: 4 },
  communityName: { color: colors.pop, fontSize: 16, fontWeight: '600' },
})
