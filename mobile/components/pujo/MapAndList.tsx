import { useCallback, useMemo } from 'react'
import { View, useWindowDimensions } from 'react-native'
import { Chip, Seg } from '../kit/controls'
import { T } from '../kit/T'
import { mapsAvailable } from '../../lib/maps'
import { edge } from '../../lib/theme'
import {
  KOLKATA_CENTRE, ZONES, corePoints, count, distanceText, located, metroLine, straightKm, zoneOf,
  type ClientPujo, type LatLng, type ZoneId,
} from './lib'
import { ChipRail, MoreButton, PujoRow, SectionHead, ZoneChips } from './parts'
import { PujoMap, type MapFrame } from './PujoMap'
import { usePujo } from './PujoProvider'
import { NEAR_METRO_KM } from './search'

/* ==========================================================================
   Every pujo on a map, with a list: a toggle on a phone (the web's
   MapAndList). Filters narrow both: a zone and its areas, famous only, near
   a Metro. "Near me" asks for the position when tapped, never before.

   Without a map (Android until a Maps key ships) the toggle goes and the
   list stands in its place, so the band still answers "where are they".
   The rows are the screen list's own items (PujoFeed), so 600 of them
   scroll virtualised rather than inside one view.
   ========================================================================== */

export const PAGE = 40
/* the first view: the city, not the far suburbs */
const CITY_KM = 12
/* "Near me" frames this much around you */
const NEAR_YOU_KM = 1.5

export type Listed = { pujo: ClientPujo; km: number | null }

export function useMapList() {
  const { index, nearMe, slot } = usePujo()
  const [zone, setZone] = slot<ZoneId | null>('map.zone', null)
  const [areaId, setAreaId] = slot<string | null>('map.area', null)
  const [famousOnly, setFamousOnly] = slot('map.famous', false)
  const [nearMetro, setNearMetro] = slot('map.metro', false)
  const [view, setView] = slot<'map' | 'list'>('map.view', 'map')
  const [shown, setShown] = slot('map.shown', PAGE)

  const filtered = useMemo(() => index.pujos.filter((p) =>
    (!zone || p.zone === zone)
    && (!areaId || p.area === areaId)
    && (!famousOnly || p.famous)
    && (!nearMetro || (p.metro !== null && p.metro.km <= NEAR_METRO_KM))), [index, zone, areaId, famousOnly, nearMetro])

  const you = nearMe.status === 'on' ? nearMe.position : null
  const distance = useCallback((point: LatLng) => (you ? straightKm(you, point) : null), [you])

  const listed = useMemo<Listed[]>(() => filtered
    .map((p) => ({ pujo: p, km: located(p) ? distance(p) : null }))
    .sort((a, b) => (you
      ? (a.km ?? Infinity) - (b.km ?? Infinity)
      : Number(b.pujo.famous) - Number(a.pujo.famous) || a.pujo.name.localeCompare(b.pujo.name))), [filtered, distance, you])

  const frame = useMemo<MapFrame>(() => {
    const points = filtered.filter(located).map((p) => ({ lat: p.lat, lng: p.lng }))
    const key = `${zone}|${areaId}|${famousOnly}|${nearMetro}|${you ? 'you' : ''}`
    if (you) return { key, points: [you, ...points.filter((p) => straightKm(p, you) <= NEAR_YOU_KM)] }
    return { key, points: zone || areaId || famousOnly || nearMetro ? corePoints(points) : points.filter((p) => straightKm(p, KOLKATA_CENTRE) <= CITY_KM) }
  }, [filtered, zone, areaId, famousOnly, nearMetro, you])

  /* no map on this phone: the list is the view */
  const showList = !mapsAvailable || view === 'list'

  return {
    zone, areaId, famousOnly, nearMetro, view, shown, filtered, listed, frame, you, showList,
    pickZone: (next: ZoneId | null) => { setZone(next); setAreaId(null); setShown(PAGE) },
    pickArea: (id: string | null) => { setAreaId(id); setShown(PAGE) },
    setFamousOnly, setNearMetro, setView, setShown,
  }
}

export type MapList = ReturnType<typeof useMapList>

/* the band's top: heading, filters, the toggle, then the map or the list's count */
export function MapHead({ list }: { list: MapList }) {
  const { index, open, selected, area, nearMe } = usePujo()
  const { height } = useWindowDimensions()
  const { zone, areaId, famousOnly, nearMetro, view, filtered, frame, you, showList } = list
  const zoneAreas = zone ? index.areas.filter((a) => a.zone === zone && a.count > 0) : []
  const zones = ZONES.map((z) => z.id).filter((id) => index.pujos.some((p) => p.zone === id))
  const unplaced = filtered.filter((p) => p.lat === null).length

  return (
    <View style={{ paddingTop: 64, paddingHorizontal: edge, paddingBottom: showList ? 0 : 64 }}>
      <SectionHead title="On the map" lede="Every dot is a pujo; the bright ones are the famous ones. Tap one to read about it." />

      <View style={{ marginTop: 32, gap: 16 }}>
        <ZoneChips zones={zones} value={zone} onChange={list.pickZone} />
        {zoneAreas.length > 0 ? (
          <ChipRail>
            {zoneAreas.map((a) => <Chip key={a.id} label={a.name} active={areaId === a.id} onPress={() => list.pickArea(areaId === a.id ? null : a.id)} />)}
          </ChipRail>
        ) : null}
        <ChipRail>
          <Chip label="Famous only" active={famousOnly} onPress={() => list.setFamousOnly((v) => !v)} />
          <Chip label="Near a Metro" active={nearMetro} onPress={() => list.setNearMetro((v) => !v)} />
          <Chip
            icon="locate"
            label={nearMe.status === 'asking' ? 'Finding you' : 'Near me'}
            active={nearMe.status === 'on'}
            onPress={nearMe.status === 'asking' ? undefined : () => (nearMe.status === 'on' ? nearMe.stop() : nearMe.request())}
          />
        </ChipRail>
        {nearMe.status === 'denied' || nearMe.status === 'unavailable' ? (
          <T variant="caption" style={{ marginTop: -12 }}>
            {nearMe.status === 'denied'
              ? 'Location is off for this app. Allow it in Settings, or pick an area instead.'
              : 'Your location isn’t available here. Pick an area instead.'}
          </T>
        ) : null}
      </View>

      {mapsAvailable ? (
        <Seg
          style={{ marginTop: 24 }}
          options={[{ value: 'map', label: 'Map' }, { value: 'list', label: 'List' }]}
          value={view}
          onChange={list.setView}
        />
      ) : null}

      {!showList ? (
        <PujoMap
          pujos={filtered}
          selected={selected}
          onSelect={open}
          you={you}
          frame={frame}
          /* 62svh, at least 360 */
          style={{ marginTop: 24, height: Math.max(360, height * 0.62) }}
        />
      ) : (
        <T variant="caption" style={{ marginTop: 24, marginBottom: 12 }} accessibilityLiveRegion="polite">
          {count(filtered.length, 'pujo')}
          {zone ? ` in ${zoneOf(zone).long}` : ''}
          {areaId ? `, ${area(areaId)?.name}` : ''}
          {you ? ', nearest first' : ''}
          {unplaced ? `. ${unplaced} ${unplaced === 1 ? 'has' : 'have'} no map location yet.` : '.'}
        </T>
      )}
    </View>
  )
}

export function MapListRow({ item, last }: { item: Listed; last: boolean }) {
  const { open, selected, area, station, nearMe } = usePujo()
  const you = nearMe.status === 'on'
  const { pujo, km } = item
  return (
    <View style={{ paddingHorizontal: edge }}>
      <PujoRow
        name={pujo.name}
        famous={pujo.famous}
        current={selected === pujo.slug}
        last={last}
        onOpen={() => open(pujo.slug)}
        meta={[you ? distanceText(km, 'you') : area(pujo.area)?.name, metroLine(pujo.metro, station(pujo.metro?.id)) ?? (pujo.lat === null ? 'No map location yet' : null)].filter(Boolean).join(', ')}
      />
    </View>
  )
}

export function MapListMore({ list }: { list: MapList }) {
  const left = list.listed.length - list.shown
  return (
    <View style={{ paddingHorizontal: edge, paddingBottom: 64 }}>
      {left > 0 ? <MoreButton label={`Show ${Math.min(PAGE, left)} more`} onPress={() => list.setShown((n) => n + PAGE)} /> : null}
    </View>
  )
}
