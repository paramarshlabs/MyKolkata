import * as Location from 'expo-location'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { AreaSummary, ClientIndex, ClientPujo, LatLng, Station } from './lib'
import { buildSearchIndex, type SearchIndex } from './search'

/* ==========================================================================
   Everything the Pujo screen shares (the web's PujoProvider): the index, its
   search index, the pujo whose sheet is open, and "Near me". The position
   stays on the phone: it sorts lists and draws a dot, and is never sent.

   The screen is one virtualised list, so a band scrolled far away unmounts;
   what someone typed or picked lives here (slot) so it is still there when
   they scroll back.
   ========================================================================== */

export type NearMe = {
  status: 'off' | 'asking' | 'on' | 'denied' | 'unavailable'
  position: LatLng | null
  request: () => void
  stop: () => void
}

type Setter<T> = (next: T | ((current: T) => T)) => void

type PujoContext = {
  index: ClientIndex
  pujo: (slug: string | null | undefined) => ClientPujo | undefined
  station: (id: string | null | undefined) => Station | undefined
  area: (id: string | null | undefined) => AreaSummary | undefined
  searchIndex: SearchIndex
  selected: string | null
  open: (slug: string) => void
  close: () => void
  nearMe: NearMe
  slot: <T>(key: string, initial: T) => [T, Setter<T>]
}

const Context = createContext<PujoContext | null>(null)

function useNearMe(): NearMe {
  const [state, setState] = useState<Pick<NearMe, 'status' | 'position'>>({ status: 'off', position: null })
  const request = useCallback(async () => {
    setState((current) => ({ ...current, status: 'asking' }))
    try {
      const permission = await Location.requestForegroundPermissionsAsync()
      if (permission.status !== 'granted') {
        setState({ status: 'denied', position: null })
        return
      }
      const found = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
      setState({ status: 'on', position: { lat: found.coords.latitude, lng: found.coords.longitude } })
    } catch {
      setState({ status: 'unavailable', position: null })
    }
  }, [])
  const stop = useCallback(() => setState({ status: 'off', position: null }), [])
  return useMemo(() => ({ ...state, request: () => { request() }, stop }), [state, request, stop])
}

export function PujoProvider({ index, children }: { index: ClientIndex; children: ReactNode }) {
  const [selected, setSelected] = useState<string | null>(null)
  const [ui, setUi] = useState<Record<string, unknown>>({})
  const nearMe = useNearMe()

  const lookups = useMemo(() => {
    const pujos = new Map(index.pujos.map((p) => [p.slug, p]))
    const stations = new Map(index.stations.map((s) => [s.id, s]))
    const areas = new Map(index.areas.map((a) => [a.id, a]))
    return {
      pujo: (slug: string | null | undefined) => (slug ? pujos.get(slug) : undefined),
      station: (id: string | null | undefined) => (id ? stations.get(id) : undefined),
      area: (id: string | null | undefined) => (id ? areas.get(id) : undefined),
    }
  }, [index])

  const searchIndex = useMemo(() => buildSearchIndex({ pujos: index.pujos, stations: index.stations, areas: index.areas }), [index])

  const slot = useCallback(<T,>(key: string, initial: T): [T, Setter<T>] => {
    const value = (key in ui ? ui[key] : initial) as T
    const set: Setter<T> = (next) => setUi((current) => {
      const before = (key in current ? current[key] : initial) as T
      return { ...current, [key]: typeof next === 'function' ? (next as (c: T) => T)(before) : next }
    })
    return [value, set]
  }, [ui])

  const open = useCallback((slug: string) => setSelected(slug), [])
  const close = useCallback(() => setSelected(null), [])

  const value = useMemo(
    () => ({ index, ...lookups, searchIndex, selected, open, close, nearMe, slot }),
    [index, lookups, searchIndex, selected, open, close, nearMe, slot],
  )
  return <Context.Provider value={value}>{children}</Context.Provider>
}

export function usePujo() {
  const value = useContext(Context)
  if (!value) throw new Error('usePujo must be used inside PujoProvider')
  return value
}
