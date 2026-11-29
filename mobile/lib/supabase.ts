import { createClient } from '@supabase/supabase-js'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './env'

/*
 * The same Supabase project as the Next.js app, but the session lives in the
 * device's keychain/keystore (Expo SecureStore) instead of cookies.
 *
 * SecureStore caps a value around 2 KB on some platforms and a Supabase session
 * is larger, so it is split into chunks. On web (no SecureStore) it falls back
 * to localStorage, which is only for the Expo web build and local dev.
 */
const CHUNK = 1800

const webStore = {
  getItem: async (k: string) => (typeof localStorage === 'undefined' ? null : localStorage.getItem(k)),
  setItem: async (k: string, v: string) => void localStorage?.setItem(k, v),
  removeItem: async (k: string) => void localStorage?.removeItem(k),
}

const nativeStore = {
  async getItem(key: string) {
    const count = Number(await SecureStore.getItemAsync(`${key}.n`))
    if (!count) return null
    const parts: string[] = []
    for (let i = 0; i < count; i++) {
      const part = await SecureStore.getItemAsync(`${key}.${i}`)
      if (part === null) return null
      parts.push(part)
    }
    return parts.join('')
  },
  async setItem(key: string, value: string) {
    await nativeStore.removeItem(key)
    const count = Math.ceil(value.length / CHUNK)
    for (let i = 0; i < count; i++) await SecureStore.setItemAsync(`${key}.${i}`, value.slice(i * CHUNK, (i + 1) * CHUNK))
    await SecureStore.setItemAsync(`${key}.n`, String(count))
  },
  async removeItem(key: string) {
    const count = Number(await SecureStore.getItemAsync(`${key}.n`)) || 0
    for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(`${key}.${i}`)
    await SecureStore.deleteItemAsync(`${key}.n`)
  },
}

export const supabase = createClient(SUPABASE_URL || 'http://localhost', SUPABASE_PUBLISHABLE_KEY || 'missing', {
  auth: {
    storage: Platform.OS === 'web' ? webStore : nativeStore,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
})
