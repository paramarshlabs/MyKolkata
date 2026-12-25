import { useState, type ReactNode } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { api, ApiError } from '../../lib/api'
import { colors, radius, shadow } from '../../lib/theme'
import { Btn, Field } from '../kit/controls'
import { T } from '../kit/T'
import { StoryMedia } from './StoryMedia'

/* One story on the wall, and the fields a story is written in. Twin of the
   StoryCard and form in web/app/(main)/community/CommunityClient.tsx. */

export const TITLE_MAX = 120
export const STORY_MAX = 2000
const URL_MAX = 2048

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

export type Draft = { title: string; content: string; link: string }

/* when a story was posted, on the Kolkata clock */
function postedAt(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  })
}

/* the server would refuse a field of spaces */
export function blankField(draft: Draft): string | null {
  if (!draft.title.trim()) return 'Give your story a title.'
  if (!draft.content.trim()) return 'Write a few words of your story.'
  return null
}

/* .mk-panel: Ink, a faint hairline, radius 20, the card shadow */
export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.panel, style]}>{children}</View>
}

/* how much room is left, said quietly and only when it starts to matter */
function Counter({ value, max }: { value: string; max: number }) {
  const left = max - value.length
  return (
    <T variant="meta" style={{ marginTop: 6 }} color={left <= max * 0.1 ? colors.taxi : undefined}>
      {left <= max * 0.25 ? `${left} characters left` : `Up to ${max} characters`}
    </T>
  )
}

function Label({ children }: { children: string }) {
  return <T variant="caption" style={{ marginBottom: 8 }}>{children}</T>
}

/* Title, story and link, each with its .mk-label above */
export function StoryFields({ draft, onChange, titlePlaceholder }: { draft: Draft; onChange: (d: Draft) => void; titlePlaceholder?: string }) {
  return (
    <>
      <View>
        <Label>Title</Label>
        <Field value={draft.title} onChangeText={(title) => onChange({ ...draft, title })} maxLength={TITLE_MAX} placeholder={titlePlaceholder} />
        <Counter value={draft.title} max={TITLE_MAX} />
      </View>
      <View>
        <Label>Your story</Label>
        <Field value={draft.content} onChangeText={(content) => onChange({ ...draft, content })} maxLength={STORY_MAX} multiline />
        <Counter value={draft.content} max={STORY_MAX} />
      </View>
      <View>
        <Label>A link, if there is one</Label>
        <Field
          value={draft.link}
          onChangeText={(link) => onChange({ ...draft, link })}
          placeholder="https://"
          maxLength={URL_MAX}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
      </View>
    </>
  )
}

export function FormError({ children }: { children: string | null }) {
  return children ? <T variant="caption" color={colors.taxi} accessibilityRole="alert">{children}</T> : null
}

/* Its author can edit it in place or delete it; an edit never moves the
   24 hours, which run from the first post. */
export function StoryCard({ story, onSaved, onDeleted, onBlocked }: {
  story: PublicStory
  onSaved: (story: PublicStory) => void
  onDeleted: (id: string) => void
  onBlocked: () => void
}) {
  const [mode, setMode] = useState<'view' | 'edit' | 'confirm'>('view')
  const [draft, setDraft] = useState<Draft>({ title: story.title, content: story.story, link: story.externalUrl ?? '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [blocking, setBlocking] = useState(false)
  const [reported, setReported] = useState(false)

  const switchTo = (next: typeof mode) => {
    if (next === 'edit') setDraft({ title: story.title, content: story.story, link: story.externalUrl ?? '' })
    setError(null)
    setMode(next)
  }

  const save = async () => {
    const blank = blankField(draft)
    if (blank) return setError(blank)
    setBusy(true)
    setError(null)
    try {
      const data = await api<{ story: PublicStory }>(`/stories/${encodeURIComponent(story.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ title: draft.title, story: draft.content, link: draft.link }),
      })
      onSaved(data.story)
      setMode('view')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your changes didn’t save. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    setError(null)
    try {
      /* already gone is as good as deleted */
      await api(`/stories/${encodeURIComponent(story.id)}`, { method: 'DELETE' }).catch((e) => {
        if (e instanceof ApiError && e.status === 404) return null
        throw e
      })
      onDeleted(story.id)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your story wasn’t deleted. Try again.')
      setBusy(false)
    }
  }

  /* someone else's story: put it in front of a person, or stop seeing its writer */
  const flag = async (action: 'report' | 'block') => {
    setBusy(true)
    setError(null)
    try {
      /* gone already: nothing left to do about it */
      await api(`/stories/${encodeURIComponent(story.id)}/${action}`, { method: 'POST' }).catch((e) => {
        if (e instanceof ApiError && e.status === 404) return null
        throw e
      })
      if (action === 'block') onBlocked()
      else setReported(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t go through. Try again.')
    } finally {
      setBusy(false)
    }
  }

  if (mode === 'edit') {
    return (
      <Panel style={{ gap: 12 }}>
        <StoryFields draft={draft} onChange={setDraft} />
        <T variant="caption">Editing doesn&apos;t add time: this story still leaves 24 hours after you first posted it.</T>
        <FormError>{error}</FormError>
        <View style={s.actions}>
          <Btn label={busy ? 'Saving…' : 'Save changes'} onPress={save} disabled={busy} />
          <Btn kind="text" label="Cancel" onPress={() => switchTo('view')} disabled={busy} />
        </View>
      </Panel>
    )
  }

  return (
    <Panel style={{ gap: 12 }}>
      <T variant="h3" noBn>{story.title}</T>
      <T variant="meta">{postedAt(story.createdAt)}{story.editedAt ? ', edited' : ''}</T>
      <T variant="body" noBn>{story.story}</T>
      <StoryMedia url={story.externalUrl} />
      {story.mine ? (mode === 'confirm' ? (
        <View style={s.confirm} accessibilityLabel="Delete this story?">
          <T variant="caption">Delete this story? This can&apos;t be undone.</T>
          <View style={s.actions}>
            <Btn label={busy ? 'Deleting…' : 'Delete story'} onPress={remove} disabled={busy} />
            <Btn kind="text" label="Keep it" onPress={() => switchTo('view')} disabled={busy} />
          </View>
        </View>
      ) : (
        <View style={s.actions}>
          <Btn kind="text" label="Edit" onPress={() => switchTo('edit')} />
          <Btn kind="text" label="Delete" onPress={() => switchTo('confirm')} />
        </View>
      )) : null}
      {!story.mine ? (blocking ? (
        <View style={s.confirm} accessibilityLabel="Block this writer?">
          <T variant="caption">Block this writer? You won&apos;t see their stories again, and they won&apos;t be told.</T>
          <View style={s.actions}>
            <Btn label="Block writer" onPress={() => void flag('block')} disabled={busy} />
            <Btn kind="text" label="Cancel" onPress={() => setBlocking(false)} disabled={busy} />
          </View>
        </View>
      ) : (
        <View style={s.actions}>
          {reported
            ? <T variant="caption">Reported. A person will look at it.</T>
            : <Btn kind="text" label="Report" onPress={() => void flag('report')} disabled={busy} />}
          <Btn kind="text" label="Block writer" onPress={() => setBlocking(true)} />
        </View>
      )) : null}
      <FormError>{error}</FormError>
    </Panel>
  )
}

const s = StyleSheet.create({
  panel: {
    padding: 20, borderWidth: 1, borderColor: 'rgba(242,241,237,0.08)', borderRadius: radius.lg,
    backgroundColor: colors.ink, ...shadow.card,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  confirm: { gap: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.12)' },
})
