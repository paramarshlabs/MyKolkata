import * as ImageManipulator from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { api } from '../../lib/api'
import { supabase } from '../../lib/supabase'

/*
 * A profile photo of your own — the native twin of frontend/lib/profile/
 * photoClient.ts. Redrawn on this phone before it goes anywhere: a centred
 * square, at most 640px, a fresh JPEG (EXIF, GPS and the rest drop off in the
 * redraw). The server strips again anyway. Limits as lib/profile/photo.ts.
 */

const EDGE = 640
const MIN_EDGE = 160
const QUALITY = 0.88

/* where the account keeps a photo of its own (app_metadata.photo, server-written) */
const KEY = /^[0-9a-f-]{36}\.jpg$/
export const ownPhotoKey = (value: unknown): string | null => (typeof value === 'string' && KEY.test(value) ? value : null)

/* the account's new app_metadata.photo is in a fresh token, not the old one */
const reread = () => supabase.auth.refreshSession().then(() => undefined)

/* false if the person backed out of the picker */
export async function pickAndUploadPhoto(): Promise<boolean> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!perm.granted) throw new Error('Photos need your say-so. Allow it in Settings.')
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, allowsEditing: true, aspect: [1, 1] })
  const asset = picked.assets?.[0]
  if (picked.canceled || !asset) return false

  const side = Math.min(asset.width, asset.height)
  if (side < MIN_EDGE) throw new Error('That photo’s too small. Try a bigger one.')
  const edge = Math.min(EDGE, side)
  const square = await ImageManipulator.manipulateAsync(
    asset.uri,
    [
      { crop: { originX: (asset.width - side) / 2, originY: (asset.height - side) / 2, width: side, height: side } },
      { resize: { width: edge, height: edge } },
    ],
    { compress: QUALITY, format: ImageManipulator.SaveFormat.JPEG },
  )

  const form = new FormData()
  form.append('photo', { uri: square.uri, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob)
  await api('/profile/photo', { method: 'POST', body: form })
  await reread()
  return true
}

/* back to the Google photo */
export async function resetPhoto(): Promise<void> {
  await api('/profile/photo', { method: 'DELETE' })
  await reread()
}
