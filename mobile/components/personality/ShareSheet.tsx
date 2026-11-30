import { useState } from 'react'
import { Linking, Modal, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native'
import { API_URL } from '../../lib/env'
import { PREFERENCE_FLOW } from '../../lib/personality/config'
import { BADGE_LABELS, CONTENT, PALETTES, aName } from '../../lib/personality/content'
import { encodeCard, type ShareCard } from '../../lib/personality/token'
import { colors, fonts, shadow } from '../../lib/theme'
import { Btn, Chip, Field, IconBtn } from '../kit/controls'
import { T } from '../kit/T'
import { Tagline } from './bits'
import { Sigil } from './Sigil'

export type ShareMode = 'card' | 'compare' | 'guess'

const AGE = PREFERENCE_FLOW.find((q) => q.id === 'pref_age')!

/*
 * Everything leaves from here, and only after the age question: under 18,
 * no links (frontend/components/pujo-personality/ShareSheet.tsx). The web
 * draws the card on a canvas and shares the PNG; here the card is shown as a
 * view and the share sheet carries the words and the link.
 */
export function ShareSheet({ mode, card, age, onAge, onClose }: {
  mode: ShareMode; card: ShareCard; age: string | null; onAge: (band: string) => void; onClose: () => void
}) {
  const minor = age === 'under_18'
  const token = encodeCard(card)
  const link = mode === 'guess' ? `${API_URL}/experience/guess/${token}` : `${API_URL}/experience/you/${token}`
  const [text, setText] = useState(mode === 'guess'
    ? 'Guess my Pujo. Nine ways to do it. Which one is mine?'
    : mode === 'compare'
      ? `I'm ${aName(card.primary)}. Which Pujo are you? Take it and see how our Pujos fit.`
      : `Turns out I'm ${aName(card.primary)}. Which Pujo are you?`)
  const [note, setNote] = useState<string | null>(null)
  const message = `${text} ${link}`
  const heading = mode === 'guess' ? 'Guess my Pujo' : mode === 'compare' ? 'Compare with a friend' : 'Share your Pujo'

  const share = async () => {
    try {
      await Share.share(minor ? { message: text } : { message })
    } catch {
      setNote('That didn’t go through. Try again in a moment.')
    }
  }
  const whatsapp = () => Linking.openURL(`https://wa.me/?text=${encodeURIComponent(message)}`)

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose}>
        <Pressable style={s.modal} onPress={() => {}}>
          <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
            <View style={s.head}>
              <T variant="h3">{heading}</T>
              <IconBtn icon="close" label="Close" bare onPress={onClose} />
            </View>
            {!age ? (
              <View style={s.body}>
                <T variant="body">One thing first. {AGE.prompt.replace(':', '?')}</T>
                <T variant="caption">We ask before anything leaves your phone. Under 18, your Pujo stays on your phone: a picture to keep, and no links.</T>
                <View style={s.chips}>{AGE.options.map((o) => <Chip key={o.id} label={o.text} onPress={() => onAge(o.id)} />)}</View>
              </View>
            ) : minor && mode !== 'card' ? (
              <View style={s.body}>
                <T variant="body">Links are for 18 and over. Save your card to your phone instead, and show it to whoever you like.</T>
              </View>
            ) : mode === 'card' ? (
              <View style={s.body}>
                <CardPreview card={card} />
                {minor ? <T variant="caption">Take a screenshot to keep it on your phone.</T> : null}
                <View style={s.actions}>
                  <Btn label="Share" arrow onPress={share} />
                  {!minor ? <Btn label="WhatsApp" kind="secondary" onPress={whatsapp} /> : null}
                </View>
                {!minor ? (
                  <>
                    <T style={[s.label, { marginTop: 20 }]}>Caption</T>
                    <Field value={text} onChangeText={setText} multiline style={{ minHeight: 88 }} />
                  </>
                ) : null}
              </View>
            ) : (
              <View style={s.body}>
                <T variant="body">
                  {mode === 'guess'
                    ? 'Send this to a friend. They pick one of the nine, then find out. They’ll be wrong.'
                    : 'Send this to a friend. When they finish theirs, you both see how your Pujos fit.'}
                </T>
                <T style={[s.label, { marginTop: 16 }]}>Message</T>
                <Field value={text} onChangeText={setText} multiline style={{ minHeight: 88 }} />
                <T noBn style={s.link} selectable>{link}</T>
                <View style={s.actions}>
                  <Btn label="Send" arrow onPress={share} />
                  <Btn label="WhatsApp" kind="secondary" onPress={whatsapp} />
                </View>
              </View>
            )}
            {note ? <T variant="caption" style={{ marginTop: 16 }}>{note}</T> : null}
            {age && !minor ? (
              <T variant="meta" style={{ marginTop: 16 }}>
                A link carries your archetype and your Pujo DNA, and nothing else: no name, no answers. It is not stored on our side, so it keeps working after you delete your Pujo here.
              </T>
            ) : null}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

/* the card, as a view: the archetype's ground, the sigil, the names, the tagline, the badges */
function CardPreview({ card }: { card: ShareCard }) {
  const content = CONTENT[card.primary]
  const palette = PALETTES[card.primary]
  return (
    <View style={[s.card, { backgroundColor: palette.ground }]}>
      <Sigil id={card.primary} size={88} colours={palette.sigil} />
      <T bn noBn style={{ marginTop: 16, fontSize: 34, lineHeight: 48, color: palette.text }}>{content.bn}</T>
      <T noBn style={{ fontFamily: fonts.display, fontSize: 26, lineHeight: 28, letterSpacing: -0.8, color: palette.text }}>{content.name}</T>
      <Tagline id={card.primary} palette={palette} indent={false} style={{ marginTop: 18 }} />
      {card.badges.length ? (
        <View style={[s.chips, { marginTop: 16 }]}>
          {card.badges.map((b) => (
            <View key={b} style={[s.badge, { borderColor: palette.tone === 'paper' ? 'rgba(13,16,18,0.26)' : 'rgba(242,241,237,0.26)' }]}>
              <T style={{ fontSize: 12, color: palette.body }}>{BADGE_LABELS[b]}</T>
            </View>
          ))}
        </View>
      ) : null}
      <T noBn style={{ marginTop: 20, fontSize: 12, letterSpacing: 2, color: palette.muted }}>MY KOLKATA</T>
    </View>
  )
}

const s = StyleSheet.create({
  backdrop: { flex: 1, padding: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(10,13,14,0.72)' },
  modal: {
    width: '100%', maxWidth: 480, maxHeight: '100%', borderWidth: 1, borderColor: 'rgba(242,241,237,0.1)', borderRadius: 28,
    backgroundColor: colors.ink, ...shadow.panel, overflow: 'hidden',
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  body: { marginTop: 16, gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  label: { fontSize: 14, letterSpacing: 0.21, color: colors.ash },
  link: { fontSize: 13, color: colors.ash },
  card: { padding: 24, borderRadius: 12, ...shadow.card },
  badge: { paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1 },
})
