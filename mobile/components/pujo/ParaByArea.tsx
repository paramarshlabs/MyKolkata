import { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { T } from '../kit/T'
import { colors, edge, fonts } from '../../lib/theme'
import { ZONES, metroLine, type ClientPujo, type ZoneId } from './lib'
import { MoreButton, PujoRow, SectionHead, ZoneChips } from './parts'
import { usePujo } from './PujoProvider'

/* ==========================================================================
   The para pujos: the neighbourhood ones, under the areas people would name
   (the web's ParaByArea). Each area shows its first five, the rest on
   request. Each area is its own item in the screen's list, so two dozen of
   them scroll virtualised.
   ========================================================================== */

const FIRST = 5

export type ParaGroup = { id: string; title: string; zone: ZoneId; pujos: ClientPujo[] }

export function useParaGroups() {
  const { index, slot } = usePujo()
  const [zone, setZone] = slot<ZoneId | null>('para.zone', null)
  const [opened, setOpened] = slot<string[]>('para.opened', [])

  const groups = useMemo(() => {
    const para = index.pujos.filter((p) => !p.famous)
    const byArea: ParaGroup[] = index.areas
      .map((a) => ({ id: a.id, title: a.name, zone: a.zone, pujos: para.filter((p) => p.area === a.id) }))
      .filter((g) => g.pujos.length)
    /* the ones no area claims, per side of the city */
    const elsewhere: ParaGroup[] = ZONES
      .map((z) => ({ id: `elsewhere-${z.id}`, title: z.id === 'suburbs' ? 'Elsewhere in the suburbs' : `Elsewhere in ${z.long}`, zone: z.id as ZoneId, pujos: para.filter((p) => !p.area && p.zone === z.id) }))
      .filter((g) => g.pujos.length)
    const order = (g: ParaGroup) => ZONES.findIndex((z) => z.id === g.zone)
    return [...byArea, ...elsewhere].sort((a, b) => order(a) - order(b))
  }, [index])

  const total = groups.reduce((sum, g) => sum + g.pujos.length, 0)
  const zones = useMemo(() => [...new Set(groups.map((g) => g.zone))], [groups])
  const shown = zone ? groups.filter((g) => g.zone === zone) : groups
  const toggle = (id: string) => setOpened((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]))

  return { groups: shown, total, zones, zone, setZone, opened, toggle }
}

export type ParaGroups = ReturnType<typeof useParaGroups>

export function ParaHead({ para }: { para: ParaGroups }) {
  return (
    <View style={{ paddingTop: 64, paddingHorizontal: edge, paddingBottom: 24 }}>
      <SectionHead
        title="Para pujos, by area"
        lede={`The ${para.total} neighbourhood pujos, under the names of their paras. Most are a short walk from a famous one.`}
      />
      <ZoneChips zones={para.zones} value={para.zone} onChange={para.setZone} style={{ marginTop: 32 }} />
    </View>
  )
}

export function ParaArea({ group, open: expanded, onToggle, last }: { group: ParaGroup; open: boolean; onToggle: () => void; last: boolean }) {
  const { open, station } = usePujo()
  const rows = expanded ? group.pujos : group.pujos.slice(0, FIRST)
  return (
    <View style={{ paddingHorizontal: edge, paddingBottom: last ? 64 : 48 }}>
      <View style={a.title}>
        <T noBn style={a.titleText}>{group.title}</T>
        <T noBn style={a.count}>{group.pujos.length}</T>
      </View>
      {rows.map((pujo, i) => (
        <PujoRow
          key={pujo.slug}
          name={pujo.name}
          last={i === rows.length - 1}
          onOpen={() => open(pujo.slug)}
          meta={metroLine(pujo.metro, station(pujo.metro?.id)) ?? (pujo.lat === null ? 'No map location yet' : 'No Metro within a walk')}
        />
      ))}
      {group.pujos.length > FIRST ? (
        <MoreButton label={expanded ? 'Show fewer' : `Show all ${group.pujos.length}`} onPress={onToggle} />
      ) : null}
    </View>
  )
}

const a = StyleSheet.create({
  title: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginBottom: 12 },
  titleText: { flexShrink: 1, fontFamily: fonts.display, fontSize: 22, lineHeight: 26.4, letterSpacing: -0.22, color: colors.white },
  count: { fontFamily: fonts.text, fontSize: 14, letterSpacing: 0.28, color: colors.ash, fontVariant: ['tabular-nums'] },
})
