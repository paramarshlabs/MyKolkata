import { Image } from 'expo-image'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { ProfilePujo } from '../../components/profile/ProfilePujo'
import { ownPhotoKey, pickAndUploadPhoto, resetPhoto } from '../../components/profile/photo'
import { Rosette } from '../../components/profile/Sigil'
import { Sprig } from '../../components/kit/brand'
import { Btn } from '../../components/kit/controls'
import { T } from '../../components/kit/T'
import { Page } from '../../components/shell/Page'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { API_URL } from '../../lib/env'
import { supabase } from '../../lib/supabase'
import { colors, edge, fonts, shadow } from '../../lib/theme'

/*
 * Who you are here, and the account underneath — the twin of
 * web/app/(main)/profile/ProfileClient.tsx (styles/Profile.module.css at
 * phone width). Reached from the account menu; the session is the account.
 */

const DAY = 1000 * 60 * 60 * 24

export default function Profile() {
  const { session, signOut } = useAuth()
  const [now] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [photoNote, setPhotoNote] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<'no' | 'confirm' | 'busy'>('no')
  const [deleteError, setDeleteError] = useState<string | null>(null)

  async function deleteAccount() {
    setDeleting('busy')
    setDeleteError(null)
    try {
      await api('/profile', { method: 'DELETE' })
      /* the account is gone, so only this phone's copy of the session is left to drop */
      await supabase.auth.signOut({ scope: 'local' })
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Your account wasn’t deleted. Try again.')
      setDeleting('confirm')
    }
  }

  const user = session?.user
  const meta = (user?.user_metadata ?? {}) as Record<string, string | undefined>
  const fullName = meta.full_name || meta.name || null
  const email = user?.email ?? null
  const own = ownPhotoKey(user?.app_metadata?.photo)
  /* their own photo comes through the API with the bearer token; Google's straight from Google */
  const photo = own && API_URL
    ? { uri: `${API_URL}/api/profile/photo?v=${encodeURIComponent(own.replace(/\.jpg$/, ''))}`, headers: { Authorization: `Bearer ${session?.access_token ?? ''}` } }
    : meta.avatar_url || meta.picture ? { uri: (meta.avatar_url || meta.picture)! } : null
  const daysWithUs = user?.created_at ? Math.floor((now - new Date(user.created_at).getTime()) / DAY) : 0

  async function changePhoto(action: () => Promise<boolean | void>, done: string) {
    setBusy(true)
    setPhotoNote(null)
    try {
      if ((await action()) !== false) setPhotoNote(done)
    } catch (e) {
      setPhotoNote(e instanceof Error ? e.message : 'That didn’t go through. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page>
      <View style={{ paddingHorizontal: edge }}>
        <View style={s.photo}>
          <View style={s.avatar}>
            {photo
              ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={fullName ? `${fullName}'s profile photo` : 'Your profile photo'} />
              : <Rosette height={72} />}
          </View>
          <View style={s.photoActions}>
            <Btn kind="secondary" small label={busy ? 'Saving…' : 'Change photo'} disabled={busy}
              onPress={() => void changePhoto(pickAndUploadPhoto, 'New photo in. It goes on your Pujo card too.')} />
            {own ? (
              <Btn kind="text" label="Use Google photo" disabled={busy}
                onPress={() => void changePhoto(resetPhoto, 'Back to your Google photo.')} />
            ) : null}
          </View>
          {photoNote ? <T variant="meta" style={{ textAlign: 'center' }} accessibilityRole="alert">{photoNote}</T> : null}
        </View>

        <View style={{ marginTop: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Sprig size={40} />
            {fullName ? <T variant="h1" noBn style={{ flex: 1 }}>{fullName}</T> : <T variant="h1" style={{ flex: 1 }}>Your profile</T>}
          </View>
          <T variant="bodyLg" noBn={!!email} color={colors.ash} style={{ marginTop: 8 }}>{email || 'Kolkata explorer'}</T>
          <View style={s.tags}>
            {user?.email_confirmed_at ? <Tag>Email verified</Tag> : null}
            <Tag>Kolkata explorer</Tag>
          </View>
        </View>

        <View style={s.stats}>
          <Stat label="Days with us" value={String(daysWithUs)} />
          <Stat label="Ways to reach you" value={email ? '1' : '0'} />
          <Stat label="Account" value="Active" />
        </View>

        <ProfilePujo />

        <View style={s.manage}>
          <T variant="h2">Your account</T>
          <T variant="body" color={colors.ash} style={{ marginTop: 12 }}>
            Your name comes from your Google account. So does your photo, until you put up one of your own above. Either way, it goes on the Pujo card you share.
          </T>
          <View style={s.account}>
            <View style={s.rows}>
              <View style={s.row}>
                <T variant="meta" style={s.rowLabel}>Signed in with</T>
                <T variant="body" noBn style={{ flex: 1 }}>Google</T>
              </View>
              {email ? (
                <View style={s.row}>
                  <T variant="meta" style={s.rowLabel}>Email</T>
                  <T variant="body" noBn style={{ flex: 1 }}>{email}</T>
                </View>
              ) : null}
            </View>
            <Btn kind="secondary" label="Sign out" onPress={() => void signOut()} />
            {deleting === 'no' ? (
              <Btn kind="text" label="Delete account" onPress={() => setDeleting('confirm')} />
            ) : (
              <View style={{ gap: 16, alignItems: 'flex-start' }} accessibilityLabel="Delete your account?">
                <T variant="caption">Delete your account? Your profile, photo, stories, dating card and saved Pujo are deleted for good. This can&apos;t be undone.</T>
                <Btn label={deleting === 'busy' ? 'Deleting…' : 'Delete my account'} onPress={() => void deleteAccount()} disabled={deleting === 'busy'} />
                <Btn kind="text" label="Keep it" onPress={() => setDeleting('no')} disabled={deleting === 'busy'} />
                {deleteError ? <T variant="caption" color={colors.taxi} accessibilityRole="alert">{deleteError}</T> : null}
              </View>
            )}
          </View>
        </View>
      </View>
    </Page>
  )
}

/* .mk-tag */
function Tag({ children }: { children: string }) {
  return (
    <View style={s.tag}>
      <T style={s.tagText}>{children}</T>
    </View>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.stat}>
      <T variant="meta">{label}</T>
      <T style={s.statValue}>{value}</T>
    </View>
  )
}

const s = StyleSheet.create({
  photo: { alignSelf: 'flex-start', alignItems: 'center', gap: 12, maxWidth: 220 },
  avatar: {
    width: 96, height: 96, borderRadius: 48, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.ink, borderWidth: 1, borderColor: 'rgba(242,241,237,0.12)', ...shadow.card,
  },
  photoActions: { alignItems: 'center', gap: 4 },
  tags: { marginTop: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(242,241,237,0.08)' },
  tagText: { fontSize: 12.5, lineHeight: 17.5, letterSpacing: 0.25, color: colors.pearl },
  stats: { marginTop: 48, gap: 24 },
  stat: { paddingTop: 16, borderTopWidth: 1, borderTopColor: 'rgba(242,241,237,0.12)' },
  statValue: { marginTop: 8, fontFamily: fonts.display, fontSize: 36, lineHeight: 36, letterSpacing: -1.44, color: colors.white, fontVariant: ['tabular-nums'] },
  manage: { paddingTop: 64 },
  account: { marginTop: 32, gap: 16, alignItems: 'flex-start' },
  /* a two-column list: the label column as wide as its longest label */
  rows: { gap: 12, alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 32 },
  rowLabel: { width: 96 },
})
