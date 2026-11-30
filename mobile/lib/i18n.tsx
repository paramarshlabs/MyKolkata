import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

/*
 * Bengali as a switch, not a rewrite — the native twin of the web's
 * LanguageProvider. Screens keep writing English; the kit's <T> (and
 * useT() for placeholders and labels) swap in the Bengali from the web's own
 * dictionary (lib/i18n/bn.ts, copied verbatim from frontend/lib/i18n/bn.ts).
 * Text it has no Bengali for stays English. Pass noBn to <T> to opt out.
 */

export type Lang = 'en' | 'bn'
const STORAGE_KEY = 'mk.lang'

const norm = (s: string) => s.replace(/\s+/g, ' ').replace(/[‘’]/g, "'").trim()
let EXACT: Map<string, string> | null = null
let LOWER: Map<string, string> | null = null

function load() {
  if (EXACT) return
  // required lazily: ~110 KB that English readers never need
  const { BN } = require('./i18n/bn') as { BN: Record<string, string> }
  EXACT = new Map()
  LOWER = new Map()
  for (const [en, bn] of Object.entries(BN)) {
    EXACT.set(norm(en), bn)
    if (!LOWER.has(norm(en).toLowerCase())) LOWER.set(norm(en).toLowerCase(), bn)
  }
}

/* the web's lookup(): exact, then case-insensitive, keeping surrounding whitespace */
export function toBengali(value: string): string {
  load()
  const key = norm(value)
  if (!key || !/[a-z]/i.test(key)) return value
  const bn = EXACT!.get(key) ?? LOWER!.get(key.toLowerCase())
  if (!bn) return value
  const [, lead, , trail] = value.match(/^(\s*)([\s\S]*?)(\s*)$/)!
  return lead + bn + trail
}

type LanguageState = { lang: Lang; toggle: () => void; t: (english: string) => string }
const LanguageContext = createContext<LanguageState>({ lang: 'en', toggle: () => {}, t: (s) => s })

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('en')

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((v) => v === 'bn' && setLang('bn')).catch(() => {})
  }, [])

  const toggle = useCallback(() => {
    setLang((current) => {
      const next = current === 'bn' ? 'en' : 'bn'
      AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {})
      return next
    })
  }, [])

  const t = useCallback((english: string) => (lang === 'bn' ? toBengali(english) : english), [lang])
  const value = useMemo(() => ({ lang, toggle, t }), [lang, toggle, t])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export const useLanguage = () => useContext(LanguageContext)
/* for strings that aren't <T> children: placeholders, accessibility labels, alerts */
export const useT = () => useContext(LanguageContext).t
