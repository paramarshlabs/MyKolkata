import * as Location from 'expo-location'
import { useCallback, useRef, useState } from 'react'
import { haversineKm, KOLKATA } from './places'

/* beyond this the visitor isn't in Kolkata, and the city stays on screen */
const OUTSIDE_KOLKATA_KM = 60

export type LocationState = 'idle' | 'loading' | 'ready' | 'denied' | 'timeout' | 'unsupported' | 'far'
export type Position = { lat: number; lng: number }

/*
 * The web's navigator.geolocation flow on expo-location: ask, fix, and say
 * plainly why when there is no fix. quiet = only if already granted, and
 * never show a failure (the web's "already sharing" check on arrival).
 */
export function useLocation(initial: LocationState = 'idle') {
  const [state, setState] = useState<LocationState>(initial)
  const busy = useRef(false)

  const request = useCallback(async ({ quiet = false } = {}): Promise<Position | null> => {
    if (busy.current) return null
    busy.current = true
    try {
      const enabled = await Location.hasServicesEnabledAsync().catch(() => true)
      if (!enabled) {
        if (!quiet) setState('unsupported')
        return null
      }
      const permission = quiet ? await Location.getForegroundPermissionsAsync() : await Location.requestForegroundPermissionsAsync()
      if (permission.status !== 'granted') {
        setState(quiet ? 'idle' : 'denied')
        return null
      }
      setState('loading')
      /* indoor and cellular fixes are slow; a recent one is good enough */
      const recent = await Location.getLastKnownPositionAsync({ maxAge: 120000 }).catch(() => null)
      const fix = recent ?? (await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 20000)),
      ]))
      if (!fix) {
        setState(quiet ? 'idle' : 'timeout')
        return null
      }
      const position = { lat: fix.coords.latitude, lng: fix.coords.longitude }
      if (haversineKm(KOLKATA, position) > OUTSIDE_KOLKATA_KM) {
        setState('far')
        return null
      }
      setState('ready')
      return position
    } catch {
      setState(quiet ? 'idle' : 'denied')
      return null
    } finally {
      busy.current = false
    }
  }, [])

  return { state, setState, request }
}
