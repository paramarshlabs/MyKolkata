import { Image } from 'expo-image'
import { useState } from 'react'
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { colors, radius } from '../../lib/theme'
import { T } from '../kit/T'

/*
 * A story's link, the twin of frontend/app/(main)/community/StoryMedia.tsx and
 * lib/stories/media.ts. Images (and public Drive files) show straight from
 * their host. Instagram and X posts are iframes on the web; without a webview
 * here they open in the provider's app instead. Anything else is a link.
 *
 * Parsed with patterns rather than URL(): React Native's URL has no hostname.
 */

type Media =
  | { kind: 'image'; src: string; url: string }
  | { kind: 'post'; url: string }
  | { kind: 'link'; url: string }

const DRIVE_ID = /^[A-Za-z0-9_-]{10,}$/

function resolve(value: string | null): Media | null {
  const m = value?.trim().match(/^(https?):\/\/([^/?#:]+)(?::\d+)?([^?#]*)(\?[^#]*)?/i)
  if (!m || !value) return null
  const host = m[2].toLowerCase()
  const path = m[3] || '/'
  const query = m[4] ?? ''
  const on = (...domains: string[]) => domains.some((d) => host === d || host.endsWith(`.${d}`))

  if (on('drive.google.com', 'docs.google.com')) {
    const id = path.match(/\/file\/d\/([^/]+)/)?.[1] ?? query.match(/[?&]id=([^&]+)/)?.[1]
    /* Google's public thumbnail endpoint: serves the file only if it is shared publicly */
    if (id && DRIVE_ID.test(id)) return { kind: 'image', src: `https://drive.google.com/thumbnail?id=${id}&sz=w1600`, url: value }
  }
  if (on('instagram.com') && /\/(p|reel|tv)\/[A-Za-z0-9_-]{5,40}/.test(path)) return { kind: 'post', url: value }
  if (on('x.com', 'twitter.com') && /\/status(?:es)?\/\d{5,25}/.test(path)) return { kind: 'post', url: value }
  if (/\.(jpe?g|png|gif|webp|avif)$/i.test(path)) return { kind: 'image', src: value, url: value }
  return { kind: 'link', url: value }
}

export function StoryMedia({ url }: { url: string | null }) {
  const [failed, setFailed] = useState(false)
  const [ratio, setRatio] = useState(4 / 3)
  const media = resolve(url)
  if (!media) return null

  const link = (label: string) => (
    <Pressable accessibilityRole="link" onPress={() => Linking.openURL(media.url)} hitSlop={8}>
      {({ pressed }) => <T style={[s.link, pressed && { color: colors.taxi }]}>{label}</T>}
    </Pressable>
  )

  if (media.kind === 'link' || failed) return <View style={s.media}>{link('View link')}</View>
  if (media.kind === 'post') return <View style={s.media}>{link('Open original')}</View>

  return (
    <View style={s.media}>
      <Image
        source={{ uri: media.src }}
        style={[s.img, { aspectRatio: ratio }]}
        contentFit="contain"
        onLoad={(e) => e.source.width && e.source.height && setRatio(Math.max(0.6, e.source.width / e.source.height))}
        onError={() => setFailed(true)}
      />
      {link('Open original')}
    </View>
  )
}

const s = StyleSheet.create({
  media: { gap: 8, alignItems: 'flex-start' },
  img: { width: '100%', maxHeight: 520, borderRadius: radius.md, backgroundColor: colors.slate },
  link: { fontSize: 14, letterSpacing: 0.21, color: colors.pearl, textDecorationLine: 'underline' },
})
