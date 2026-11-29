/* Only EXPO_PUBLIC_* values exist in the bundle, so only public values belong here. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '')
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? ''
export const SUPABASE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ''
export const configured = Boolean(API_URL && SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY)
