import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { CONTENT, pairCopy, peopleFor, sentence } from '../../lib/personality/content'
import type { ArchetypeId } from '../../lib/personality/types'
import { colors, edge, fonts } from '../../lib/theme'
import { T } from '../kit/T'
import { Band, SectionHead } from './bits'
import { Sigil } from './Sigil'

/* The story, in light mode (".paper .resultStory"): the philosophy, then the lore on request. */
export function StoryBand({ id, voice }: { id: ArchetypeId; voice: 'you' | 'they' }) {
  const content = CONTENT[id]
  const [open, setOpen] = useState(false)
  return (
    <View style={s.paper}>
      <T style={s.paperTitle}>{voice === 'you' ? 'Your story' : 'The story'}</T>
      <T style={s.paperLede}>{content.philosophy}</T>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ pressed }) => [s.toggle, pressed && { borderBottomColor: colors.obsidian }]}>
        {({ pressed }) => <T style={[s.toggleText, pressed && { color: colors.obsidian }]}>{open ? 'Close the story' : 'Read the full story'}</T>}
      </Pressable>
      {open ? (
        <View>
          {content.lore.map((para) => <T key={para.slice(0, 32)} style={s.paperBody}>{para}</T>)}
          <View style={s.lightShadow}>
            <View>
              <T style={s.paperLabel}>{voice === 'you' ? 'At your best' : 'At their best'}</T>
              <T style={s.lsText}>{sentence(content.light)}</T>
            </View>
            <View>
              <T style={s.paperLabel}>{voice === 'you' ? 'At your worst' : 'At their worst'}</T>
              <T style={s.lsText}>{sentence(content.shadow)}</T>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  )
}

const KINDS = [['kin', 'The same Pujo'], ['complement', 'A good fit'], ['spark', 'The fun kind of opposite']] as const

/* Who to go with: the kin, the good fits and the fun opposite, on a Bordeaux band */
export function PeopleBand({ id, voice }: { id: ArchetypeId; voice: 'you' | 'they' }) {
  const router = useRouter()
  const people = peopleFor(id)
  return (
    <Band kind="deep">
      <SectionHead
        title={voice === 'you' ? 'Your people' : 'Their people'}
        lede={voice === 'you' ? 'Who to go with, and who will make it interesting.' : undefined}
      />
      <View style={s.people}>
        {KINDS.flatMap(([kind, label]) => people[kind].map((other) => (
          <Pressable
            key={other}
            accessibilityRole="link"
            onPress={() => router.push(`/experience/archetype/${other}` as never)}
            style={({ pressed }) => [s.person, pressed && { backgroundColor: '#300c12' }]}
          >
            {({ pressed }) => (
              <>
                <Sigil id={other} size={48} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T style={[s.personKind, pressed && { color: colors.taxi }]}>{label}</T>
                  <T noBn style={s.personName}>{CONTENT[other].name}</T>
                  <T style={s.personLine}>{pairCopy(id, other).headline}</T>
                </View>
              </>
            )}
          </Pressable>
        )))}
      </View>
    </Band>
  )
}

const s = StyleSheet.create({
  paper: { backgroundColor: colors.pearl, paddingVertical: 52, paddingHorizontal: edge },
  paperTitle: { fontFamily: fonts.display, fontSize: 30, lineHeight: 31.5, letterSpacing: -0.9, color: colors.obsidian },
  paperLede: { marginTop: 24, fontFamily: fonts.display, fontSize: 21, lineHeight: 29.4, letterSpacing: -0.1, color: colors.ruby },
  toggle: { alignSelf: 'flex-start', marginTop: 24, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.ruby },
  toggleText: { fontSize: 16, lineHeight: 20, color: colors.ruby },
  paperBody: { marginTop: 24, fontSize: 16, lineHeight: 27.5, color: colors.obsidian },
  lightShadow: { gap: 16, marginTop: 48, paddingTop: 24, borderTopWidth: 1, borderTopColor: 'rgba(13,16,18,0.14)' },
  paperLabel: { marginBottom: 4, fontSize: 13, lineHeight: 18, letterSpacing: 0.26, color: 'rgba(13,16,18,0.66)' },
  lsText: { fontSize: 16, lineHeight: 25.6, color: colors.obsidian },
  people: { marginTop: 48, gap: 16 },
  person: { flexDirection: 'row', gap: 16, alignItems: 'flex-start', padding: 24, borderRadius: 12, backgroundColor: colors.bordeauxDeep },
  personKind: { fontSize: 13, lineHeight: 18, letterSpacing: 0.26, color: colors.ash },
  personName: { marginTop: 2, fontFamily: fonts.display, fontSize: 22, lineHeight: 26.4, color: colors.white },
  personLine: { marginTop: 6, fontSize: 15, lineHeight: 22.5, color: colors.pearl },
})
